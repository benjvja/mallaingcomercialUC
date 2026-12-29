/*
 * Formación General: catálogo de OFG para armar el horario y área de cada espacio de la malla.
 * Un OFG elegido se guarda en horario.otros, igual que un ramo de otra facultad, más { ofg: { s, n } }.
 */
var ofgs = {}; // por sigla, con el mismo formato que un curso de la oferta
OFG.cursos.forEach(function(c) {
	ofgs[c[0]] = {
		n: c[1], c: c[2], area: c[3],
		s: c[4].map(function(x) {
			return { n: x[0], p: x[1] || "", h: leerBloques(x[2]) || [], a: leerBloques(x[3]) || [], t: [], k: x[4] || "", marca: x[5] || "", nrc: x[6] || "" };
		})
	};
});
// Los espacios FG1 a FG5 se reparten estas áreas; Teología y Filosofía tienen su propio ramo en la malla
var AREAS_LIBRES = ["ART", "HUM", "SAL", "CYT", "ECO"];
var areaOfg = "";

// Los OFG son del semestre pasado: sirven para hacerse una idea
function ofgDeReferencia() { return OFG.periodo !== OFERTA.periodo; }

function ofgElegido(sigla) {
	return horario.otros.filter(function(o) { return o.ofg && o.ofg.s === sigla; })[0] || null;
}

function ramoOfg(sigla, n) {
	var c = ofgs[sigla], sec = c && c.s.filter(function(x) { return x.n === n; })[0];
	return sec && { id: "ofg-" + sigla, nombre: c.n, c: c.c, h: sec.h, a: sec.a, t: [], p: sec.p, nrc: sec.nrc, ofg: { s: sigla, n: n } };
}

function agregarOfg(sigla) {
	if (!ofgs[sigla] || ofgElegido(sigla)) return;
	horario.otros.push(ramoOfg(sigla, seccionConMenosTopes(sigla, ofgs[sigla].s).n));
	dibujarHorario();
	if (ofgDeReferencia()) mostrarMensaje("Agregamos " + ofgs[sigla].n + " con su horario de " + OFG.periodo + ". Confírmalo cuando Buscacursos publique " + OFERTA.periodo + ".");
}

function cambiarSeccionOfg(sigla, n) {
	horario.otros = horario.otros.map(function(o) { return o.ofg && o.ofg.s === sigla ? ramoOfg(sigla, n) : o; });
	dibujarHorario();
}

/* ---------- áreas ---------- */

function esEspacioFG(sigla) { return /^FG\d/.test(sigla); }

// ¿Ya aprobó o está cursando esa área?
function areaCubierta(area) {
	function lista(s) { return estado.aprobados.has(s) || estado.cursando.has(s); }
	if (area === "TEO") return lista("TTF");
	if (area === "FIL") return lista("FIL2001");
	return Object.keys(estado.areasFG).some(function(k) { return estado.areasFG[k] === area && lista(k); });
}

function asignarArea(sigla, area) {
	conDeshacer(function() {
		var antes = estado.areasFG[sigla];
		Object.keys(estado.areasFG).forEach(function(k) { if (estado.areasFG[k] === area) delete estado.areasFG[k]; });
		if (antes === area) delete estado.areasFG[sigla]; else estado.areasFG[sigla] = area;
		dibujarMalla();
		return antes === area ? "Ese espacio quedó sin área." : "Ese espacio quedó para " + OFG.areas[area] + ".";
	});
}

// Dentro del detalle de un ramo de Formación General
function dibujarAreas(pop, r) {
	var libre = esEspacioFG(r.sigla), area = libre ? estado.areasFG[r.sigla] : { TTF: "TEO", FIL2001: "FIL" }[r.sigla];
	if (!libre && !area) return;
	if (libre) {
		pop.append("div").attr("class", "pop-titulo").text("¿De qué área es?");
		var grid = pop.append("div").attr("class", "pop-areas");
		AREAS_LIBRES.forEach(function(a) {
			var otro = Object.keys(estado.areasFG).some(function(k) { return k !== r.sigla && estado.areasFG[k] === a; });
			grid.append("button").attr("type", "button").attr("class", "pop-chip" + (area === a ? " activo" : "") + (otro ? " invalido" : ""))
				.attr("aria-pressed", area === a).attr("title", otro ? "Ya la usas en otro espacio" : null).text(OFG.areas[a])
				.on("click", function() { cerrarPopover(); asignarArea(r.sigla, a); });
		});
	}
	if (r.isApproved()) return;
	pop.append("button").attr("type", "button").attr("class", "vidrio-btn pop-ver-ofg")
		.text("Ver cursos de " + (area ? OFG.areas[area] : "Formación General"))
		.on("click", function() { cerrarPopover(); verOfg(area || ""); });
}

function verOfg(area) {
	areaOfg = area;
	filtroOferta = "ofg";
	document.getElementById("oferta-buscar").value = "";
	elegirVista("horario");
	irA(document.querySelector(".oferta"));
}

/* ---------- lista ---------- */

function dibujarSelectorDeAreas() {
	var enOfg = filtroOferta === "ofg";
	d3.select("#oferta-areas").style("display", enOfg ? null : "none");
	d3.select("#label-puedo").style("display", enOfg ? "none" : null);
	if (!enOfg) return;
	var sel = d3.select("#area-ofg").html("");
	sel.append("option").attr("value", "").text("Todas las áreas");
	Object.keys(OFG.areas).forEach(function(a) {
		sel.append("option").attr("value", a).text(OFG.areas[a] + (areaCubierta(a) ? " ✓ ya la tienes" : ""));
	});
	sel.property("value", areaOfg);
	d3.select("#nota-ofg").text(ofgDeReferencia()
		? "Buscacursos todavía no publica los OFG de " + OFERTA.periodo + ". Estos son los de " + OFG.periodo + ", con su horario de ese semestre, para que te hagas una idea."
		: "Los OFG de " + OFERTA.periodo + " que cuentan para tu malla.");
}

// Filas del catálogo para la lista de Tomar ramos
function filasOfg(buscar, soloCalzan, actuales) {
	return Object.keys(ofgs).filter(function(s) {
		var c = ofgs[s];
		if (areaOfg ? c.area !== areaOfg : areaCubierta(c.area) && !ofgElegido(s) && !buscar) return false;
		return !buscar || normalizar(s + " " + c.n + " " + c.s.map(function(x) { return x.p; }).join(" ")).indexOf(buscar) !== -1;
	}).map(function(s) {
		return { s: s, c: ofgs[s], tope: menosTopes(s, ofgs[s].s, actuales) };
	}).filter(function(f) { return !soloCalzan || ofgElegido(f.s) || !f.tope.graves; })
		.sort(function(a, b) { return !!ofgElegido(b.s) - !!ofgElegido(a.s); });
}

function dibujarFilaOfg(lista, f, hayRamos) {
	var elegido = ofgElegido(f.s), sec = f.c.s.filter(function(x) { return x.n === (elegido ? elegido.ofg.n : f.tope.sec.n); })[0];
	var fila = lista.append("div").attr("class", "oferta-fila" + (elegido ? " elegido" : ""));
	var info = fila.append("div").attr("class", "curso-info");
	var tit = info.append("div").attr("class", "curso-titulo");
	tit.append("strong").text(f.s);
	tit.append("span").text(" " + f.c.n);
	var meta = info.append("div").attr("class", "curso-meta");
	function tag(clase, texto) { meta.append("span").attr("class", "tag " + clase).text(texto); }
	tag("tag-minimo", OFG.areas[f.c.area]);
	tag("", f.c.c + " cr.");
	if (f.c.s.length > 1) tag("", f.c.s.length + " secciones");
	if (sec.marca) tag("", sec.marca);
	if (sec.k) tag("", sec.k);
	if (!elegido && hayRamos) {
		if (f.tope.graves) tag("tag-falta", "Tope con tu horario");
		else if (sec.h.length) tag("tag-ok", "Sin topes");
	}
	info.append("div").attr("class", "curso-req").text((bloquesTexto(sec.h.concat(sec.a)) || "Sin horario fijo") + (sec.p ? " · " + sec.p : ""));
	fila.append("button").attr("type", "button").attr("class", "vidrio-btn" + (elegido ? "" : " primario")).attr("data-foco", "ofg-" + f.s)
		.attr("aria-label", (elegido ? "Quitar " : "Agregar ") + f.c.n).text(elegido ? "Quitar" : "Agregar")
		.on("click", function() { if (elegido) quitarDelHorario("ofg-" + f.s); else agregarOfg(f.s); });
}

function iniciarFormacion() {
	d3.select("#area-ofg").on("change", function() {
		areaOfg = this.value;
		verTodaLaOferta = false;
		dibujarOferta();
	});
}
