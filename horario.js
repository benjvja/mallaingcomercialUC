/*
 * Tomar ramos: arma el horario del semestre con la oferta de oferta.js, muestra el calendario de
 * evaluaciones y avisa los topes de horario, de pruebas y de exámenes.
 *
 * horario.elegidos = [{ s: sigla, n: número de sección }]
 * horario.otros    = ramos agregados a mano (teológicos, FG...) con el mismo formato que una sección.
 */

var DIAS = ["L", "M", "W", "J", "V", "S"];
var DIAS_LARGO = { L: "Lunes", M: "Martes", W: "Miércoles", J: "Jueves", V: "Viernes", S: "Sábado" };
var DIAS_CORTO = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio"];
var COLORES_HORARIO = ["#6f9bd8", "#dcb55f", "#83b48b", "#a394d6", "#e0957c", "#74b6b8", "#d58fae", "#a39382"];
var NOMBRE_CORTO_MINOR = { INN: "Innovación", MAF: "Macro y Finanzas", PP: "Políticas Públicas", PYS: "Persona y Sociedad", SUS: "Sustentabilidad", IBE: "International Business" };

var horario = { elegidos: [], otros: [] }; // la opción que se está editando (ver opciones.js)
var filtroOferta = "malla";

function guardarHorario() {
	guardarOpciones();
}

/* ---------- fechas y horas ---------- */

function aMinutos(hora) {
	var p = hora.split(":");
	return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
}

function fechaLocal(iso) {
	var p = iso.split("-");
	return new Date(+p[0], +p[1] - 1, +p[2]);
}

function isoDe(d) {
	return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
}

function fechaTexto(iso) {
	var d = fechaLocal(iso);
	return DIAS_CORTO[d.getDay()] + " " + d.getDate() + " " + MESES[d.getMonth()].slice(0, 3);
}

function diaUC(iso) { return [null].concat(DIAS)[fechaLocal(iso).getDay()]; }

function rangoModulos(a, b) {
	return [aMinutos(OFERTA.modulos[a][0]), aMinutos(OFERTA.modulos[b][1])];
}

function seCruzan(a, b) { return !!a && !!b && a[0] < b[1] && b[0] < a[1]; }

function bloquesTexto(bloques) {
	var grupos = {}, orden = [];
	bloques.forEach(function(b) {
		var m = b[1] === b[2] ? String(b[1]) : b[1] + "-" + b[2];
		if (!grupos[m]) { grupos[m] = []; orden.push(m); }
		grupos[m].push(b[0]);
	});
	return orden.map(function(m) { return grupos[m].join("-") + ":" + m; }).join(", ");
}

// Pruebas, controles y examen de una sección como [{ fecha, rango, hora, tipo }]
function evaluacionesDe(sec) {
	var n = 0, k = 0, pruebas = sec.t.filter(function(t) { return t[3] !== "c"; }).length;
	var lista = sec.t.map(function(t) {
		var control = t[3] === "c";
		return {
			fecha: t[0],
			rango: t[1] ? rangoModulos(t[1], t[2]) : null,
			hora: t[1] ? OFERTA.modulos[t[1]][0] : "",
			tipo: control ? "Control " + (++k) : (pruebas > 1 ? "Prueba " + (++n) : "Prueba")
		};
	});
	if (sec.e) {
		var p = sec.e[1].split("-");
		var ini = p[0] ? aMinutos(p[0]) : null;
		// si solo se publica la hora de inicio, se asumen dos horas
		lista.push({
			fecha: sec.e[0], hora: sec.e[1].replace("-", " a "), tipo: "Examen",
			rango: ini === null ? null : [ini, p[1] ? aMinutos(p[1]) : ini + 120]
		});
	}
	return lista.sort(function(a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; });
}

/* ---------- ramos elegidos ---------- */

function seccion(sigla, n) {
	var c = OFERTA.cursos[sigla];
	if (!c) return null;
	for (var i = 0; i < c.s.length; i++) if (c.s[i].n === n) return c.s[i];
	return null;
}

function estaElegido(sigla) {
	return horario.elegidos.some(function(e) { return e.s === sigla; });
}

// Todo lo que está en el horario (o en otra opción), con su color
function ramosDelHorario(opcion) {
	var lista = [], h = opcion || horario;
	h.elegidos.forEach(function(e) {
		var c = OFERTA.cursos[e.s], sec = seccion(e.s, e.n);
		if (c && sec) lista.push({ id: e.s, sigla: e.s, nombre: c.n, creditos: c.c, sec: sec, curso: c });
	});
	h.otros.forEach(function(o) {
		lista.push({ id: o.id, sigla: o.ofg ? o.ofg.s : o.nombre, nombre: o.nombre, creditos: o.c, sec: o, otro: true, ofg: o.ofg });
	});
	lista.forEach(function(r, i) { r.color = COLORES_HORARIO[i % COLORES_HORARIO.length]; });
	return lista;
}

// "EAA2210 · Sec. 1", o de dónde viene si no es de la Facultad
function detalleRamo(r) {
	if (r.ofg) return "OFG · " + r.ofg.s + " · Sec. " + r.ofg.n + (ofgDeReferencia() ? " (de " + OFG.periodo + ")" : "");
	return r.otro ? "Otra facultad" : r.sigla + " · Sec. " + r.sec.n;
}

/* ---------- requisitos para el semestre de la oferta ---------- */

// Cuántos semestres faltan desde el "semestre actual" hasta el de la oferta
function semestresHastaOferta() {
	function idx(p) { var x = p.split("-"); return x[0] * 2 + (x[1] - 1); }
	return idx(OFERTA.periodo) - idx(estado.periodoActual);
}

// Lo que estará aprobado al empezar el semestre de la oferta (supone que apruebas lo que cursas)
function hechosParaOferta() {
	var n = semestresHastaOferta();
	return n >= 1 ? hechosAntesDe(n) : new Set(estado.aprobados);
}

// ¿Se puede tomar? { ok, dudoso (el requisito es de otro plan), falta: [siglas], junto: [siglas] }
function revisarRequisitos(sigla, hechos) {
	var res = { ok: true, dudoso: false, falta: [], junto: [] };
	var c = OFERTA.cursos[sigla], r = all_ramos[sigla];
	var conElegidos = new Set(hechos);
	horario.elegidos.forEach(function(e) { conElegidos.add(e.s); });
	if (r && !r.reqFn) {
		res.ok = cumplePrer(r, hechos);
		r.prer.forEach(function(p) {
			var op = Array.isArray(p) ? p : [p];
			if (!op.some(function(s) { return hechos.has(s); })) res.falta.push(op.join(" o "));
		});
		res.junto = r.coreq.filter(function(s) { return !conElegidos.has(s); });
		return res;
	}
	if (!c.r) return res;
	var requisito = compilarRequisito(c.r);
	res.ok = requisito(hechos);
	var siglas = c.r.match(/[A-Z]{3}\d{3}[A-Z0-9]?(\(c\))?/g) || [];
	if (!res.ok) {
		var conocidas = siglas.filter(function(s) { return all_ramos[s.slice(0, 7).replace("(", "")]; });
		res.dudoso = !conocidas.length;
		if (!res.dudoso) res.falta = requisito.falta(hechos);
	} else if (/\(c\)/.test(c.r) && !compilarRequisito(c.r.replace(/\(c\)/g, ""))(conElegidos)) {
		res.junto = siglas.filter(function(s) { return /\(c\)/.test(s); })
			.map(function(s) { return s.replace("(c)", ""); })
			.filter(function(s) { return OFERTA.cursos[s] && !conElegidos.has(s); });
	}
	return res;
}

/* ---------- topes ---------- */

// Compara dos ramos y devuelve sus topes: [{ nivel: "grave" | "leve", tipo, texto, fecha?, celda? }]
function topesEntre(a, b) {
	function nom(r) { return r.nombre ? nombreCorto(r.nombre) : r.sigla; }
	var topes = [];
	function bloques(r) {
		return r.sec.h.map(function(x) { return { b: x, ay: false }; })
			.concat(r.sec.a.map(function(x) { return { b: x, ay: true }; }));
	}
	var ba = bloques(a), bb = bloques(b);
	ba.forEach(function(x) {
		bb.forEach(function(y) {
			if (x.b[0] !== y.b[0] || x.b[1] > y.b[2] || y.b[1] > x.b[2]) return;
			var desde = Math.max(x.b[1], y.b[1]), hasta = Math.min(x.b[2], y.b[2]);
			var clases = !x.ay && !y.ay;
			topes.push({
				nivel: "grave",
				tipo: "horario",
				peso: clases ? 100 : (x.ay && y.ay ? 8 : 15),
				texto: DIAS_LARGO[x.b[0]] + ", módulo " + (desde === hasta ? desde : desde + "-" + hasta) + ": " +
					(x.ay ? "ayudantía" : "clase") + " de " + nom(a) + " con " + (y.ay ? "ayudantía" : "clase") + " de " + nom(b)
			});
		});
	});
	var ea = evaluacionesDe(a.sec), eb = evaluacionesDe(b.sec);
	ea.forEach(function(x) {
		eb.forEach(function(y) {
			if (x.fecha !== y.fecha) return;
			var choca = seCruzan(x.rango, y.rango);
			var examen = x.tipo === "Examen" && y.tipo === "Examen";
			topes.push({
				nivel: choca ? "grave" : "leve",
				tipo: examen ? "examen" : "prueba",
				peso: choca ? 100 : 2,
				fecha: x.fecha,
				texto: fechaTexto(x.fecha) + ": " + x.tipo.toLowerCase() + " de " + nom(a) + " y " + y.tipo.toLowerCase() + " de " + nom(b) +
					(choca ? " a la misma hora" + (x.hora && x.hora === y.hora ? " (" + x.hora + ")" : "")
						: x.rango && y.rango ? " el mismo día (" + x.hora + " y " + y.hora + ")" : " el mismo día, con una hora sin publicar")
			});
		});
	});
	// Pruebas que caen en la clase o ayudantía del otro ramo
	function pruebaEnClase(evs, evsOtro, r, bloquesOtro, otro) {
		evs.forEach(function(ev) {
			if (ev.tipo === "Examen" || !ev.rango) return;
			// si a esa hora el otro ramo también tiene prueba, el tope ya está avisado
			if (evsOtro.some(function(o) { return o.fecha === ev.fecha && seCruzan(o.rango, ev.rango); })) return;
			bloquesOtro.forEach(function(y) {
				if (y.b[0] !== diaUC(ev.fecha) || !seCruzan(ev.rango, rangoModulos(y.b[1], y.b[2]))) return;
				topes.push({
					nivel: "leve", tipo: "prueba", peso: y.ay ? 2 : 6, fecha: ev.fecha,
					texto: fechaTexto(ev.fecha) + ": " + ev.tipo.toLowerCase() + " de " + nom(r) + " durante la " + (y.ay ? "ayudantía" : "clase") + " de " + nom(otro)
				});
			});
		});
	}
	pruebaEnClase(ea, eb, a, bb, b);
	pruebaEnClase(eb, ea, b, ba, a);
	return topes;
}

function todosLosTopes(ramos) {
	var lista = [];
	for (var i = 0; i < ramos.length; i++) {
		lista = lista.concat(topesOcupado(ramos[i]));
		for (var j = i + 1; j < ramos.length; j++) lista = lista.concat(topesEntre(ramos[i], ramos[j]));
	}
	var orden = { horario: 0, prueba: 1, examen: 2 };
	return lista.sort(function(a, b) {
		return (a.nivel === "leve") - (b.nivel === "leve") || orden[a.tipo] - orden[b.tipo] ||
			(a.fecha || "").localeCompare(b.fecha || "");
	});
}

function sumarPeso(topes) { return topes.reduce(function(t, x) { return t + x.peso; }, 0); }
function pesoTopes(a, b) { return sumarPeso(topesEntre(a, b)); }

// La sección que menos topa con el horario y con las horas ocupadas: { sec, peso, graves }
function menosTopes(sigla, secciones, actuales) {
	var mejor = null;
	secciones.forEach(function(sec) {
		var r = { sigla: sigla, sec: sec };
		var topes = actuales.reduce(function(l, x) { return l.concat(topesEntre(r, x)); }, topesOcupado(r));
		var peso = sumarPeso(topes) + (sec.q ? 20 : 0); // se evitan las que piden requisitos de otro plan
		if (!mejor || peso < mejor.peso) mejor = { sec: sec, peso: peso, graves: topes.filter(function(t) { return t.nivel === "grave"; }).length };
	});
	return mejor;
}
function seccionConMenosTopes(sigla, secciones) { return menosTopes(sigla, secciones, ramosDelHorario()).sec; }

// Prueba las secciones de los ramos elegidos y se queda con la combinación con menos topes
function buscarSecciones() {
	conDeshacer(function() {
		var antes = {};
		horario.elegidos.forEach(function(e) { antes[e.s] = e.n; });
		combinarSecciones();
		var cambios = horario.elegidos.filter(function(e) { return antes[e.s] !== e.n; }).map(function(e) {
			return nombreCorto(OFERTA.cursos[e.s].n) + " a la sección " + e.n;
		});
		var texto = cambios.length ? "Cambiamos " + cambios.join(", ") + ". " : "";
		var ramos = ramosDelHorario();
		var graves = todosLosTopes(ramos).filter(function(t) { return t.nivel === "grave"; });
		if (!graves.length) return texto + (cambios.length ? "Quedaste sin topes." : "Tus secciones ya están sin topes.");
		var fijo = ramos.filter(function(r) {
			return (r.otro ? [r.sec] : r.curso.s).every(function(sec) {
				return topesOcupado({ sigla: r.sigla, sec: sec }).some(function(t) { return t.nivel === "grave"; });
			});
		})[0];
		if (fijo) return texto + nombreCorto(fijo.nombre) + " topa con tus horas ocupadas en todas sus secciones.";
		var par = parSinSolucion(ramos);
		return texto + (par ? nombreCorto(par[0].nombre) + " y " + nombreCorto(par[1].nombre) + " topan en todas sus secciones: tendrías que dejar uno."
			: "No hay combinación sin topes con estos ramos; esta es la que tiene menos.");
	});
}

// Dos ramos que topan elijas las secciones que elijas
function parSinSolucion(ramos) {
	function secciones(r) {
		return (r.otro ? [r.sec] : r.curso.s).map(function(sec) { return { sigla: r.sigla, sec: sec }; });
	}
	for (var i = 0; i < ramos.length; i++) {
		for (var j = i + 1; j < ramos.length; j++) {
			var siempre = secciones(ramos[i]).every(function(a) {
				return secciones(ramos[j]).every(function(b) {
					return topesEntre(a, b).some(function(t) { return t.nivel === "grave"; });
				});
			});
			if (siempre) return [ramos[i], ramos[j]];
		}
	}
	return null;
}

function combinarSecciones() {
	var otros = ramosDelHorario().filter(function(r) { return r.otro; });
	var opciones = horario.elegidos.map(function(e) {
		var ops = OFERTA.cursos[e.s].s.map(function(sec) {
			var r = { sigla: e.s, sec: sec };
			// se prefiere la sección ya elegida y se evitan las que piden requisitos de otro plan
			r.base = (sec.n === e.n ? 0 : 0.01) + (sec.q ? 20 : 0) + sumarPeso(topesOcupado(r));
			otros.forEach(function(o) { r.base += pesoTopes(r, o); });
			return r;
		});
		return ops.sort(function(a, b) { return a.base - b.base; });
	});
	var cache = {};
	function costo(a, b) {
		var k = a.sigla + a.sec.n + "|" + b.sigla + b.sec.n;
		return cache[k] !== undefined ? cache[k] : (cache[k] = pesoTopes(a, b));
	}
	// primero los ramos con menos secciones: la búsqueda se corta antes
	var orden = opciones.map(function(_, i) { return i; })
		.sort(function(a, b) { return opciones[a].length - opciones[b].length; });
	var mejor = Infinity, mejorSel = null, sel = [], pasos = 0;
	(function probar(i, total) {
		if (total >= mejor || ++pasos > 300000) return;
		if (i === orden.length) { mejor = total; mejorSel = sel.slice(); return; }
		opciones[orden[i]].forEach(function(r) {
			var t = total + r.base;
			for (var j = 0; j < i && t < mejor; j++) t += costo(sel[j], r);
			sel[i] = r;
			probar(i + 1, t);
		});
	})(0, 0);
	if (!mejorSel) return;
	mejorSel.forEach(function(r) {
		horario.elegidos.forEach(function(e) { if (e.s === r.sigla) e.n = r.sec.n; });
	});
	dibujarHorario();
}

/* ---------- acciones ---------- */

function agregarAlHorario(sigla) {
	if (!OFERTA.cursos[sigla] || estaElegido(sigla)) return;
	horario.elegidos.push({ s: sigla, n: seccionConMenosTopes(sigla, OFERTA.cursos[sigla].s).n });
	guardarHorario();
}

function quitarDelHorario(id) {
	horario.elegidos = horario.elegidos.filter(function(e) { return e.s !== id; });
	horario.otros = horario.otros.filter(function(o) { return o.id !== id; });
	dibujarHorario();
}

// Ramos que en la malla están puestos para el semestre de la oferta
function ramosDeMiPlan() {
	var n = semestresHastaOferta();
	return Object.keys(all_ramos).filter(function(k) { return OFERTA.cursos[k] && periodoDe(k) === n; });
}

function vaciarHorario() {
	conDeshacer(function() {
		horario.elegidos = [];
		horario.otros = [];
		dibujarHorario();
		return "Vaciamos la opción " + opciones.activa + ".";
	});
}

// "L-W:3, V:2" => [["L",3,3],["W",3,3],["V",2,2]]. Devuelve null si no se entiende.
function leerBloques(texto) {
	var t = (texto || "").toUpperCase().replace(/\s/g, ""), out = [];
	if (!t) return out;
	var ok = t.split(/[,;\/]/).filter(Boolean).every(function(p) {
		var m = p.match(/^([LMWJVS](?:-[LMWJVS])*):([1-9])(?:-([1-9]))?$/);
		if (!m || (m[3] && +m[3] < +m[2])) return false;
		m[1].split("-").forEach(function(d) { out.push([d, +m[2], +(m[3] || m[2])]); });
		return true;
	});
	return ok ? out : null;
}

// "16/abr:7, 2/jun:7-8" => [["2027-04-16",7,7],...]. Devuelve null si no se entiende.
function leerPruebas(texto) {
	var t = (texto || "").toLowerCase().replace(/\s/g, ""), out = [], anio = OFERTA.periodo.split("-")[0];
	if (!t) return out;
	var ok = t.split(/[,;]/).filter(Boolean).every(function(p) {
		var m = p.match(/^(\d{1,2})[\/-](mar|abr|may|jun|jul)[a-z]*(?::([1-9])(?:-([1-9]))?)?$/);
		if (!m || (m[4] && +m[4] < +m[3])) return false;
		var mes = MESES.map(function(x) { return x.slice(0, 3); }).indexOf(m[2]);
		var d = new Date(+anio, mes, +m[1]);
		if (d.getMonth() !== mes) return false;
		out.push([isoDe(d), +(m[3] || 0), +(m[4] || m[3] || 0)]);
		return true;
	});
	return ok ? out : null;
}

function agregarOtroRamo() {
	var f = document.getElementById("form-otro");
	var nombre = f.nombre.value.trim();
	var h = leerBloques(f.clases.value), t = leerPruebas(f.pruebas.value);
	var error = !nombre ? "Escribe el nombre del ramo."
		: !h || !h.length ? "Escribe el horario como en Buscacursos, por ejemplo L-W:3 o J:5-6."
		: !t ? "Escribe las pruebas como 16/abr:7, 2/jun:7." : "";
	d3.select("#otro-error").text(error);
	if (error) return;
	horario.otros.push({ id: "otro" + Date.now(), nombre: nombre, c: parseInt(f.creditos.value, 10) || 0, h: h, a: [], t: t });
	f.reset();
	dibujarHorario();
}

/* ---------- calendario para el celular (.ics) ---------- */

function descargarCalendario() {
	var esc = function(s) { return s.replace(/([\\,;])/g, "\\$1"); };
	var hhmm = function(m) { return ("0" + Math.floor(m / 60)).slice(-2) + ("0" + m % 60).slice(-2) + "00"; };
	var lineas = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Malla Comercial UC//ES", "CALSCALE:GREGORIAN"];
	ramosDelHorario().forEach(function(r) {
		evaluacionesDe(r.sec).forEach(function(ev) {
			var dia = ev.fecha.replace(/-/g, "");
			var sig = fechaLocal(ev.fecha);
			sig.setDate(sig.getDate() + 1);
			lineas.push("BEGIN:VEVENT",
				"UID:" + r.id + "-" + dia + "-" + ev.tipo.replace(/\s/g, "") + "@mallacomercialuc",
				"DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""),
				ev.rango ? "DTSTART:" + dia + "T" + hhmm(ev.rango[0]) : "DTSTART;VALUE=DATE:" + dia,
				ev.rango ? "DTEND:" + dia + "T" + hhmm(ev.rango[1]) : "DTEND;VALUE=DATE:" + isoDe(sig).replace(/-/g, ""),
				"SUMMARY:" + esc(ev.tipo + " " + r.nombre),
				"BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(ev.tipo + " " + r.nombre), "TRIGGER:-P3D", "END:VALARM",
				"END:VEVENT");
		});
	});
	lineas.push("END:VCALENDAR");
	var a = document.createElement("a");
	a.href = URL.createObjectURL(new Blob([lineas.join("\r\n") + "\r\n"], { type: "text/calendar" }));
	a.download = "evaluaciones-" + OFERTA.periodo + ".ics";
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(function() { URL.revokeObjectURL(a.href); }, 1000);
}

/* ---------- lista de ramos para elegir ---------- */

function minorsDe(sigla) {
	return Object.keys(NOMBRE_CORTO_MINOR).filter(function(k) {
		return MINORS[k] && MINORS[k].cursos.some(function(c) { return c.s === sigla; });
	});
}

function pasaFiltro(sigla) {
	var esMalla = all_ramos[sigla] && all_ramos[sigla].sector !== "MINOR";
	if (filtroOferta === "malla") return esMalla;
	if (filtroOferta === "minor") {
		if (esMalla) return false;
		if (estado.minor) return MINORS[estado.minor].cursos.some(function(c) { return c.s === sigla; });
		return minorsDe(sigla).length > 0;
	}
	if (filtroOferta === "optativos") return /^EA[AE]3/.test(sigla) && !esMalla;
	return true;
}

var verTodaLaOferta = false;
var PANTALLA_ANGOSTA = window.matchMedia("(max-width: 960px)");

function dibujarOferta() { conservarFoco(dibujarListaOferta); }

function dibujarListaOferta() {
	var lista = d3.select("#oferta-lista");
	var scroll = lista.node().scrollTop;
	lista.html("");
	var buscar = normalizar(document.getElementById("oferta-buscar").value);
	var soloPuedo = document.getElementById("oferta-puedo").checked, soloCalzan = document.getElementById("oferta-calza").checked;
	var hechos = hechosParaOferta(), actuales = ramosDelHorario(), n = semestresHastaOferta();

	d3.selectAll(".oferta-btn")
		.classed("activo", function() { return this.dataset.filtro === filtroOferta; })
		.attr("aria-pressed", function() { return this.dataset.filtro === filtroOferta; });

	dibujarSelectorDeAreas();

	var enOfg = filtroOferta === "ofg";
	var filas = enOfg ? filasOfg(buscar, soloCalzan, actuales) : Object.keys(OFERTA.cursos).filter(function(s) {
		if (hechos.has(s)) return false;
		if (buscar) {
			var c = OFERTA.cursos[s];
			var texto = s + " " + c.n + " " + c.s.map(function(x) { return x.p; }).join(" ");
			return normalizar(texto).indexOf(buscar) !== -1; // al buscar se mira en toda la oferta
		}
		return pasaFiltro(s);
	}).map(function(s) {
		var c = OFERTA.cursos[s];
		return { s: s, c: c, req: revisarRequisitos(s, hechos), tope: menosTopes(s, c.s, actuales) };
	}).filter(function(f) { return estaElegido(f.s) || ((!soloPuedo || f.req.ok) && (!soloCalzan || !f.tope.graves)); });

	if (!enOfg) filas.sort(function(a, b) {
		function semestre(f) { return all_ramos[f.s] ? all_ramos[f.s].semestre : 99; }
		return (b.req.ok - a.req.ok) || (semestre(a) - semestre(b)) || a.s.localeCompare(b.s);
	});

	// En el celular la lista no tiene su propio scroll: se muestra por partes
	var visibles = PANTALLA_ANGOSTA.matches ? 8 : 60, ocultas = verTodaLaOferta ? 0 : filas.length - visibles;
	(ocultas > 1 ? filas.slice(0, visibles) : filas).forEach(function(f) {
		if (enOfg) return dibujarFilaOfg(lista, f, actuales.length || Object.keys(ocupado).length);
		var elegido = estaElegido(f.s);
		var fila = lista.append("div").attr("class", "oferta-fila" + (elegido ? " elegido" : ""));
		var info = fila.append("div").attr("class", "curso-info");
		var tit = info.append("div").attr("class", "curso-titulo");
		tit.append("strong").text(f.s);
		tit.append("span").text(" " + f.c.n);
		var meta = info.append("div").attr("class", "curso-meta");
		function tag(clase, texto) { meta.append("span").attr("class", "tag " + clase).text(texto); }
		tag("", f.c.c + " cr.");
		tag("", f.c.s.length === 1 ? "1 sección" : f.c.s.length + " secciones");
		if (!f.req.ok) tag(f.req.dudoso ? "tag-aviso" : "tag-falta", f.req.dudoso ? "Confirma requisitos" : "Te faltan requisitos");
		if (f.c.s.some(function(x) { return x.i; })) tag("", f.c.s.length === 1 ? "En inglés" : "Con sección en inglés");
		if (!all_ramos[f.s] || all_ramos[f.s].sector === "MINOR") {
			minorsDe(f.s).forEach(function(k) { tag("tag-minimo", NOMBRE_CORTO_MINOR[k]); });
		} else {
			tag("", "Semestre " + _s[all_ramos[f.s].semestre - 1]);
			if (n >= 1 && estado.plan[f.s] === n) tag("tag-plan", "En tu plan");
		}
		// Topes que tendría la mejor sección contra lo ya elegido
		if (!elegido && (actuales.length || Object.keys(ocupado).length)) {
			if (f.tope.graves) tag("tag-falta", "Tope con tu horario");
			else if (!f.tope.peso) tag("tag-ok", "Sin topes");
		}
		var detalle = f.c.s.length === 1 && bloquesTexto(f.c.s[0].h);
		if (detalle) info.append("div").attr("class", "curso-req").text(detalle + (f.c.s[0].p ? " · " + f.c.s[0].p : ""));
		agregarNotas(info, f.c.s, true);
		if (!f.req.ok) {
			info.append("div").attr("class", "curso-req").text(f.req.falta.length ? "Te falta: " + f.req.falta.join(", ") : "Pide: " + f.c.r);
		}
		fila.append("button").attr("type", "button")
			.attr("class", "vidrio-btn" + (elegido ? "" : " primario"))
			.attr("data-foco", "oferta-" + f.s)
			.attr("aria-label", (elegido ? "Quitar " : "Agregar ") + f.c.n)
			.text(elegido ? "Quitar" : "Agregar")
			.on("click", function() {
				if (elegido) quitarDelHorario(f.s);
				else { agregarAlHorario(f.s); dibujarHorario(); }
			});
	});
	if (ocultas > 1) {
		lista.append("button").attr("type", "button").attr("class", "vidrio-btn").text("Ver " + ocultas + " ramos más")
			.on("click", function() { verTodaLaOferta = true; dibujarOferta(); });
	}
	if (!filas.length) {
		lista.append("p").attr("class", "vacio").text("No hay ramos que coincidan." +
			(soloCalzan ? " Desmarca «Solo sin topes» para ver el resto." : soloPuedo && !enOfg ? " Desmarca «Solo los que puedo tomar» para ver el resto." : ""));
	}
	lista.node().scrollTop = scroll;
}

function normalizar(t) {
	return (t || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/* ---------- dibujo de la vista ---------- */

function dibujarHorario() {
	guardarHorario();
	if (estado.vista !== "horario") return;
	var ramos = ramosDelHorario();
	var topes = todosLosTopes(ramos);
	dibujarOferta();
	dibujarResumenHorario(ramos, topes);
	dibujarAvancePlan(ramos);
	dibujarTopes(ramos, topes);
	dibujarElegidos(ramos);
	dibujarSemana(ramos);
	dibujarEvaluaciones(ramos, topes);
	dibujarOpciones();
	dibujarControlOcupado();
	d3.selectAll(".necesita-ramos").style("display", ramos.length ? null : "none");
	d3.select("#horario-vacio").style("display", ramos.length ? "none" : null);
	d3.select("#vista-horario").classed("sin-ramos", !ramos.length && !marcandoOcupado && !Object.keys(ocupado).length);
	var plan = ramosDeMiPlan().filter(function(s) { return !estaElegido(s); });
	d3.select("#btn-traer-plan").style("display", plan.length ? null : "none")
		.text("Traer mi plan (" + plan.length + ")");
}

// Compara el horario con los ramos que la malla tiene puestos para este semestre.
// Devuelve null si no hay plan. Un curso de minor, un optativo o un ramo agregado a mano
// ocupa el espacio que le corresponde en el plan (Optativo o Minor, Optativo, Formación General).
function avancePlan(ramos) {
	var n = semestresHastaOferta();
	var plan = Object.keys(all_ramos).map(function(k) { return all_ramos[k]; })
		.filter(function(r) { return r.creditos > 0 && periodoDe(r.sigla) === n; });
	if (!plan.length) return null;
	var enPlan = {};
	plan.forEach(function(r) { enPlan[r.sigla] = true; });
	var libres = ramos.filter(function(r) { return !enPlan[r.id]; });
	function ocupar(sirve) {
		for (var i = 0; i < libres.length; i++) if (sirve(libres[i])) return libres.splice(i, 1)[0];
		return null;
	}
	// un OFG puede ser de 5 créditos (los deportes): se necesitan dos para llenar el espacio
	function llenar(creditos) {
		for (var x; creditos > 0 && (x = ocupar(function(y) { return y.otro; }));) creditos -= x.creditos;
		return creditos <= 0;
	}
	var faltan = plan.filter(function(r) {
		if (estaElegido(r.sigla)) return false;
		if (r.sector === "FG") return !llenar(r.creditos);
		if (r.sector === "OPT") return !ocupar(function(x) { return /^EA[AE]3/.test(x.id) && !all_ramos[x.id]; });
		if (r.sector === "OPM") return !ocupar(function(x) { return !x.otro && !/^EA[AE]3/.test(x.id) && !all_ramos[x.id]; });
		return true;
	});
	function suma(lista) { return lista.reduce(function(t, r) { return t + r.creditos; }, 0); }
	return { total: suma(plan), listos: suma(plan) - suma(faltan), faltan: faltan, extra: suma(libres) };
}

function dibujarAvancePlan(ramos) {
	var a = avancePlan(ramos);
	var caja = d3.select("#avance-plan").html("").style("display", a ? null : "none");
	if (!a) return;
	function suma(lista) { return lista.reduce(function(t, r) { return t + r.creditos; }, 0); }
	var fg = a.faltan.filter(function(r) { return r.sector === "FG"; });
	var resto = a.faltan.filter(function(r) { return r.sector !== "FG"; });
	caja.append("strong").text("Tienes " + a.listos + " de los " + a.total + " créditos de tu plan " + OFERTA.periodo);
	caja.append("div").attr("class", "barra").append("div").attr("class", "barra-avance")
		.style("width", Math.round(a.listos * 100 / a.total) + "%");
	if (fg.length) {
		caja.append("p").text((fg.length === 1 ? "Falta 1 OFG" : "Faltan " + fg.length + " OFG") + " (" + suma(fg) + " créditos). " +
			(ofgDeReferencia() ? "Mira los de " + OFG.periodo + " para hacerte una idea y confirma en Buscacursos." : ""))
			.append("button").attr("type", "button").attr("class", "enlace").text("Ver OFG").on("click", function() { verOfg(""); });
	}
	if (resto.length) {
		caja.append("p").text("Por agregar (" + suma(resto) + " créditos): " + resto.map(function(r) { return nombreCorto(r.nombre); }).join(", ") + ".");
	}
	if (a.extra) caja.append("p").text("Además tienes " + a.extra + " créditos que no están en tu plan.");
	if (!a.faltan.length) caja.append("p").text("Ya están todos los ramos de tu plan.");
}

function dibujarResumenHorario(ramos, topes) {
	var cr = ramos.reduce(function(t, r) { return t + r.creditos; }, 0);
	var graves = topes.filter(function(t) { return t.nivel === "grave"; }).length;
	d3.select("#horario-resumen").text(ramos.length
		? ramos.length + (ramos.length === 1 ? " ramo" : " ramos") + " · " + cr + " créditos"
		: "Opción " + opciones.activa + " vacía");
	d3.selectAll(".horario-estado")
		.style("display", ramos.length > 1 ? null : "none")
		.attr("class", "horario-estado chip " + (graves ? "chip-mal" : topes.length ? "chip-aviso" : "chip-ok"))
		.text(graves ? graves + (graves === 1 ? " tope" : " topes") + (topes.length > graves ? " y " + (topes.length - graves) + " avisos" : "")
			: topes.length ? topes.length + (topes.length === 1 ? " aviso" : " avisos") : "Sin topes");
	d3.select("#barra-horario-texto").text(ramos.length + (ramos.length === 1 ? " ramo" : " ramos") + " · " + cr + " cr");
	d3.select("#horario-exceso").text(cr > 60 ? "El sistema permite inscribir hasta 60 créditos." : "");
}

function dibujarTopes(ramos, topes) {
	var caja = d3.select("#topes").html("");
	var hechos = hechosParaOferta();
	var avisosReq = [];
	function conNombres(t) {
		return t.replace(/[A-Z]{3}\d{3}[A-Z0-9]?/g, function(k) { return all_ramos[k] ? nombreCorto(all_ramos[k].nombre) : k; });
	}
	ramos.forEach(function(r) {
		if (r.otro) return;
		var q = revisarRequisitos(r.id, hechos);
		if (q.junto.length) avisosReq.push(nombreCorto(r.nombre) + " pide cursar a la vez " + conNombres(q.junto.join(" o ")) + ". Inscribe primero " + (q.junto.length > 1 ? "uno de esos" : "ese") + ".");
		if (!q.ok && q.dudoso) avisosReq.push(nombreCorto(r.nombre) + " tiene requisitos de otro plan (" + r.curso.r + "). Confírmalos en el catálogo UC.");
		else if (!q.ok) avisosReq.push("Te faltan requisitos para " + nombreCorto(r.nombre) + (q.falta.length ? ": " + conNombres(q.falta.join(", ")) : ": pide " + r.curso.r) + ".");
		if (r.sec.q) avisosReq.push("La sección " + r.sec.n + " de " + nombreCorto(r.nombre) + " aparece con otro requisito (" + r.sec.q + "). Confirma que la puedas inscribir.");
	});
	function grupo(clase, titulo, textos) {
		if (!textos.length) return;
		// las listas largas de avisos menores parten cerradas
		var largo = clase === "tope-leve" && textos.length > 6;
		var g = caja.append(largo ? "details" : "div").attr("class", "tope-grupo " + clase);
		(largo ? g.append("summary") : g).append("h3").text(titulo + (largo ? " (" + textos.length + ")" : ""));
		var ul = g.append("ul");
		textos.forEach(function(t) { ul.append("li").text(t); });
	}
	function textos(nivel) {
		return topes.filter(function(t) { return t.nivel === nivel; }).map(function(t) { return t.texto; });
	}
	grupo("tope-grave", "Topes", textos("grave"));
	grupo("tope-leve", "Para tener en cuenta", textos("leve"));
	grupo("tope-req", "Requisitos", avisosReq);
	caja.style("display", topes.length || avisosReq.length ? null : "none");
}

function dibujarElegidos(ramos) {
	var cont = d3.select("#horario-elegidos").html("");
	ramos.forEach(function(r) {
		var otros = ramos.filter(function(x) { return x !== r; });
		var tarjeta = cont.append("div").attr("class", "elegido-ramo").style("--c", r.color);
		var cab = tarjeta.append("div").attr("class", "elegido-cab");
		var tit = cab.append("div").attr("class", "curso-titulo");
		if (!r.otro || r.ofg) tit.append("strong").text(r.sigla);
		tit.append("span").text((r.otro && !r.ofg ? "" : " ") + r.nombre);
		cab.append("button").attr("type", "button").attr("class", "btn-quitar")
			.attr("aria-label", "Quitar " + r.nombre).text("×")
			.on("click", function() { quitarDelHorario(r.id); });
		if (r.otro && !r.ofg) {
			tarjeta.append("div").attr("class", "curso-req").text(bloquesTexto(r.sec.h));
		} else {
			if (r.ofg && ofgDeReferencia()) tarjeta.append("div").attr("class", "curso-nota").text("Horario de " + OFG.periodo + ", solo de referencia.");
			var sel = tarjeta.append("select").attr("aria-label", "Sección de " + r.nombre);
			(r.ofg ? ofgs[r.sigla] : r.curso).s.forEach(function(sec) {
				var graves = menosTopes(r.sigla, [sec], otros).graves;
				var txt = "Sec. " + sec.n + " · " + (bloquesTexto(sec.h) || (r.ofg ? "sin horario fijo" : "horario por fijar")) +
					(sec.a.length ? " · ay. " + bloquesTexto(sec.a) : "") + (sec.p ? " · " + sec.p : "") + (sec.i ? " · en inglés" : "");
				sel.append("option").attr("value", sec.n).text((graves ? "⚠ " : "") + txt);
			});
			sel.property("value", r.ofg ? r.ofg.n : r.sec.n).on("change", function() {
				var n = parseInt(this.value, 10);
				if (r.ofg) return cambiarSeccionOfg(r.sigla, n);
				horario.elegidos.forEach(function(e) { if (e.s === r.id) e.n = n; });
				dibujarHorario();
			});
			if (!r.ofg) agregarNotas(tarjeta, [r.sec], true);
		}
		var fechas = tarjeta.append("ul").attr("class", "elegido-fechas");
		function fila(tipo, cuando) {
			var li = fechas.append("li");
			li.append("span").text(tipo);
			li.append("strong").text(cuando);
		}
		if (nrcDe(r)) fila("NRC", nrcDe(r));
		if (!r.sec.t.length && !r.otro) fila("Pruebas", "por fijar");
		evaluacionesDe(r.sec).forEach(function(ev) { fila(ev.tipo, fechaTexto(ev.fecha) + (ev.hora ? ", " + ev.hora : "")); });
		if (!r.sec.e && !r.otro) fila("Examen", "por fijar");
		if (r.sec.r) fila("Recuperativa", fechaTexto(r.sec.r[0]) + ", " + r.sec.r[1].replace("-", " a "));
	});
}

// Qué hay en cada módulo: { dias, maxMod, celdas: { "L3": [{ r, ay }] } }
function celdasSemana(ramos) {
	var celdas = {}, maxMod = 7, haySabado = false;
	ramos.forEach(function(r) {
		[[r.sec.h, false], [r.sec.a, true]].forEach(function(par) {
			par[0].forEach(function(b) {
				if (b[0] === "S") haySabado = true;
				for (var m = b[1]; m <= b[2]; m++) {
					maxMod = Math.max(maxMod, m);
					(celdas[b[0] + m] = celdas[b[0] + m] || []).push({ r: r, ay: par[1] });
				}
			});
		});
	});
	Object.keys(ocupado).forEach(function(k) {
		if (k[0] === "S") haySabado = true;
		maxMod = Math.max(maxMod, +k[1]);
	});
	return { dias: DIAS.slice(0, haySabado ? 6 : 5), maxMod: maxMod, celdas: celdas };
}

function dibujarSemana(ramos) { conservarFoco(function() { dibujarTablaSemana(ramos); }); }

function dibujarTablaSemana(ramos) {
	var tabla = d3.select("#semana").html("");
	var s = celdasSemana(ramos), celdas = s.celdas, dias = s.dias, maxMod = marcandoOcupado ? Math.max(8, s.maxMod) : s.maxMod;
	var fila = tabla.append("thead").append("tr");
	fila.append("th").attr("class", "col-mod").append("span").attr("class", "solo-lector").text("Módulo");
	dias.forEach(function(d) {
		var th = fila.append("th").attr("scope", "col");
		th.append("span").attr("class", "dia-largo").text(DIAS_LARGO[d]);
		th.append("span").attr("class", "dia-corto").attr("aria-hidden", "true").text(d);
	});
	var cuerpo = tabla.append("tbody");
	for (var m = 1; m <= maxMod; m++) {
		if (m === 5) cuerpo.append("tr").attr("class", "almuerzo").append("td").attr("colspan", dias.length + 1).text("Almuerzo");
		var tr = cuerpo.append("tr");
		var th = tr.append("th").attr("scope", "row").attr("class", "col-mod");
		th.append("strong").text(m);
		th.append("span").text(OFERTA.modulos[m][0]);
		dias.forEach(function(d) {
			var k = d + m, lista = celdas[k] || [], tapado = ocupado[k];
			var distintos = new Set(lista.map(function(x) { return x.r.id; })).size + (tapado ? 1 : 0);
			var td = tr.append("td").attr("class", (tapado ? "ocupado" : "") + (distintos > 1 ? " con-tope" : ""));
			if (marcandoOcupado) {
				td.append("button").attr("type", "button").attr("class", "marcar-modulo").attr("data-foco", "ocupado-" + k)
					.attr("aria-pressed", !!tapado).attr("aria-label", DIAS_LARGO[d] + ", módulo " + m + (tapado ? ", " + tapado : lista.length ? ", con clases" : ""))
					.text(tapado || (lista.length ? nombreCorto(lista[0].r.nombre) : "+")).on("click", function() { alternarOcupado(k); });
				return;
			}
			if (distintos > 1) td.attr("title", "Tope: ver el detalle").on("click", irATopes);
			else if (tapado) { td.append("span").attr("class", "ocupado-nombre").text(tapado); return; }
			var caja = td.append("div").attr("class", "celda");
			lista.forEach(function(x) {
				var b = caja.append("div").attr("class", "bloque" + (x.ay ? " ayudantia" : "")).style("--c", x.r.color)
					.attr("title", x.r.nombre + (x.ay ? " (ayudantía)" : "") + (x.r.sec.p ? " · " + x.r.sec.p : ""));
				b.append("strong").text(nombreCorto(x.r.nombre));
				b.append("span").text(x.ay ? "Ayudantía" : "Clase");
			});
		});
	}
}

// Meses del semestre (2 = marzo)
var MESES_CALENDARIO = [2, 3, 4, 5, 6];
var mesElegido = null; // el que tocó el usuario; si no, el de la primera evaluación
var mesVisible = MESES_CALENDARIO[0];

// Fechas que se informan pero no son días libres
function esSoloAviso(texto) { return /las clases$|desde las/.test(texto); }

// Lo que muestran el calendario de la página y el PDF
function datosCalendario(ramos, topes) {
	var d = { porDia: {}, todas: [], alerta: {}, especiales: {} };
	ramos.forEach(function(r) {
		evaluacionesDe(r.sec).forEach(function(ev) {
			var x = { r: r, ev: ev };
			(d.porDia[ev.fecha] = d.porDia[ev.fecha] || []).push(x);
			d.todas.push(x);
		});
	});
	function hora(x) { return x.ev.rango ? x.ev.rango[0] : 0; }
	Object.keys(d.porDia).forEach(function(k) { d.porDia[k].sort(function(a, b) { return hora(a) - hora(b); }); });
	d.todas.sort(function(a, b) { return a.ev.fecha.localeCompare(b.ev.fecha) || hora(a) - hora(b); });
	// Peor aviso de cada día
	topes.forEach(function(t) {
		if (t.fecha && (t.nivel === "grave" || !d.alerta[t.fecha])) d.alerta[t.fecha] = t.nivel;
	});
	OFERTA.fechas.forEach(function(f) {
		for (var x = fechaLocal(f[0]); isoDe(x) <= f[1]; x.setDate(x.getDate() + 1)) d.especiales[isoDe(x)] = f[2];
	});
	var sinPruebas = [], sinExamen = [];
	ramos.forEach(function(r) {
		if (r.otro) return;
		if (!r.sec.t.length) sinPruebas.push(nombreCorto(r.nombre));
		if (!r.sec.e) sinExamen.push(nombreCorto(r.nombre));
	});
	d.porFijar = [sinPruebas.length ? "Pruebas sin fecha todavía: " + sinPruebas.join(", ") + "." : "",
		sinExamen.length ? "Exámenes sin fecha todavía: " + sinExamen.join(", ") + "." : ""].join(" ").trim();
	return d;
}

function mesDe(iso) { return +iso.slice(5, 7) - 1; }

function dibujarEvaluaciones(ramos, topes) { conservarFoco(function() { dibujarCalendario(ramos, topes); }); }

function dibujarCalendario(ramos, topes) {
	var datos = datosCalendario(ramos, topes), todas = datos.todas, alerta = datos.alerta;
	mesVisible = mesElegido !== null ? mesElegido : todas.length ? mesDe(todas[0].ev.fecha) : MESES_CALENDARIO[0];
	function verMes(m) { mesElegido = m; dibujarEvaluaciones(ramos, topes); }

	// Un botón por mes, con cuántas evaluaciones trae
	var meses = d3.select("#meses").html("");
	MESES_CALENDARIO.forEach(function(m) {
		var n = todas.filter(function(x) { return mesDe(x.ev.fecha) === m; }).length;
		var b = meses.append("button").attr("type", "button").attr("data-foco", "mes-" + m)
			.attr("class", m === mesVisible ? "activo" : null).attr("aria-pressed", m === mesVisible)
			.attr("aria-label", MESES[m] + ", " + n + (n === 1 ? " evaluación" : " evaluaciones"))
			.on("click", function() { verMes(m); });
		b.append("span").attr("class", "mes-largo").text(MESES[m]);
		b.append("span").attr("class", "mes-corto").text(MESES[m].slice(0, 3));
		if (n) b.append("b").text(n);
	});
	d3.select("#btn-pdf-mes").text("Solo " + MESES[mesVisible]);

	var anio = parseInt(OFERTA.periodo, 10), grilla = d3.select("#calendario").html("");
	DIAS.forEach(function(d) {
		var t = grilla.append("div").attr("class", "mes-dia");
		t.append("span").attr("class", "dia-largo").text(DIAS_LARGO[d]);
		t.append("span").attr("class", "dia-corto").text(d);
	});
	// la semana parte el lunes y no se muestran los domingos
	var primero = new Date(anio, mesVisible, 1), hueco = (primero.getDay() + 6) % 7;
	for (var i = 0; i < (hueco === 6 ? 0 : hueco); i++) grilla.append("div").attr("class", "dia fuera");
	for (var dia = new Date(primero); dia.getMonth() === mesVisible; dia.setDate(dia.getDate() + 1)) {
		if (dia.getDay() === 0) continue;
		var iso = isoDe(dia), nota = datos.especiales[iso];
		var celda = grilla.append("div").attr("class", "dia" + (nota && !esSoloAviso(nota) ? " especial" : "") + (alerta[iso] ? " alerta-" + alerta[iso] : ""));
		celda.append("span").attr("class", "dia-num").text(dia.getDate());
		if (nota) celda.attr("title", nota).append("span").attr("class", "dia-nota").text(nota);
		(datos.porDia[iso] || []).forEach(function(x) {
			var e = celda.append("div").attr("class", "evento" + (x.ev.tipo === "Examen" ? " examen" : "")).style("--c", x.r.color)
				.attr("title", x.ev.tipo + " de " + x.r.nombre + (x.ev.hora ? ", " + x.ev.hora : ""));
			var b = e.append("b");
			b.append("span").attr("class", "dia-largo").text(x.ev.tipo);
			b.append("span").attr("class", "dia-corto").text(x.ev.tipo.replace(/^Prueba ?/, "P").replace(/^Control /, "C").replace("Examen", "Ex"));
			e.append("span").text(nombreCorto(x.r.nombre));
			if (x.ev.hora) e.append("small").text(x.ev.hora);
		});
	}
	// en el celular las notas no caben en el día y van abajo
	d3.select("#notas-mes").text(OFERTA.fechas.filter(function(f) { return mesDe(f[0]) === mesVisible; }).map(function(f) {
		var a = +f[0].slice(8), b = +f[1].slice(8);
		return (a === b ? a : a + " al " + b) + ": " + f[2];
	}).join(" · "));
	d3.select("#por-fijar").text(datos.porFijar);

	var agenda = d3.select("#agenda").html("");
	todas.forEach(function(x) {
		var li = agenda.append("li").style("--c", x.r.color)
			.attr("class", (alerta[x.ev.fecha] ? "alerta-" + alerta[x.ev.fecha] : "") + (mesDe(x.ev.fecha) === mesVisible ? " del-mes" : ""));
		li.append("span").attr("class", "agenda-fecha").text(fechaTexto(x.ev.fecha));
		var t = li.append("span").attr("class", "agenda-texto");
		t.append("strong").text(x.ev.tipo);
		t.append("span").text(" " + nombreCorto(x.r.nombre));
		li.append("span").attr("class", "agenda-hora").text(x.ev.hora || "Hora por confirmar");
	});
	if (!todas.length) agenda.append("li").attr("class", "vacio").text("Estos ramos todavía no tienen fechas publicadas.");
}

function irATopes() { irA(document.getElementById("topes")); }

function iniciarHorario() {
	d3.selectAll(".horario-estado").on("click", irATopes);
	d3.select("#btn-ver-semana").on("click", function() { irA(document.getElementById("panel-semana")); });
	PANTALLA_ANGOSTA.addListener(dibujarHorario);
	leerOpciones();
	iniciarOcupado();
	iniciarFormacion();
	iniciarBuscacursos();
	d3.selectAll(".periodo-oferta").text(OFERTA.periodo);
	d3.select("#fecha-inscripcion").text(OFERTA.inscripcion);
	d3.selectAll(".oferta-btn").on("click", function() {
		filtroOferta = this.dataset.filtro;
		verTodaLaOferta = false;
		document.getElementById("oferta-buscar").value = "";
		document.getElementById("oferta-lista").scrollTop = 0;
		dibujarOferta();
	});
	d3.select("#oferta-buscar").on("input", dibujarOferta);
	d3.select("#oferta-puedo").on("change", dibujarOferta);
	d3.select("#oferta-calza").on("change", dibujarOferta);
	d3.select("#btn-secciones").on("click", buscarSecciones);
	d3.select("#btn-ics").on("click", descargarCalendario);
	d3.selectAll(".btn-pdf").on("click", function() { calendarioPDF.descargar(undefined, this); });
	d3.select("#btn-pdf-opciones").on("click", function() { calendarioPDF.descargar("opciones", this); });
	d3.select("#btn-pdf-mes").on("click", function() { calendarioPDF.descargar(mesVisible, this); });
	d3.select("#btn-vaciar").on("click", vaciarHorario);
	d3.select("#btn-traer-plan").on("click", function() {
		ramosDeMiPlan().forEach(agregarAlHorario);
		buscarSecciones();
	});
	d3.select("#form-otro").on("submit", function() {
		d3.event.preventDefault();
		agregarOtroRamo();
	});
}
