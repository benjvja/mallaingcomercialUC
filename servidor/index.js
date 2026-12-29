/*
 * Votación de profes. Sin login: cada navegador se identifica con un código al azar (X-Votante) y tiene
 * un voto por profe, que puede cambiar o quitar. Los votos viven en un Durable Object con SQLite.
 *
 *   GET  /api/votos                  -> { votos: { id: { n, prom } }, mios: { id: nota } }
 *   POST /api/votos { profe, nota }  -> { voto: { n, prom }, mio }   (nota 1 a 5; 0 quita el voto)
 */
import { DurableObject } from "cloudflare:workers";
import lista from "../profes.json";

const PROFES = new Set(lista.profes.map((p) => p.id));
// Con menos votos que esto se informa cuántos hay, pero no el promedio
const MINIMO_PROMEDIO = 3;
// Topes de votos nuevos por conexión y día. Son holgados porque el wifi de la UC lo comparte mucha gente.
const MAX_POR_PROFE = 10;
const MAX_POR_DIA = 300;
// Además del propio Worker, los sitios que pueden usar la votación. Al estrenar un dominio, agregarlo aquí.
const SITIOS = [/^https:\/\/([a-z0-9-]+\.)?mallaingecop\.pages\.dev$/];

export class Votos extends DurableObject {
	constructor(ctx, env) {
		super(ctx, env);
		this.sql = ctx.storage.sql;
		this.sql.exec(`
			CREATE TABLE IF NOT EXISTS votos (
				votante TEXT NOT NULL,
				profe TEXT NOT NULL,
				nota INTEGER NOT NULL,
				PRIMARY KEY (votante, profe)
			) WITHOUT ROWID;
			CREATE TABLE IF NOT EXISTS cupos (
				dia TEXT NOT NULL,
				conexion TEXT NOT NULL,
				profe TEXT NOT NULL,
				n INTEGER NOT NULL,
				PRIMARY KEY (dia, conexion, profe)
			) WITHOUT ROWID;
			CREATE TABLE IF NOT EXISTS sal (dia TEXT PRIMARY KEY, valor TEXT NOT NULL);
		`);
		// Totales en memoria, para no recorrer todos los votos en cada visita
		this.totales = new Map();
		for (const f of this.sql.exec("SELECT profe, COUNT(*) AS n, SUM(nota) AS suma FROM votos GROUP BY profe")) {
			this.totales.set(f.profe, { n: f.n, suma: f.suma });
		}
	}

	resumen(profe) {
		const t = this.totales.get(profe) || { n: 0, suma: 0 };
		return { n: t.n, prom: t.n >= MINIMO_PROMEDIO ? Math.round((t.suma / t.n) * 10) / 10 : null };
	}

	leer(votante) {
		const votos = {}, mios = {};
		for (const [profe, t] of this.totales) if (t.n) votos[profe] = this.resumen(profe);
		if (votante) {
			for (const f of this.sql.exec("SELECT profe, nota FROM votos WHERE votante = ?", votante)) mios[f.profe] = f.nota;
		}
		return { votos, mios };
	}

	async votar(votante, ip, profe, nota) {
		const dia = new Date().toISOString().slice(0, 10);
		const conexion = await huella(this.salDelDia(dia) + ip);

		// Desde aquí no hay ningún await: dos votos simultáneos no se pueden mezclar
		const previo = this.sql.exec("SELECT nota FROM votos WHERE votante = ? AND profe = ?", votante, profe).toArray()[0];
		const t = this.totales.get(profe) || { n: 0, suma: 0 };

		if (nota === 0) {
			if (previo) {
				this.sql.exec("DELETE FROM votos WHERE votante = ? AND profe = ?", votante, profe);
				this.totales.set(profe, { n: t.n - 1, suma: t.suma - previo.nota });
			}
		} else if (previo) {
			this.sql.exec("UPDATE votos SET nota = ? WHERE votante = ? AND profe = ?", nota, votante, profe);
			this.totales.set(profe, { n: t.n, suma: t.suma - previo.nota + nota });
		} else {
			const uso = this.sql.exec(
				"SELECT COALESCE(SUM(n), 0) AS total, COALESCE(SUM(CASE WHEN profe = ? THEN n END), 0) AS profe FROM cupos WHERE dia = ? AND conexion = ?",
				profe, dia, conexion
			).one();
			if (uso.profe >= MAX_POR_PROFE || uso.total >= MAX_POR_DIA) return { limite: true };
			this.sql.exec("INSERT INTO votos (votante, profe, nota) VALUES (?, ?, ?)", votante, profe, nota);
			this.sql.exec(
				"INSERT INTO cupos (dia, conexion, profe, n) VALUES (?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1",
				dia, conexion, profe
			);
			this.totales.set(profe, { n: t.n + 1, suma: t.suma + nota });
		}
		return { voto: this.resumen(profe), mio: nota };
	}

	// La IP nunca se guarda: solo una huella con una sal que se borra al cambiar el día,
	// y en una tabla aparte de los votos.
	salDelDia(dia) {
		const fila = this.sql.exec("SELECT valor FROM sal WHERE dia = ?", dia).toArray()[0];
		if (fila) return fila.valor;
		const valor = crypto.randomUUID();
		this.sql.exec("DELETE FROM sal");
		this.sql.exec("DELETE FROM cupos");
		this.sql.exec("INSERT INTO sal (dia, valor) VALUES (?, ?)", dia, valor);
		return valor;
	}
}

async function huella(texto) {
	const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
	return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// En IPv6 cada casa tiene un bloque /64 completo, así que se cuenta el bloque y no la dirección
function conexionDe(request) {
	const ip = request.headers.get("CF-Connecting-IP") || "";
	if (!ip.includes(":")) return ip;
	const [izq, der = ""] = ip.split("::");
	const a = izq.split(":").filter(Boolean), b = der.split(":").filter(Boolean);
	const grupos = ip.includes("::") ? [...a, ...Array(8 - a.length - b.length).fill("0"), ...b] : a;
	return grupos.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "").toLowerCase()).join(":");
}

function leerVotante(request) {
	const id = request.headers.get("X-Votante") || "";
	return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id) ? id : null;
}

export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		const origen = request.headers.get("Origin");
		const permitido = origen === url.origin || SITIOS.some((s) => s.test(origen || ""));
		const cabeceras = { "Cache-Control": "no-store", Vary: "Origin" };
		if (permitido) cabeceras["Access-Control-Allow-Origin"] = origen;
		const json = (datos, status = 200) => Response.json(datos, { status, headers: cabeceras });

		if (url.pathname !== "/api/votos") return json({ error: "No existe" }, 404);
		if (request.method === "OPTIONS") {
			return new Response(null, {
				status: 204,
				headers: {
					...cabeceras,
					"Access-Control-Allow-Methods": "GET, POST",
					"Access-Control-Allow-Headers": "Content-Type, X-Votante",
					"Access-Control-Max-Age": "86400"
				}
			});
		}

		const votos = env.VOTOS.get(env.VOTOS.idFromName("profes"));
		const votante = leerVotante(request);

		if (request.method === "GET") return json(await votos.leer(votante));
		if (request.method !== "POST") return json({ error: "Método no permitido" }, 405);
		if (!permitido) return json({ error: "Origen no permitido" }, 403);

		let cuerpo;
		try { cuerpo = await request.json(); } catch (e) { cuerpo = null; }
		const { profe, nota } = cuerpo || {};
		if (!votante || !PROFES.has(profe) || !Number.isInteger(nota) || nota < 0 || nota > 5) return json({ error: "Voto inválido" }, 400);

		const r = await votos.votar(votante, conexionDe(request), profe, nota);
		if (r.limite) return json({ error: "Hoy ya se votó demasiado desde esta conexión. Prueba mañana o con otra red." }, 429);
		return json(r);
	}
};
