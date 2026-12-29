/*
 * Compartir la malla por link: todo va dentro del mismo link (después del #), no pasa por ningún servidor.
 * Nunca lleva las notas, las horas ocupadas ni los resultados de inglés.
 * Al abrir un link se mira la malla de la otra persona sin tocar la propia (soloVer, en canvas.js).
 */
var mia = null; // foto de mi malla mientras miro la de otra persona

function datosParaCompartir(nombre, conHorario) {
	function sinEuc(s) { return !esEuc(s); }
	var plan = {};
	Object.keys(estado.plan).filter(sinEuc).forEach(function(s) { plan[s] = estado.plan[s]; });
	var d = {
		v: 1, q: nombre, m: estado.mencion, i: estado.minor, k: cursosElegidos(), a: Array.from(estado.aprobados).filter(sinEuc), c: Array.from(estado.cursando).filter(sinEuc),
		p: plan, f: estado.areasFG, s: estado.periodoActual, x: estado.maxCreditos
	};
	if (conHorario) {
		d.o = {};
		LETRAS.filter(tieneRamos).forEach(function(l) {
			var o = opciones.lista[l];
			d.o[l] = {
				e: o.elegidos.map(function(e) { return [e.s, e.n]; }),
				t: o.otros.map(function(x) {
					return x.ofg ? [x.ofg.s, x.ofg.n] : { i: x.id, n: x.nombre, c: x.c, h: bloquesTexto(x.h), a: bloquesTexto(x.a), t: x.t, p: x.p };
				}),
				r: o.orden
			};
		});
		d.l = opciones.activa;
	}
	return d;
}

/* ---------- del link a los datos y al revés ---------- */

function aBase64(bytes) {
	var s = "";
	bytes.forEach(function(b) { s += String.fromCharCode(b); });
	return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function deBase64(t) {
	return Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), function(c) { return c.charCodeAt(0); });
}
function pasarPor(bytes, filtro) {
	return new Response(new Blob([bytes]).stream().pipeThrough(filtro)).arrayBuffer().then(function(b) { return new Uint8Array(b); });
}
// La primera letra dice si viene comprimido (z) o no (j, en navegadores antiguos)
function codificar(d) {
	var bytes = new TextEncoder().encode(JSON.stringify(d));
	var simple = function() { return "j" + aBase64(bytes); };
	if (!window.CompressionStream) return Promise.resolve(simple());
	return Promise.resolve().then(function() { return pasarPor(bytes, new CompressionStream("deflate-raw")); })
		.then(function(b) { return "z" + aBase64(b); }).catch(simple);
}
function decodificar(codigo) {
	return Promise.resolve().then(function() {
		var bytes = deBase64(codigo.slice(1));
		return codigo[0] === "z" ? pasarPor(bytes, new DecompressionStream("deflate-raw")) : bytes;
	}).then(function(b) {
		if (b.length > 200000) throw new Error("muy largo");
		return JSON.parse(new TextDecoder().decode(b));
	});
}

// El link lo puede haber escrito cualquiera: se arma todo de nuevo con lo que se reconoce
function revisarRecibido(d) {
	function sigla(s) { return typeof s === "string" && /^[A-Z]{2,4}\d{0,4}[0-9A-Z]?$/.test(s); }
	function lista(l, sirve) { return Array.isArray(l) ? l.slice(0, 150).filter(sirve) : []; }
	function texto(t, largo) { return typeof t === "string" ? t.replace(/\s+/g, " ").trim().slice(0, largo) : ""; }
	function entero(n, min, max, si) { return typeof n === "number" && n % 1 === 0 && n >= min && n <= max ? n : si; }
	function tiene(o, k) { return typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k); }
	function objeto(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
	var r = { nombre: texto(d.q, 40), mencion: tiene(datasets, d.m) ? d.m : "ICOMA", minor: tiene(MINORS, d.i) ? d.i : "", plan: {}, areasFG: {} };
	r.cursos = r.minor ? lista(d.k, function(s) { return MINORS[r.minor].cursos.some(function(c) { return c.s === s; }); }).slice(0, SLOTS_MINOR.length) : [];
	r.aprobados = lista(d.a, sigla);
	r.cursando = lista(d.c, sigla);
	Object.keys(objeto(d.p)).slice(0, 150).forEach(function(s) { if (sigla(s) && entero(d.p[s], 1, 24, 0)) r.plan[s] = d.p[s]; });
	Object.keys(objeto(d.f)).forEach(function(s) { if (esEspacioFG(s) && AREAS_LIBRES.indexOf(d.f[s]) !== -1) r.areasFG[s] = d.f[s]; });
	r.periodo = /^20\d\d-[12]$/.test(d.s) ? d.s : periodoPorDefecto();
	r.max = CREDITOS_OPCIONES.indexOf(d.x) !== -1 ? d.x : 50;
	if (d.o) {
		r.opciones = { activa: LETRAS.indexOf(d.l) !== -1 ? d.l : "A", lista: {} };
		LETRAS.forEach(function(l) {
			var o = objeto(objeto(d.o)[l]), otros = [];
			lista(o.t, function(x) { return !!x; }).slice(0, 20).forEach(function(x, i) {
				if (Array.isArray(x)) { var g = tiene(ofgs, x[0]) && ramoOfg(x[0], x[1]); if (g) otros.push(g); return; }
				var nombre = texto(x.n, 60), pruebas = lista(x.t, function(t) {
					return Array.isArray(t) && /^20\d\d-\d\d-\d\d$/.test(t[0]) && entero(t[1], 0, 9, -1) >= 0 && entero(t[2], t[1], 9, -1) >= 0;
				}).map(function(t) { return [t[0], t[1], t[2]]; });
				if (nombre) otros.push({ id: /^(otro|bc-)[\w-]{1,30}$/.test(x.i) ? x.i : "otro-r" + i, nombre: nombre, p: texto(x.p, 60), c: entero(x.c, 0, 60, 10), h: leerBloques(texto(x.h, 80)) || [], a: leerBloques(texto(x.a, 80)) || [], t: pruebas });
			});
			r.opciones.lista[l] = {
				elegidos: lista(o.e, function(e) { return Array.isArray(e) && tiene(OFERTA.cursos, e[0]) && !!seccion(e[0], e[1]); }).map(function(e) { return { s: e[0], n: e[1] }; }),
				otros: otros, orden: lista(o.r, function(s) { return typeof s === "string"; })
			};
		});
	}
	return r;
}

/* ---------- mirar la malla de otra persona ---------- */

function abrirRecibida() {
	var m = location.hash.match(/^#m=([zj][\w-]+)$/);
	if (!m) return Promise.resolve();
	return decodificar(m[1]).then(revisarRecibido).then(function(r) {
		if (!mia) mia = foto();
		soloVer = true;
		var cursos = {};
		if (r.minor) cursos[r.minor] = r.cursos;
		var vacia = function() { return { elegidos: [], otros: [] }; };
		ocupado = {};
		restaurar(JSON.stringify({
			aprobados: r.aprobados, cursando: r.cursando, plan: r.plan, mencion: r.mencion, minor: r.minor, cursosMinor: cursos, areasFG: r.areasFG,
			periodo: r.periodo, max: r.max, opciones: r.opciones || { activa: "A", lista: { A: vacia(), B: vacia(), C: vacia() } },
			ocupado: {}, notas: JSON.parse(NOTAS_VACIAS)
		}));
		d3.select("body").classed("recibida", true);
		if (estado.vista === "notas") elegirVista("oficial");
		d3.select("#recibida").style("display", null);
		d3.select("#recibida-texto").text("Estás viendo la malla de " + (r.nombre || "otra persona") + ". La tuya no cambia.");
		scrollTo(0, 0);
	}).catch(function() {
		if (mia) volverALaMia();
		mostrarMensaje("Ese link está incompleto. Pide que te lo manden de nuevo.");
	});
}

function cerrarRecibida() {
	try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { location.hash = ""; }
	d3.select("body").classed("recibida", false);
	d3.select("#recibida").style("display", "none");
	soloVer = false;
}

function volverALaMia() {
	cerrarRecibida();
	restaurar(mia);
	mia = null;
}

function usarRecibida() {
	var antes = mia, propia = JSON.parse(mia), nueva = JSON.parse(foto());
	cerrarRecibida();
	mia = null;
	// mis notas y mis horas ocupadas siguen siendo las mías
	nueva.notas = propia.notas;
	nueva.ocupado = propia.ocupado;
	nueva.ingles = propia.ingles;
	["aprobados", "cursando"].forEach(function(l) { nueva[l] = nueva[l].concat(propia[l].filter(esEuc)); });
	restaurar(JSON.stringify(nueva));
	mostrarMensaje("Listo, ahora esta es tu malla.", "Deshacer", function() { restaurar(antes); });
}

/* ---------- ventana para compartir ---------- */

function abrirCompartir() {
	var v = document.getElementById("compartir"), hay = LETRAS.some(tieneRamos);
	document.getElementById("compartir-nombre").value = storageGet("malla_nombre") || "";
	d3.select("#compartir-con-horario").style("display", hay ? null : "none");
	d3.select("#btn-compartir-otro").style("display", navigator.share ? null : "none");
	if (v.showModal) v.showModal(); else v.setAttribute("open", "");
	prepararLink();
}

var turnoLink = 0;
function prepararLink() {
	var nombre = document.getElementById("compartir-nombre").value.trim(), turno = ++turnoLink;
	storageSet("malla_nombre", nombre);
	return codificar(datosParaCompartir(nombre, document.getElementById("compartir-horario").checked)).then(function(c) {
		if (turno !== turnoLink) return;
		var link = location.origin + location.pathname + "#m=" + c;
		var texto = (nombre ? "Mira la malla de " + nombre : "Mira mi malla") + " de Ingeniería Comercial UC: ";
		document.getElementById("compartir-link").value = link;
		document.getElementById("btn-whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(texto + link);
		d3.select("#btn-compartir-otro").on("click", function() { navigator.share({ title: "Mi malla", text: texto, url: link }).catch(function() {}); });
	});
}

function cerrarVentana() {
	var v = document.getElementById("compartir");
	if (v.close) v.close(); else v.removeAttribute("open");
}

function iniciarCompartir() {
	d3.selectAll(".btn-compartir").on("click", abrirCompartir);
	d3.select("#compartir-nombre").on("input", prepararLink);
	d3.select("#compartir-horario").on("change", prepararLink);
	d3.select("#btn-cerrar-compartir").on("click", cerrarVentana);
	d3.select("#compartir").on("click", function() { if (d3.event.target === this) cerrarVentana(); });
	d3.select("#btn-copiar-link").on("click", function() {
		var campo = document.getElementById("compartir-link"), boton = d3.select(this);
		function listo() { boton.text("Copiado"); setTimeout(function() { boton.text("Copiar link"); }, 2500); }
		function aMano() { campo.focus(); campo.select(); if (document.execCommand && document.execCommand("copy")) listo(); }
		if (navigator.clipboard) navigator.clipboard.writeText(campo.value).then(listo, aMano); else aMano();
	});
	d3.select("#btn-volver-mia").on("click", volverALaMia);
	d3.select("#btn-usar-recibida").on("click", usarRecibida);
	window.addEventListener("hashchange", abrirRecibida);
	abrirRecibida();
}
