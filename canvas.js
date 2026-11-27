// Los datos de las mallas (datasets, colorSets) están en data.js y los minors en minors.js

var MENCIONES = {
	ICOMA: 'Administración de Empresas',
	ICOME: 'Economía'
};
// Espacios de "Optativo de Profundización ó Curso de Minor" que se llenan con el minor elegido
var SLOTS_MINOR = ["OPM1", "OPM2", "OPM3", "OPM4", "OPM5"];
var COL_WIDTH = 130;
var _s = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

var scaleX = 1, scaleY = 1;
var malla = {};
var all_ramos = {};
var total_creditos = 0;
var total_ramos = 0;

/* ---------- estado guardado en el navegador ---------- */

function storageGet(key) {
	try { return localStorage.getItem(key); } catch (e) { return null; }
}
function storageSet(key, value) {
	try { localStorage.setItem(key, value); } catch (e) { /* modo privado, etc. */ }
}
function leerJSON(key, porDefecto) {
	try { return JSON.parse(storageGet(key)) || porDefecto; } catch (e) { return porDefecto; }
}

var estado = {
	mencion: storageGet("malla_mencion") || "ICOMA",
	minor: storageGet("malla_minor") || "",
	// cursos elegidos por cada minor: { INN: ["EAA209D", ...], ... }
	cursosMinor: leerJSON("malla_cursos_minor", {}),
	// siglas aprobadas (compartidas entre menciones)
	aprobados: new Set((storageGet("malla_aprobados") || "").split(",").filter(Boolean)),
	// siglas que se están cursando este semestre
	cursando: new Set((storageGet("malla_cursando") || "").split(",").filter(Boolean))
};

// Qué hace un click sobre un ramo: "aprobar" o "cursando"
var modoClick = "aprobar";
var resaltarDisponibles = storageGet("malla_resaltar") === "1";
// Sectores que no se cuentan como "ramos" ni como "disponibles" en el resumen
var SIN_CONTAR_RAMOS = ["REQ"];
var SIN_CONTAR_DISPONIBLES = ["REQ", "FG", "OPM", "OPT"];

function clickRamo(r) {
	if (modoClick === "cursando") {
		if (r.isApproved()) r.approveRamo(true);
		r.setCursando(!r.isCursando());
	} else {
		r.approveRamo();
	}
}

// Migrar el progreso de la versión anterior (una lista por mención)
if (storageGet("malla_aprobados") === null) {
	["approvedRamos_ICOMA", "approvedRamos_ICOME"].forEach(function(k) {
		(storageGet(k) || "").split(",").filter(Boolean).forEach(function(s) { estado.aprobados.add(s); });
	});
}

// Los links antiguos ?m=ICOMA / ?m=ICOME siguen funcionando
var params = new URLSearchParams(window.location.search);
if (params.has('m') && datasets[params.get('m')]) estado.mencion = params.get('m');
if (!datasets[estado.mencion]) estado.mencion = "ICOMA";
if (estado.minor && !MINORS[estado.minor]) estado.minor = "";

function guardarEstado() {
	storageSet("malla_mencion", estado.mencion);
	storageSet("malla_minor", estado.minor);
	storageSet("malla_cursos_minor", JSON.stringify(estado.cursosMinor));
	storageSet("malla_aprobados", Array.from(estado.aprobados).join(","));
	storageSet("malla_cursando", Array.from(estado.cursando).join(","));
}

function cursosElegidos() {
	if (!estado.minor) return [];
	return estado.cursosMinor[estado.minor] || [];
}

function cursoMinor(sigla) {
	var m = MINORS[estado.minor];
	if (!m) return null;
	for (var i = 0; i < m.cursos.length; i++) if (m.cursos[i].s === sigla) return m.cursos[i];
	return null;
}

/* ---------- requisitos con texto UC ("A o (B y C(c))") ---------- */

// Devuelve una función (aprobados) => bool. Los correquisitos "(c)" no bloquean.
function compilarRequisito(texto) {
	var tokens = (texto || "").match(/[A-Z]{3}\d{3}[A-Z0-9]?(\(c\))?|\(|\)|\by\b|\bo\b/g) || [];
	var pos = 0;
	function expr() {
		var f = term();
		while (tokens[pos] === "o") {
			pos++;
			var a = f, b = term();
			f = (function(a, b) { return function(ap) { return a(ap) || b(ap); }; })(a, b);
		}
		return f;
	}
	function term() {
		var f = factor();
		while (tokens[pos] === "y") {
			pos++;
			var a = f, b = factor();
			f = (function(a, b) { return function(ap) { return a(ap) && b(ap); }; })(a, b);
		}
		return f;
	}
	function factor() {
		var t = tokens[pos++];
		if (t === "(") {
			var f = expr();
			if (tokens[pos] === ")") pos++;
			return f;
		}
		if (!t) return function() { return true; };
		if (/\(c\)$/.test(t)) return function() { return true; };
		return function(ap) { return ap.has(t); };
	}
	if (!tokens.length) return function() { return true; };
	try { return expr(); } catch (e) { return function() { return true; }; }
}

/* ---------- dibujo de la malla ---------- */

function datosConMinor() {
	var base = datasets[estado.mencion];
	var elegidos = cursosElegidos();
	var data = {};
	Object.keys(base).forEach(function(sem) {
		data[sem] = base[sem].map(function(r) {
			var i = SLOTS_MINOR.indexOf(r[1]);
			if (i === -1 || !elegidos[i]) return r;
			var c = cursoMinor(elegidos[i]);
			if (!c) return r;
			return [c.n, c.s, c.c, "MINOR", [], [], c.r];
		});
	});
	return data;
}

function dibujarMalla() {
	var data = datosConMinor(),
		colorBySector = colorSets[estado.mencion];

	d3.select(".canvas").selectAll("*").remove();
	d3.select(".color-description").selectAll("*").remove();
	APPROVED = [];
	malla = {};
	all_ramos = {};
	total_creditos = 0;
	total_ramos = 0;

	var semesterKeys = Object.keys(data).sort(function(a, b) {
		return parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10);
	});

	var id = 1, longest_semester = 0;
	semesterKeys.forEach(function(key) {
		malla[key] = {};
		longest_semester = Math.max(longest_semester, data[key].length);
		data[key].forEach(function(r) {
			var nuevo = new Ramo(r[0], r[1], r[2], r[3], r[4], id++, colorBySector, r[5]);
			if (r[6] !== undefined) {
				nuevo.reqFn = compilarRequisito(r[6]);
				nuevo.reqTexto = r[6] || "Sin requisitos";
			}
			malla[key][r[1]] = nuevo;
			all_ramos[r[1]] = nuevo;
			total_creditos += r[2];
			total_ramos++;
		});
	});

	// En pantallas angostas se achica un poco la malla, pero nunca tanto que no se
	// pueda leer: el resto se ve deslizando horizontalmente.
	var container = document.querySelector('.canvas');
	var available = (container ? container.clientWidth : window.innerWidth) - 10;
	var required = COL_WIDTH * semesterKeys.length + 10;
	scaleX = Math.min(1, Math.max(available / required, 0.75));

	var width = COL_WIDTH * semesterKeys.length * scaleX + 20,
		height = (110 * longest_semester + 40) * scaleY + 30;

	var svg = d3.select(".canvas").append("svg")
		.attr("width", width)
		.attr("height", height);
	var defs = svg.append("defs");
	defs.append("filter").attr("id", "sombra-ramo")
		.attr("x", "-20%").attr("y", "-20%").attr("width", "140%").attr("height", "150%")
		.append("feDropShadow")
		.attr("dx", 0).attr("dy", 2).attr("stdDeviation", 3)
		.attr("flood-color", "#0b1b3a").attr("flood-opacity", 0.1);
	var brillo = defs.append("linearGradient").attr("id", "brillo-ramo")
		.attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 1);
	brillo.append("stop").attr("offset", "0%").attr("stop-color", "#ffffff").attr("stop-opacity", 0.75);
	brillo.append("stop").attr("offset", "100%").attr("stop-color", "#ffffff").attr("stop-opacity", 0);

	var drawer = svg.append('g').attr('transform', 'translate(10, 20)');

	// Leyenda (solo los sectores que aparecen)
	var usados = new Set();
	Object.keys(all_ramos).forEach(function(k) { usados.add(all_ramos[k].sector); });
	Object.keys(colorBySector).filter(function(k) { return usados.has(k); }).forEach(function(key) {
		var item = d3.select(".color-description").append("div").attr("class", "leyenda-item");
		item.append("span").attr("class", "leyenda-color")
			.style("background", colorBySector[key][0]);
		item.append("span").text(colorBySector[key][1]);
	});

	var globalX = 0;
	semesterKeys.forEach(function(semKey, i) {
		var globalY = 0;
		var mencion = i >= 8;
		drawer.append("rect")
			.attr("x", globalX).attr("y", globalY)
			.attr("width", 120 * scaleX).attr("height", 28 * scaleY)
			.attr("rx", 14)
			.attr("fill", mencion ? AZUL : "#ffffff")
			.attr("fill-opacity", mencion ? 0.92 : 0.7)
			.attr("stroke", mencion ? "none" : "rgba(0,0,0,0.06)")
			.attr("filter", "url(#sombra-ramo)");
		drawer.append("text")
			.attr('x', globalX + 60 * scaleX)
			.attr('y', globalY + 18.5 * scaleY)
			.text("Semestre " + _s[i])
			.attr('text-anchor', 'middle')
			.attr("font-size", 11.5)
			.attr("font-weight", 600)
			.attr("letter-spacing", "0.02em")
			.attr("fill", mencion ? "#ffffff" : TINTA);
		globalY += 40 * scaleY;

		Object.keys(malla[semKey]).forEach(function(ramoKey) {
			malla[semKey][ramoKey].draw(drawer, globalX, globalY, scaleX, scaleY);
			globalY += 110 * scaleY;
		});
		globalX += COL_WIDTH * scaleX;
	});
	drawer.selectAll(".ramo-label")
		.call(wrap, 100 * scaleX, 54 * scaleY);

	// Marcar los aprobados guardados
	estado.aprobados.forEach(function(sigla) {
		if (all_ramos[sigla] && !all_ramos[sigla].isApproved()) all_ramos[sigla].approveRamo(true);
	});
	estado.cursando.forEach(function(sigla) {
		if (all_ramos[sigla] && !all_ramos[sigla].isApproved()) all_ramos[sigla].setCursando(true, true);
	});

	onRamosChange = actualizar;
	actualizar();
}

// Revisa prerrequisitos, actualiza los créditos y guarda el progreso
function actualizar() {
	Object.keys(all_ramos).forEach(function(k) {
		var r = all_ramos[k];
		if (r.isApproved()) estado.aprobados.add(k); else estado.aprobados.delete(k);
		if (r.isCursando()) estado.cursando.add(k); else estado.cursando.delete(k);
		r.verifyPrer();
	});
	actualizarResumen();
	guardarEstado();
	dibujarPanelMinor();
}

// Tarjetas de avance de arriba
function actualizarResumen() {
	var ramos = Object.keys(all_ramos).map(function(k) { return all_ramos[k]; });
	var creditos = 0, aprob = 0, totalContables = 0, cursando = 0, crCursando = 0, disponibles = 0;
	ramos.forEach(function(r) {
		var contable = SIN_CONTAR_RAMOS.indexOf(r.sector) === -1;
		if (contable) totalContables++;
		if (r.isApproved()) {
			creditos += r.creditos;
			if (contable) aprob++;
		}
		if (r.isCursando()) { cursando++; crCursando += r.creditos; }
		if (r.isDisponible() && SIN_CONTAR_DISPONIBLES.indexOf(r.sector) === -1) disponibles++;
	});
	var pct = total_creditos ? Math.floor(creditos * 100 / total_creditos) : 0;
	d3.select("#stat-creditos").text(creditos);
	d3.select("#stat-creditos-total").text(total_creditos);
	d3.select("#stat-barra").style("width", pct + "%");
	d3.select("#stat-pct").text(pct + "% aprobado");
	d3.select("#stat-ramos").text(aprob);
	d3.select("#stat-ramos-total").text(totalContables);
	d3.select("#stat-cursando").text(cursando);
	d3.select("#stat-cursando-cr").text(crCursando + " créditos este semestre");
	d3.select("#stat-disponibles").text(disponibles);
}

function elegirModo(m) {
	modoClick = m;
	d3.selectAll(".modo-btn")
		.classed("activo", function() { return this.dataset.modo === m; })
		.attr("aria-pressed", function() { return this.dataset.modo === m; });
	d3.select("body").classed("modo-cursando", m === "cursando");
}

function alternarResaltar() {
	resaltarDisponibles = !resaltarDisponibles;
	storageSet("malla_resaltar", resaltarDisponibles ? "1" : "0");
	d3.select("#btn-resaltar").classed("activo", resaltarDisponibles)
		.attr("aria-pressed", resaltarDisponibles);
	actualizar();
}

// Marca como aprobados todos los ramos hasta el semestre elegido
function avanceRapido(hasta) {
	var n = parseInt(hasta, 10);
	document.getElementById("avance-rapido").value = "";
	if (!n) return;
	if (!confirm("¿Marcar como aprobados todos los ramos de los semestres I a " + _s[n - 1] + "?")) return;
	Object.keys(malla).forEach(function(sem) {
		if (parseInt(sem.slice(1), 10) > n) return;
		Object.keys(malla[sem]).forEach(function(k) {
			if (!malla[sem][k].isApproved()) malla[sem][k].approveRamo(true);
		});
	});
	actualizar();
}

function limpiarCursando() {
	Object.keys(all_ramos).forEach(function(k) {
		if (all_ramos[k].isCursando()) all_ramos[k].setCursando(false, true);
	});
	estado.cursando.clear();
	actualizar();
}

/* ---------- controles: mención y minor ---------- */

function elegirMencion(m) {
	if (!datasets[m] || m === estado.mencion) return;
	estado.mencion = m;
	try { history.replaceState(null, "", "?m=" + m); } catch (e) {}
	actualizarControles();
	dibujarMalla();
}

function elegirMinor(m) {
	estado.minor = MINORS[m] ? m : "";
	actualizarControles();
	dibujarMalla();
}

function actualizarControles() {
	d3.selectAll(".mencion-btn")
		.classed("activo", function() { return this.dataset.m === estado.mencion; })
		.attr("aria-pressed", function() { return this.dataset.m === estado.mencion; });
	d3.select("#carrera").text("Mención " + MENCIONES[estado.mencion]);
	document.title = "Malla Interactiva Ing. Comercial UC · " + MENCIONES[estado.mencion];
	document.getElementById("minor-select").value = estado.minor;
}

function iniciarControles() {
	var select = d3.select("#minor-select");
	select.append("option").attr("value", "").text("Sin elegir todavía");
	Object.keys(MINORS).forEach(function(k) {
		select.append("option").attr("value", k).text(MINORS[k].nombre);
	});
	select.on("change", function() { elegirMinor(this.value); });
	d3.selectAll(".mencion-btn").on("click", function() { elegirMencion(this.dataset.m); });
	d3.select("#buscar-curso").on("input", dibujarPanelMinor);
	d3.select("#solo-disponibles").on("change", dibujarPanelMinor);
	d3.selectAll(".modo-btn").on("click", function() { elegirModo(this.dataset.modo); });
	d3.select("#btn-resaltar").on("click", alternarResaltar)
		.classed("activo", resaltarDisponibles).attr("aria-pressed", resaltarDisponibles);
	var avance = d3.select("#avance-rapido");
	avance.append("option").attr("value", "").text("Avance rápido…");
	for (var i = 1; i <= 10; i++) {
		avance.append("option").attr("value", i).text("Aprobado hasta semestre " + _s[i - 1]);
	}
	avance.on("change", function() { avanceRapido(this.value); });
	elegirModo("aprobar");
	actualizarControles();
}

/* ---------- panel del minor ---------- */

// Por qué un curso no se puede elegir (o "" si se puede)
function motivoBloqueo(c, elegidos) {
	if (elegidos.indexOf(c.s) !== -1) return "";
	var base = datasets[estado.mencion];
	var enMalla = Object.keys(base).some(function(sem) {
		return base[sem].some(function(r) { return r[1] === c.s; });
	});
	if (enMalla) return "Ya es obligatorio en tu malla";
	if (c.nota && estado.mencion === "ICOME" && c.s === "EAE3210") return "No cuenta para el minor en la mención Economía";
	var eq = (c.eq || []).filter(function(s) { return elegidos.indexOf(s) !== -1; });
	if (eq.length) return "Equivalente a " + eq.join(", ") + ", que ya elegiste";
	if (elegidos.length >= SLOTS_MINOR.length) return "Ya llenaste los " + SLOTS_MINOR.length + " espacios";
	return "";
}

function textoRequisito(c, aprobados) {
	// Resalta cada sigla según si ya está aprobada
	var cont = document.createElement("span");
	if (!c.r) { cont.textContent = "Sin requisitos"; return cont; }
	c.r.split(/([A-Z]{3}\d{3}[A-Z0-9]?)/).forEach(function(parte) {
		if (/^[A-Z]{3}\d{3}[A-Z0-9]?$/.test(parte)) {
			var s = document.createElement("span");
			s.textContent = parte;
			if (aprobados.has(parte)) {
				s.className = "req-ok"; s.title = "Aprobado";
			} else if (all_ramos[parte]) {
				s.className = "req-falta"; s.title = all_ramos[parte].nombre + " (no aprobado)";
			} else {
				s.className = "req-otro"; s.title = "Sigla de otro plan o que no está en tu malla";
			}
			cont.appendChild(s);
		} else {
			cont.appendChild(document.createTextNode(parte));
		}
	});
	return cont;
}

function dibujarPanelMinor() {
	var panel = d3.select("#panel-minor");
	var m = MINORS[estado.minor];
	panel.style("display", m ? null : "none");
	if (!m) return;

	var elegidos = cursosElegidos();
	var aprobados = new Set(APPROVED.map(function(r) { return r.sigla; }));

	d3.select("#minor-titulo").text(m.nombre + (m.codigo ? " (" + m.codigo + ")" : ""));
	d3.select("#minor-descripcion").text(m.descripcion);
	d3.select("#minor-regla").text(m.regla);

	// Progreso
	var creditos = 0, creditosAprob = 0, tieneMinimo = false;
	elegidos.forEach(function(s) {
		var c = cursoMinor(s);
		if (!c) return;
		creditos += c.c;
		if (aprobados.has(s)) creditosAprob += c.c;
		if (c.m) tieneMinimo = true;
	});
	var hayMinimos = m.cursos.some(function(c) { return c.m; });
	var prog = d3.select("#minor-progreso").html("");
	function chip(ok, texto) {
		prog.append("span").attr("class", "chip " + (ok ? "chip-ok" : "chip-pend")).text((ok ? "✓ " : "• ") + texto);
	}
	chip(elegidos.length >= 5, "Cursos elegidos: " + elegidos.length + " de 5");
	chip(creditos >= 50, "Créditos elegidos: " + creditos + " de 50");
	if (hayMinimos) chip(tieneMinimo, tieneMinimo ? "Incluye curso mínimo" : "Falta un curso mínimo");
	chip(creditosAprob >= 50, "Aprobados: " + creditosAprob + " cr.");

	// Lista de cursos
	var filtro = (document.getElementById("buscar-curso").value || "").trim().toLowerCase();
	var soloDisponibles = document.getElementById("solo-disponibles").checked;
	var lista = d3.select("#minor-cursos");
	var scroll = lista.node().scrollTop;
	lista.html("");
	var mostrados = 0;

	var cursos = m.cursos.slice().sort(function(a, b) {
		return (elegidos.indexOf(a.s) === -1) - (elegidos.indexOf(b.s) === -1) || (b.m || 0) - (a.m || 0);
	});
	cursos.forEach(function(c) {
		var elegido = elegidos.indexOf(c.s) !== -1;
		var cumple = compilarRequisito(c.r)(aprobados);
		var bloqueo = motivoBloqueo(c, elegidos);
		if (filtro && (c.s + " " + c.n).toLowerCase().indexOf(filtro) === -1) return;
		if (soloDisponibles && !elegido && (!cumple || bloqueo)) return;
		mostrados++;

		var fila = lista.append("label").attr("class", "curso" + (elegido ? " elegido" : "") + (bloqueo ? " bloqueado" : ""));
		fila.append("input").attr("type", "checkbox")
			.property("checked", elegido)
			.property("disabled", !!bloqueo)
			.on("change", function() { alternarCurso(c.s, this.checked); });
		var info = fila.append("div").attr("class", "curso-info");
		var titulo = info.append("div").attr("class", "curso-titulo");
		titulo.append("strong").text(c.s);
		titulo.append("span").text(" " + c.n);
		var meta = info.append("div").attr("class", "curso-meta");
		meta.append("span").attr("class", "tag").text(c.c + " cr.");
		if (c.m) meta.append("span").attr("class", "tag tag-minimo").text("Mínimo");
		if (aprobados.has(c.s)) meta.append("span").attr("class", "tag tag-ok").text("Aprobado");
		else meta.append("span").attr("class", "tag " + (cumple ? "tag-ok" : "tag-falta"))
			.text(cumple ? "Puedes tomarlo" : "Te faltan requisitos");
		var req = info.append("div").attr("class", "curso-req");
		req.append("span").text("Requisitos: ");
		req.node().appendChild(textoRequisito(c, aprobados));
		if (bloqueo) info.append("div").attr("class", "curso-nota").text(bloqueo);
		else if (c.nota) info.append("div").attr("class", "curso-nota").text(c.nota);
	});
	if (!mostrados) lista.append("p").attr("class", "vacio").text("No hay cursos que coincidan con el filtro.");
	lista.node().scrollTop = scroll;
}

function alternarCurso(sigla, agregar) {
	var lista = (estado.cursosMinor[estado.minor] || []).slice();
	var i = lista.indexOf(sigla);
	if (agregar && i === -1 && lista.length < SLOTS_MINOR.length) lista.push(sigla);
	if (!agregar && i !== -1) lista.splice(i, 1);
	estado.cursosMinor[estado.minor] = lista;
	dibujarMalla();
}

/* ---------- utilidades ---------- */

// Encaja el texto en un rectángulo dado. Si el texto no cabe, se achica la letra.
function wrap(text, width, height) {
	text.each(function() {
		var text = d3.select(this),
			words = text.text().split(/\s+/).reverse(),
			word,
			line = [],
			lineNumber = 0,
			lineHeight = 1.1, // ems
			y = text.attr("y"),
			dy = parseFloat(text.attr("dy")),
			fontsize = parseInt(text.attr("font-size"), 10),
			tspan = text.text(null).append("tspan").attr("x", text.attr("x")).attr("y", y).attr("dy", dy + "em"),
			textLines,
			textHeight;
		while (word = words.pop()) {
			line.push(word);
			tspan.text(line.join(" "));
			while (tspan.node().getComputedTextLength() > width) {
				if (line.length == 1) {
					if (fontsize <= 7) break;
					text.attr("font-size", String(--fontsize));
				} else {
					line.pop();
					tspan.text(line.join(" "));
					line = [word];
					tspan = text.append("tspan").attr("x", text.attr("x")).attr("y", y).attr("dy", ++lineNumber * lineHeight + dy + "em").text(word);
				}
			}
		}
		textLines = text.selectAll('tspan').size();
		if (textLines === 1) {
			text.selectAll('tspan').attr('y', (+y) + 5);
		} else {
			text.selectAll('tspan').attr('y', (+y) + 4 - (textLines - 1) * lineHeight * fontsize / 2);
		}
		textHeight = text.node().getBBox().height;
		while (textHeight > height - 5 && fontsize > 7) {
			text.attr("font-size", String(--fontsize));
			text.selectAll('tspan').attr('y', (+y) + 4 - (textLines - 1) * lineHeight * fontsize / 2);
			textHeight = text.node().getBBox().height;
		}
	});
}

function limpiarRamos() {
	if (!confirm("¿Seguro que quieres desmarcar todos los ramos aprobados?")) return;
	for (var i = APPROVED.length - 1; i >= 0; i--) APPROVED[i].approveRamo(true);
	Object.keys(all_ramos).forEach(function(k) {
		if (all_ramos[k].isCursando()) all_ramos[k].setCursando(false, true);
	});
	estado.aprobados.clear();
	estado.cursando.clear();
	actualizar();
}

function cerrarBienvenida() {
	d3.select("#bienvenida").remove();
	storageSet("bienvenidaVista", "1");
}
if (storageGet("bienvenidaVista")) d3.select("#bienvenida").remove();

iniciarControles();
dibujarMalla();
