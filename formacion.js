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
var areaOfg = ""; // la que eligió el alumno; vacía = la primera que le falta

// ¿Son los de otro semestre? Entonces solo sirven para hacerse una idea
function ofgDeReferencia() { return OFG.periodo !== OFERTA.periodo; }

function ofgElegido(sigla) {
	return horario.otros.filter(function(o) { return o.ofg && o.ofg.s === sigla; })[0] || null;
}

function ramoOfg(sigla, n) {
	var c = ofgs[sigla], sec = c && c.s.filter(function(x) { return x.n === n; })[0];
	return sec && { id: "ofg-" + sigla, nombre: c.n, c: c.c, h: sec.h, a: sec.a, t: [], p: sec.p, nrc: sec.nrc, ofg: { s: sigla, n: n } };
}

function agregarOfg(sigla, n) {
	if (!ofgs[sigla] || ofgElegido(sigla)) return;
	conDeshacer(function() {
		var sec = n || seccionConMenosTopes(sigla, ofgs[sigla].s).n;
		horario.otros.push(ramoOfg(sigla, sec));
		dibujarHorario();
		return "Agregamos " + ofgs[sigla].n + ", sección " + sec + ", a tu opción " + opciones.activa + "." +
			(ofgDeReferencia() ? " Su horario es de " + OFG.periodo + ": confirma el de " + OFERTA.periodo + " en Buscacursos." : "");
	});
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
	if (area) areaOfg = area;
	verTodosOfg = false;
	document.getElementById("ofg-buscar").value = "";
	elegirVista("horario");
	irA(document.getElementById("panel-ofg"));
}

/* ---------- los que no topan, por área ---------- */

var verTodosOfg = false; // la lista del área parte corta
var seccionesAbiertas = {}; // cursos con todas sus secciones a la vista

function enSanJoaquin(sec) { return !sec.k || sec.marca === "Online"; }

// Compara cada sección con el horario de la opción activa: { s, c, elegido, libres, topan, sinHorario }
// `libres` son [{ sec, avisos }]: no topa ninguna clase ni ayudantía, pero puede caer una prueba a esa hora.
function compararOfg(sigla, ramos) {
	var c = ofgs[sigla], otros = ramos.filter(function(r) { return !(r.ofg && r.ofg.s === sigla); });
	var res = { s: sigla, c: c, elegido: ofgElegido(sigla), libres: [], topan: [], sinHorario: [] };
	c.s.forEach(function(sec) {
		if (!sec.h.length) return res.sinHorario.push({ sec: sec, avisos: [] });
		var r = { sigla: sigla, nombre: c.n, sec: sec };
		var topes = otros.reduce(function(l, x) { return l.concat(topesEntre(r, x)); }, topesOcupado(r));
		var graves = topes.filter(function(t) { return t.nivel === "grave"; });
		(graves.length ? res.topan : res.libres).push({ sec: sec, avisos: graves.length ? graves : topes });
	});
	res.libres.sort(function(a, b) { return enSanJoaquin(b.sec) - enSanJoaquin(a.sec) || a.avisos.length - b.avisos.length || a.sec.n - b.sec.n; });
	return res;
}

function dibujarOfg() { conservarFoco(dibujarPanelOfg); }

function dibujarPanelOfg() {
	var ramos = ramosDelHorario(), hayAlgo = ramos.length || Object.keys(ocupado).length;
	var buscar = normalizar(document.getElementById("ofg-buscar").value);
	var soloCampus = document.getElementById("ofg-campus").checked, conTopes = document.getElementById("ofg-todos").checked;
	var areas = Object.keys(OFG.areas), porArea = {};
	areas.forEach(function(a) { porArea[a] = { total: 0, calzan: 0, filas: [], enHorario: false }; });
	function sirve(x) { return !soloCampus || enSanJoaquin(x.sec); }
	Object.keys(ofgs).forEach(function(s) {
		var f = compararOfg(s, ramos), a = porArea[f.c.area];
		["libres", "topan", "sinHorario"].forEach(function(k) { f[k] = f[k].filter(sirve); });
		if (f.elegido) a.enHorario = true;
		else if (!f.libres.length && !f.topan.length && !f.sinHorario.length) return;
		a.total++;
		if (f.libres.length) a.calzan++;
		if (!buscar || normalizar(s + " " + f.c.n + " " + f.c.s.map(function(x) { return x.p; }).join(" ")).indexOf(buscar) !== -1) a.filas.push(f);
	});
	// parte en la primera área que todavía falta
	var actual = areaOfg || areas.filter(function(a) { return !areaCubierta(a) && !porArea[a].enHorario; })[0] || areas[0];

	d3.select("#nota-ofg").text((ramos.length
		? "Comparamos cada sección con las clases y ayudantías de tu opción " + opciones.activa + (Object.keys(ocupado).length ? " y con tus horas ocupadas." : ".")
		: hayAlgo ? "Por ahora los comparamos solo con tus horas ocupadas. Agrega tus ramos para ver cuáles no topan."
		: "Agrega tus ramos y aquí quedan solo los OFG que no topan con ellos.") +
		(ofgDeReferencia()
			? " Son los de " + OFG.periodo + ", de referencia: revisa en Buscacursos cuáles se dictan en " + OFERTA.periodo + "."
			: " Son los de " + OFERTA.periodo + " según Buscacursos al 29 de diciembre, sin los Interárea."));

	var cont = d3.select("#ofg-areas").html("");
	areas.forEach(function(a) {
		var x = porArea[a], lista = areaCubierta(a), n = buscar ? x.filas.length : x.calzan;
		var b = cont.append("button").attr("type", "button").attr("class", "ofg-area" + (a === actual ? " activa" : "") + (lista || x.enHorario ? " lista" : ""))
			.attr("aria-pressed", a === actual).attr("data-area", a).attr("data-foco", "area-" + a)
			.on("click", function() { areaOfg = a; verTodosOfg = false; dibujarOfg(); });
		b.append("span").text(OFG.areas[a]);
		b.append("strong").text(n);
		b.append("small").text(buscar ? (n === 1 ? "resultado" : "resultados") : hayAlgo ? (n === 1 ? "sin tope" : "sin topes") + " de " + x.total : n === 1 ? "curso" : "cursos");
		if (lista || x.enHorario) b.append("em").text(lista ? "Ya la tienes" : "En tu horario");
	});
	dibujarListaOfg(porArea[actual], { nombre: OFG.areas[actual], buscar: buscar, conTopes: conTopes, hayAlgo: hayAlgo });
}

function dibujarListaOfg(area, op) {
	var cont = d3.select("#ofg-lista").html("");
	function nombre(a, b) { return a.c.n.localeCompare(b.c.n, "es"); }
	function cerca(f) { return f.libres.some(function(x) { return enSanJoaquin(x.sec); }); }
	var calzan = area.filas.filter(function(f) { return f.elegido || f.libres.length; })
		.sort(function(a, b) { return !!b.elegido - !!a.elegido || cerca(b) - cerca(a) || nombre(a, b); });
	var resto = area.filas.filter(function(f) { return !f.elegido && !f.libres.length; });
	var sinHorario = resto.filter(function(f) { return f.sinHorario.length; }).sort(nombre);
	var topan = resto.filter(function(f) { return !f.sinHorario.length; }).sort(nombre);

	if (area.filas.some(function(f) { return f.c.c === 5; })) {
		cont.append("p").attr("class", "nota-panel").text("Ojo con los de 5 créditos, como los deportes: el espacio de la malla es de 10, así que necesitas dos.");
	}
	var visibles = PANTALLA_ANGOSTA.matches ? 6 : 12, ocultos = verTodosOfg || op.buscar ? 0 : calzan.length - visibles;
	var grilla = cont.append("div").attr("class", "ofg-cursos");
	(ocultos > 1 ? calzan.slice(0, visibles) : calzan).forEach(function(f) { dibujarCursoOfg(grilla, f, f.libres, op.conTopes ? f.topan : []); });
	if (ocultos > 1) {
		cont.append("button").attr("type", "button").attr("class", "vidrio-btn ofg-mas").attr("data-foco", "ofg-mas").text("Ver los otros " + ocultos + " cursos")
			.on("click", function() { verTodosOfg = true; dibujarOfg(); });
	}
	if (!calzan.length) {
		cont.append("p").attr("class", "vacio").text(op.buscar && !area.filas.length ? "No hay cursos de " + op.nombre + " que coincidan. Mira el número de las otras áreas."
			: op.hayAlgo ? "Ningún curso de " + op.nombre + " calza con tu horario. Prueba con otra sección de tus ramos o con otra área."
			: "No hay cursos que mostrar.");
	}
	if (sinHorario.length) {
		var d = cont.append("details").attr("class", "ofg-aparte");
		if (op.buscar) d.attr("open", "");
		d.append("summary").text("Sin horario publicado (" + sinHorario.length + ")");
		d.append("p").attr("class", "nota-panel").text("Buscacursos no muestra su horario, así que no sabemos si topan.");
		var g = d.append("div").attr("class", "ofg-cursos");
		sinHorario.forEach(function(f) { dibujarCursoOfg(g, f, f.sinHorario, []); });
	}
	if (op.conTopes && topan.length) {
		cont.append("h3").text("Topan con tu horario (" + topan.length + ")");
		var t = cont.append("div").attr("class", "ofg-cursos");
		topan.forEach(function(f) { dibujarCursoOfg(t, f, [], f.topan); });
	}
}

function dibujarCursoOfg(cont, f, buenas, malas) {
	var caja = cont.append("article").attr("class", "ofg-curso" + (f.elegido ? " elegido" : "")).attr("data-ofg", f.s);
	var tit = caja.append("div").attr("class", "curso-titulo");
	tit.append("strong").text(f.s);
	tit.append("span").text(" " + f.c.n);
	tit.append("small").text(" " + f.c.c + " cr.");
	var filas = buenas.map(function(x) { return { x: x, tope: false }; }).concat(malas.map(function(x) { return { x: x, tope: true }; }));
	if (f.elegido) { // la que ya tomó va primero, aunque tope
		var n = f.elegido.ofg.n;
		filas = filas.filter(function(y) { return y.x.sec.n !== n; });
		filas.unshift({ x: { sec: f.c.s.filter(function(s) { return s.n === n; })[0], avisos: [] }, tope: false, elegida: true });
	}
	var abierto = seccionesAbiertas[f.s] || filas.length <= 3;
	(abierto ? filas : filas.slice(0, 2)).forEach(function(y) {
		var sec = y.x.sec, fila = caja.append("div").attr("class", "ofg-seccion");
		var info = fila.append("div");
		var linea = info.append("div");
		linea.append("strong").text(bloquesTexto(sec.h) || "Sin horario");
		if (sec.a.length) linea.append("span").text(" · ay. " + bloquesTexto(sec.a));
		info.append("div").attr("class", "curso-req").text("Sec. " + sec.n + (sec.nrc ? " · NRC " + sec.nrc : "") + (sec.p ? " · " + sec.p : ""));
		var marcas = [];
		if (sec.k && !(sec.marca === "Online")) marcas.push(["tag-aviso", sec.k]);
		if (sec.marca) marcas.push(["", sec.marca]);
		if (y.tope) marcas.push(["tag-falta", y.x.avisos[0].texto]);
		else if (y.x.avisos.length) marcas.push(["tag-aviso", y.x.avisos.length === 1 ? y.x.avisos[0].texto.replace(/ durante la .*/, " a esa hora") : y.x.avisos.length + " pruebas caen a esa hora", y.x.avisos.map(function(t) { return t.texto; }).join("\n")]);
		if (marcas.length) {
			var meta = info.append("div").attr("class", "curso-meta");
			marcas.forEach(function(m) { meta.append("span").attr("class", "tag " + m[0]).attr("title", m[2] || null).text(m[1]); });
		}
		fila.append("button").attr("type", "button").attr("class", "vidrio-btn" + (y.elegida || y.tope || f.elegido ? "" : " primario")).attr("data-foco", "ofg-" + f.s + "-" + sec.n)
			.attr("aria-label", (y.elegida ? "Quitar " : f.elegido ? "Cambiar a la sección " + sec.n + " de " : "Agregar la sección " + sec.n + " de ") + f.c.n)
			.text(y.elegida ? "Quitar" : f.elegido ? "Cambiar" : "Agregar")
			.on("click", function() {
				areaOfg = f.c.area; // al agregarlo su área queda lista, pero no hay que saltar a otra
				var boton = this, antes = boton.getBoundingClientRect().top;
				if (y.elegida) quitarDelHorario("ofg-" + f.s); else if (f.elegido) cambiarSeccionOfg(f.s, sec.n); else agregarOfg(f.s, sec.n);
				// lo de arriba cambia de alto: se deja el curso en el mismo lugar de la pantalla
				var curso = document.querySelector('[data-ofg="' + f.s + '"] .vidrio-btn');
				if (curso) window.scrollBy(0, curso.getBoundingClientRect().top - antes);
			});
	});
	if (!abierto) {
		caja.append("button").attr("type", "button").attr("class", "enlace").attr("data-foco", "sec-" + f.s).text("Ver " + (filas.length - 2) + " secciones más")
			.on("click", function() { seccionesAbiertas[f.s] = true; dibujarOfg(); });
	}
}

function iniciarFormacion() {
	d3.select("#btn-ir-ofg").on("click", function() { verOfg(""); });
	d3.select("#ofg-buscar").on("input", dibujarOfg);
	d3.selectAll("#ofg-campus, #ofg-todos").on("change", dibujarOfg);
}
