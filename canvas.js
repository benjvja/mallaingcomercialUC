// Los datos de las mallas (datasets, colorSets) están en data.js y los minors en minors.js

var MENCIONES = {
	ICOMA: 'Administración de Empresas',
	ICOME: 'Economía'
};
// Espacios de "Optativo de Profundización ó Curso de Minor" que se llenan con el minor elegido
var SLOTS_MINOR = ["OPM1", "OPM2", "OPM3", "OPM4", "OPM5"];
var _s = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

var malla = {};
var soloVer = false; // al abrir la malla de otra persona no se guarda nada (ver compartir.js)
var all_ramos = {};
var total_creditos = 0;
var total_ramos = 0;

/* ---------- estado guardado en el navegador ---------- */

function storageGet(key) {
	try { return localStorage.getItem(key); } catch (e) { return null; }
}
function storageSet(key, value) {
	if (soloVer) return;
	try { localStorage.setItem(key, value); } catch (e) { /* modo privado, etc. */ }
}
function leerJSON(key, porDefecto) {
	try { return JSON.parse(storageGet(key)) || porDefecto; } catch (e) { return porDefecto; }
}

function vistaValida(v) {
	return v === "plan" || v === "horario" || v === "notas" || v === "profes" ? v : "oficial";
}

var estado = {
	mencion: storageGet("malla_mencion") || "ICOMA",
	minor: storageGet("malla_minor") || "",
	// cursos elegidos por cada minor: { INN: ["EAA209D", ...], ... }
	cursosMinor: leerJSON("malla_cursos_minor", {}),
	// siglas aprobadas (compartidas entre menciones)
	aprobados: new Set((storageGet("malla_aprobados") || "").split(",").filter(Boolean)),
	// siglas que se están cursando este semestre
	cursando: new Set((storageGet("malla_cursando") || "").split(",").filter(Boolean)),
	// plan de semestres futuros: { SIGLA: 1 (próximo semestre), 2, ... }
	plan: leerJSON("malla_plan", {}),
	// área de cada espacio de Formación General: { FG1: "ART", ... }
	areasFG: leerJSON("malla_areas_fg", {}),
	// resultados de los tests de inglés (ver ingles.js)
	ingles: revisarIngles(leerJSON("malla_ingles", {})),
	// "oficial" (malla por semestre curricular), "plan" (mi plan por semestre calendario)
	// u "horario" (tomar ramos del semestre que viene)
	vista: vistaValida(storageGet("malla_vista")),
	periodoActual: storageGet("malla_periodo") || periodoPorDefecto(),
	maxCreditos: parseInt(storageGet("malla_max_cr"), 10) || 50
};

// Qué hace un click sobre un ramo: "aprobar", "cursando" o "planificar"
var modoClick = "aprobar";
var resaltarDisponibles = storageGet("malla_resaltar") === "1";
// Sectores que no se cuentan como "ramos" ni como "disponibles" en el resumen
var SIN_CONTAR_RAMOS = ["REQ", "ING"];
var SIN_CONTAR_DISPONIBLES = ["REQ", "ING", "FG", "OPM", "OPT"];

function clickRamo(r) {
	var ev = d3.event;
	cerrarPopover();
	// Un ramo con requisitos pendientes no se marca de una: primero se muestra qué falta
	if (estado.vista === "plan" || modoClick === "planificar" || esTestIngles(r.sigla) || r.isBloqueado()) {
		abrirPopover(r);
		if (ev) ev.stopPropagation();
		return;
	}
	conDeshacer(function() {
		var antes = abiertos();
		if (modoClick === "cursando") {
			if (r.isApproved()) r.approveRamo(true);
			r.setCursando(!r.isCursando());
		} else {
			r.approveRamo();
		}
		var despues = abiertos();
		var nuevos = despues.filter(function(k) { return antes.indexOf(k) === -1 && k !== r.sigla; });
		var cerrados = antes.filter(function(k) { return despues.indexOf(k) === -1 && all_ramos[k] && k !== r.sigla; });
		function nombres(l) {
			return l.slice(0, 2).map(function(k) { return nombreCorto(all_ramos[k].nombre); }).join(", ") +
				(l.length > 2 ? " y " + (l.length - 2) + " más" : "");
		}
		if (nuevos.length) return r.nombre + " aprobado. Ahora puedes tomar " + nombres(nuevos) + ".";
		if (cerrados.length) return "Sin " + r.nombre + " se " + (cerrados.length > 1 ? "bloquean " : "bloquea ") + nombres(cerrados) + ".";
		return "";
	});
}

// Siglas que no están bloqueadas
function abiertos() {
	return Object.keys(all_ramos).filter(function(k) { return !all_ramos[k].isBloqueado(); });
}

/* ---------- mensajes con deshacer ---------- */

function foto() {
	return JSON.stringify({
		aprobados: Array.from(estado.aprobados), cursando: Array.from(estado.cursando), plan: estado.plan,
		mencion: estado.mencion, minor: estado.minor, cursosMinor: estado.cursosMinor, areasFG: estado.areasFG, ingles: estado.ingles,
		periodo: estado.periodoActual, max: estado.maxCreditos, opciones: opciones, ocupado: ocupado, notas: notas
	});
}

function restaurar(texto) {
	var f = JSON.parse(texto);
	estado.aprobados = new Set(f.aprobados);
	estado.cursando = new Set(f.cursando);
	estado.plan = f.plan;
	estado.mencion = f.mencion;
	estado.minor = f.minor;
	estado.cursosMinor = f.cursosMinor;
	estado.areasFG = f.areasFG;
	estado.ingles = revisarIngles(f.ingles);
	estado.periodoActual = f.periodo;
	estado.maxCreditos = f.max;
	ocupado = f.ocupado;
	notas = f.notas;
	guardarOcupado();
	guardarNotas();
	opciones = f.opciones;
	horario = opciones.lista[opciones.activa];
	actualizarControles();
	dibujarMalla();
}

// Hace el cambio y, si devuelve un texto, lo muestra con la opción de deshacer
function conDeshacer(cambio) {
	var antes = foto(), texto = cambio();
	if (!texto) return;
	if (foto() === antes) mostrarMensaje(texto);
	else mostrarMensaje(texto, "Deshacer", function() { restaurar(antes); });
}

var relojMensaje = 0;
function mostrarMensaje(texto, boton, accion) {
	var caja = d3.select("#mensaje").html("");
	caja.append("span").text(texto);
	if (boton) {
		caja.append("button").attr("type", "button").text(boton).on("click", function() {
			cerrarMensaje();
			accion();
		});
	}
	caja.classed("abierto", true);
	clearTimeout(relojMensaje);
	relojMensaje = setTimeout(cerrarMensaje, 7000 + texto.length * 40);
}
function cerrarMensaje() { d3.select("#mensaje").classed("abierto", false); }

// Al redibujar una lista, devuelve el foco al mismo botón
function conservarFoco(dibujar) {
	var el = document.activeElement, clave = el && el.getAttribute("data-foco");
	dibujar();
	if (!clave || document.contains(el)) return;
	var nuevo = document.querySelector('[data-foco="' + clave + '"]');
	if (nuevo) nuevo.focus({ preventScroll: true });
}

function irA(el) {
	var suave = !matchMedia("(prefers-reduced-motion: reduce)").matches;
	el.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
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
	storageSet("malla_plan", JSON.stringify(estado.plan));
	storageSet("malla_vista", estado.vista);
	storageSet("malla_areas_fg", JSON.stringify(estado.areasFG));
	storageSet("malla_ingles", JSON.stringify(estado.ingles));
	storageSet("malla_periodo", estado.periodoActual);
	storageSet("malla_max_cr", String(estado.maxCreditos));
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

// Devuelve una función (aprobados) => bool, con .falta(aprobados) => [siglas] (el camino más corto para cumplir).
// Los correquisitos "(c)" no bloquean.
function compilarRequisito(texto) {
	var tokens = (texto || "").match(/[A-Z]{3}\d{3}[A-Z0-9]?(\(c\))?|\(|\)|\by\b|\bo\b/g) || [];
	var pos = 0;
	function nada() { return []; }
	// Una sigla que no está en la malla (de otro plan o carrera) es el último camino a mostrar
	function costo(siglas) {
		return siglas.reduce(function(t, s) { return t + (all_ramos[s] ? 1 : 100); }, 0);
	}
	function expr() {
		var ramas = [term()];
		while (tokens[pos] === "o") { pos++; ramas.push(term()); }
		return ramas.length === 1 ? ramas[0] : function(ap) {
			return ramas.map(function(f) { return f(ap); }).reduce(function(a, b) { return costo(b) < costo(a) ? b : a; });
		};
	}
	function term() {
		var partes = [factor()];
		while (tokens[pos] === "y") { pos++; partes.push(factor()); }
		return partes.length === 1 ? partes[0] : function(ap) {
			return partes.reduce(function(l, f) {
				return l.concat(f(ap).filter(function(s) { return l.indexOf(s) === -1; }));
			}, []);
		};
	}
	function factor() {
		var t = tokens[pos++];
		if (t === "(") {
			var f = expr();
			if (tokens[pos] === ")") pos++;
			return f;
		}
		if (!t || /\(c\)$/.test(t)) return nada;
		return function(ap) { return ap.has(t) ? [] : [t]; };
	}
	var falta = tokens.length ? expr() : nada;
	function cumple(ap) { return !falta(ap).length; }
	cumple.falta = falta;
	return cumple;
}

/* ---------- dibujo de la malla ---------- */

function datosConMinor() {
	var base = datasets[estado.mencion];
	var elegidos = cursosElegidos();
	var data = {};
	Object.keys(base).forEach(function(sem) {
		data[sem] = base[sem].map(function(r) {
			var i = SLOTS_MINOR.indexOf(r[1]);
			if (estado.areasFG[r[1]]) return [OFG.areas[estado.areasFG[r[1]]]].concat(r.slice(1));
			if (i === -1 || !elegidos[i]) return r;
			var c = cursoMinor(elegidos[i]);
			if (!c) return r;
			return [c.n, c.s, c.c, "MINOR", [], [], c.r];
		});
	});
	return conRutaDeIngles(data);
}

var firmaDibujada = ""; // ruta de inglés con que se dibujó la malla
function dibujarMalla() {
	var data = datosConMinor(),
		colorBySector = colorSets[estado.mencion],
		lienzo = d3.select(".canvas"),
		corrido = lienzo.node().scrollLeft,
		enfocado = lienzo.node().contains(document.activeElement) && document.activeElement.getAttribute("data-sigla");

	lienzo.selectAll("*").remove();
	d3.select(".color-description").selectAll("*").remove();
	APPROVED = [];
	malla = {};
	all_ramos = {};
	total_creditos = 0;
	total_ramos = 0;

	var semesterKeys = Object.keys(data).sort(function(a, b) {
		return parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10);
	});

	var id = 1, cerrados = rutaIngles().cerrados;
	firmaDibujada = firmaIngles();
	semesterKeys.forEach(function(key, iSem) {
		malla[key] = {};
		data[key].forEach(function(r) {
			var nuevo = new Ramo(r[0], r[1], r[2], r[3], r[4], id++, colorBySector, r[5]);
			nuevo.semestre = iSem + 1;
			nuevo.cerrado = cerrados[r[1]] || "";
			if (r[6] !== undefined) {
				nuevo.reqFn = compilarRequisito(r[6]);
				nuevo.reqTexto = r[6] || "Sin requisitos";
			}
			malla[key][r[1]] = nuevo;
			all_ramos[r[1]] = nuevo;
			if (r[3] !== "ING") total_creditos += r[2]; // el inglés va aparte de los créditos de la malla
			total_ramos++;
		});
	});

	// Marcar lo guardado
	estado.aprobados.forEach(function(sigla) {
		if (all_ramos[sigla] && !all_ramos[sigla].isApproved()) all_ramos[sigla].approveRamo(true);
	});
	estado.cursando.forEach(function(sigla) {
		if (all_ramos[sigla] && !all_ramos[sigla].isApproved()) all_ramos[sigla].setCursando(true, true);
	});

	function ramosDe(k) { return Object.keys(malla[k]).map(function(s) { return malla[k][s]; }); }
	modelo.armar(semesterKeys.map(ramosDe));

	// Al tomar ramos la malla no se ve: basta con tener los datos
	if (estado.vista === "oficial" || estado.vista === "plan") {
		dibujarColumnas(estado.vista === "plan" ? columnasPlan() : semesterKeys.map(function(k, i) {
			return { titulo: "Semestre " + _s[i], tipo: "normal", clave: k, ramos: ramosDe(k) };
		}));
		// Leyenda (solo los sectores que aparecen)
		var usados = new Set(Object.keys(all_ramos).map(function(k) { return all_ramos[k].sector; }));
		Object.keys(colorBySector).filter(function(k) { return usados.has(k); }).forEach(function(key) {
			var item = d3.select(".color-description").append("span").attr("class", "leyenda-item");
			item.append("span").attr("class", "leyenda-color").style("background", colorBySector[key][0]);
			item.append("span").text(colorBySector[key][1]);
		});
	}
	d3.select("#plan-vacio").style("display",
		estado.vista === "plan" && !Object.keys(estado.plan).some(function(k) { return all_ramos[k]; }) ? null : "none");

	onRamosChange = actualizar;
	actualizar();

	lienzo.node().scrollLeft = corrido;
	var nodo = enfocado && all_ramos[enfocado] && all_ramos[enfocado].nodo();
	if (nodo) enfocarEnMalla(nodo);
}

function dibujarColumnas(columnas) {
	var tablero = d3.select(".canvas").append("div").attr("class", "tablero").style("--columnas", columnas.length);
	tablero.append("svg").attr("class", "lineas").attr("aria-hidden", "true");
	columnas.forEach(function(col) {
		var columna = tablero.append("div").attr("class", "columna tipo-" + col.tipo)
			.attr("role", "group").attr("aria-label", col.titulo);
		var titulo = columna.append(col.clave ? "button" : "div").attr("class", "col-titulo");
		titulo.append("span").text(col.titulo);
		if (col.sub) titulo.append("small").text(col.sub);
		if (col.clave) {
			titulo.attr("type", "button").attr("tabindex", -1).attr("data-semestre", col.clave)
				.on("click", function() { marcarSemestre(col.clave); });
			titulo.attr("title", "Marcar todo el semestre").append("span").attr("class", "col-check").attr("aria-hidden", "true");
		}
		col.ramos.forEach(function(r) { r.draw(columna); });
		if (col.n !== undefined) recibirRamos(columna.node(), col.n);
	});
	var primero = tablero.node().querySelector("button");
	if (primero) primero.tabIndex = 0;

	tablero.on("keydown", function() { moverPorMalla(d3.event); });
	// Al pasar por un ramo se ven sus requisitos y lo que abre
	var conMouse = matchMedia("(hover: hover)").matches;
	tablero.selectAll(".ramo")
		.on("mouseenter", function() {
			if (!conMouse || ramoDelPopover) return;
			// una pausa corta: al cruzar la malla con el mouse no parpadea
			var sigla = this.dataset.sigla;
			clearTimeout(relojLineas);
			relojLineas = setTimeout(function() { mostrarLineas(sigla); }, 110);
		})
		.on("focus", function() { if (this.matches(":focus-visible")) mostrarLineas(this.dataset.sigla); })
		.on("mouseleave blur", function() { if (!ramoDelPopover) ocultarLineas(); });
}

// Arrastrar un ramo a otro semestre de "Mi plan"
function recibirRamos(nodo, n) {
	d3.select(nodo).selectAll(".ramo").attr("draggable", true).on("dragstart", function() {
		cerrarPopover();
		ocultarLineas();
		d3.event.dataTransfer.setData("text/plain", this.dataset.sigla);
		d3.event.dataTransfer.effectAllowed = "move";
	});
	nodo.addEventListener("dragover", function(e) { e.preventDefault(); nodo.classList.add("recibe"); });
	nodo.addEventListener("dragleave", function(e) { if (!nodo.contains(e.relatedTarget)) nodo.classList.remove("recibe"); });
	nodo.addEventListener("drop", function(e) {
		e.preventDefault();
		nodo.classList.remove("recibe");
		var r = all_ramos[e.dataTransfer.getData("text/plain")];
		if (r && periodoDe(r.sigla) !== n) asignarPeriodo(r, n);
	});
}

function enfocarEnMalla(nodo) {
	d3.selectAll(".tablero button").attr("tabindex", -1);
	nodo.tabIndex = 0;
	nodo.focus({ preventScroll: true });
	nodo.scrollIntoView({ block: "nearest", inline: "nearest" });
}

// Flechas para moverse entre ramos (Enter o Espacio los marca)
function moverPorMalla(e) {
	var pasos = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
	var actual = e.target.closest("button");
	if (!pasos || !actual) return;
	e.preventDefault();
	var cols = Array.from(document.querySelectorAll(".columna")).map(function(c) { return Array.from(c.querySelectorAll("button")); })
		.filter(function(c) { return c.length; });
	var i = cols.findIndex(function(c) { return c.indexOf(actual) !== -1; });
	var j = cols[i].indexOf(actual) + pasos[1];
	i = Math.max(0, Math.min(cols.length - 1, i + pasos[0]));
	enfocarEnMalla(cols[i][Math.max(0, Math.min(cols[i].length - 1, j))]);
}

// Ramos que piden a este como requisito
function ramosQueAbre(sigla) {
	return Object.keys(all_ramos).filter(function(k) {
		var r = all_ramos[k];
		if (r.reqFn) return r.reqTexto.indexOf(sigla) !== -1;
		return r.prer.some(function(p) { return resolverPrer(p) === all_ramos[sigla]; });
	}).map(function(k) { return all_ramos[k]; });
}

function requisitosDe(r) {
	var lista = r.reqFn
		? (r.reqTexto.match(/[A-Z]{3}\d{3}[A-Z0-9]?/g) || []).map(function(s) { return all_ramos[s]; })
		: r.prer.map(resolverPrer);
	return lista.filter(function(x, i) { return x && lista.indexOf(x) === i; });
}

// Las líneas van por los pasillos entre bloques, con esquinas redondeadas, para no tapar los nombres
var PASILLO_X = 7, PASILLO_Y = 5, CURVA = 7;
var relojLineas = 0;

// Une puntos con tramos rectos y redondea cada esquina
function trazoRedondeado(puntos) {
	var p = puntos.filter(function(q, i) { return !i || q[0] !== puntos[i - 1][0] || q[1] !== puntos[i - 1][1]; });
	function hacia(a, b, d) {
		var largo = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]); // los tramos son horizontales o verticales
		return [a[0] + (b[0] - a[0]) * d / largo, a[1] + (b[1] - a[1]) * d / largo];
	}
	function largo(a, b) { return Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]); }
	var d = "M" + p[0];
	for (var i = 1; i < p.length - 1; i++) {
		var r = Math.min(CURVA, largo(p[i - 1], p[i]) / 2, largo(p[i], p[i + 1]) / 2);
		d += " L" + hacia(p[i], p[i - 1], r) + " Q" + p[i] + " " + hacia(p[i], p[i + 1], r);
	}
	return d + " L" + p[p.length - 1];
}

function mostrarLineas(sigla) {
	var r = all_ramos[sigla], tablero = document.querySelector(".tablero");
	ocultarLineas();
	if (!r || !tablero || !r.nodo()) return;
	var svg = d3.select(tablero).select(".lineas");
	var halos = svg.append("g").attr("class", "halos"), trazos = svg.append("g");
	function caja(x) {
		var n = x.nodo();
		return { izq: n.offsetLeft, der: n.offsetLeft + n.offsetWidth, arriba: n.offsetTop, abajo: n.offsetTop + n.offsetHeight,
			medio: Math.round(n.offsetTop + n.offsetHeight / 2) };
	}
	function unir(a, b, clase, corrido) {
		if (a === b || !a.nodo() || !b.nodo()) return false;
		var p = caja(a), q = caja(b), sale = p.der + PASILLO_X, entra = q.izq - PASILLO_X;
		var puntos = [[p.der, p.medio], [sale, p.medio]];
		if (Math.abs(entra - sale) > PASILLO_X) {
			// columnas separadas: cruza por el pasillo horizontal junto al ramo de llegada
			var y = (p.medio > q.medio ? q.abajo + PASILLO_Y + 4 : q.arriba - PASILLO_Y) + corrido;
			puntos.push([sale, y], [entra, y]);
			puntos.push([entra, q.medio]);
		} else {
			puntos.push([sale, q.medio]);
		}
		puntos.push([q.izq, q.medio]);
		var d = trazoRedondeado(puntos);
		halos.append("path").attr("d", d);
		trazos.append("path").attr("class", "trazo " + clase).attr("pathLength", 1).attr("d", d);
		trazos.append("circle").attr("class", "punta " + clase).attr("cx", p.der).attr("cy", p.medio).attr("r", 3.5);
		trazos.append("circle").attr("class", "punta llegada " + clase).attr("cx", q.izq).attr("cy", q.medio).attr("r", 3.5);
		return true;
	}
	var hay = false;
	requisitosDe(r).forEach(function(q) {
		if (unir(q, r, "linea-req", -1)) { hay = true; q.nodo().classList.add("es-req"); }
	});
	ramosQueAbre(sigla).forEach(function(q) {
		if (unir(r, q, "linea-abre", 1)) { hay = true; q.nodo().classList.add("es-abre"); }
	});
	if (!hay) return;
	r.nodo().classList.add("es-foco");
	tablero.classList.add("con-lineas");
}
function ocultarLineas() {
	clearTimeout(relojLineas);
	d3.selectAll(".lineas > *").remove();
	d3.selectAll(".tablero").classed("con-lineas", false);
	d3.selectAll(".ramo").classed("es-req", false).classed("es-abre", false).classed("es-foco", false);
}

// Lleva a un ramo de la malla y lo destaca (desde el modelo 3D)
function irARamo(sigla) {
	if (["horario", "notas", "profes"].indexOf(estado.vista) >= 0) elegirVista("oficial");
	var nodo = all_ramos[sigla] && all_ramos[sigla].nodo();
	if (!nodo) return;
	var suave = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
	nodo.scrollIntoView({ behavior: suave, block: "center", inline: "center" });
	nodo.classList.add("destello");
	setTimeout(function() { nodo.classList.remove("destello"); }, 1800);
}

// En pantallas chicas parte mostrando el primer semestre que no has terminado
function irAlSemestreEnCurso() {
	var lienzo = document.querySelector(".canvas"), col = null;
	if (estado.vista === "oficial") {
		Object.keys(malla).some(function(k, i) {
			var falta = Object.keys(malla[k]).some(function(s) { return malla[k][s].creditos && !esEuc(s) && !malla[k][s].isApproved(); });
			if (falta) col = document.querySelectorAll(".columna")[i];
			return falta;
		});
	}
	lienzo.scrollLeft = col ? col.offsetLeft - 12 : 0;
}

// Tocar el título de un semestre marca todos sus ramos
function marcarSemestre(clave) {
	// el inglés tiene su propia ruta: no se marca junto con el semestre
	var ramos = Object.keys(malla[clave]).map(function(k) { return malla[clave][k]; }).filter(function(r) { return r.sector !== "ING"; });
	var nombre = "Semestre " + _s[parseInt(clave.slice(1), 10) - 1];
	conDeshacer(function() {
		var todos;
		if (modoClick === "cursando") {
			ramos = ramos.filter(function(r) { return !r.isApproved() && r.creditos; });
			if (!ramos.length) return nombre + " ya está aprobado.";
			todos = ramos.every(function(r) { return r.isCursando(); });
			ramos.forEach(function(r) { r.setCursando(!todos, true); });
		} else {
			todos = ramos.every(function(r) { return r.isApproved(); });
			ramos.forEach(function(r) { if (r.isApproved() === todos) r.approveRamo(true); });
		}
		actualizar();
		return nombre + (todos ? " desmarcado." : modoClick === "cursando" ? " marcado como cursando." : " aprobado.");
	});
}

// Revisa prerrequisitos, actualiza los créditos y guarda el progreso
function actualizar() {
	Object.keys(all_ramos).forEach(function(k) {
		var r = all_ramos[k];
		if (r.isApproved()) estado.aprobados.add(k); else estado.aprobados.delete(k);
		if (r.isCursando()) estado.cursando.add(k); else estado.cursando.delete(k);
		if (r.isApproved() || r.isCursando()) {
			delete estado.plan[k];
			estado.ingles.r = estado.ingles.r.filter(function(s) { return s !== k; });
		}
	});
	// aprobar o desmarcar inglés puede cambiar qué cursos quedan en la ruta
	if (firmaIngles() !== firmaDibujada) { dibujarMalla(); return; }
	Object.keys(all_ramos).forEach(function(k) {
		if (all_ramos[k].cerrado) delete estado.plan[k];
		all_ramos[k].verifyPrer();
	});
	resumenPlan();
	Object.keys(all_ramos).forEach(function(k) { all_ramos[k].pintar(); });
	d3.selectAll(".col-titulo[data-semestre]").classed("completo", function() {
		var sem = malla[this.dataset.semestre];
		return Object.keys(sem).every(function(k) { return sem[k].sector === "ING" || sem[k].isApproved(); });
	});
	modelo.actualizar();
	actualizarResumen();
	guardarEstado();
	dibujarEgreso();
	dibujarNotas();
	dibujarPanelMinor();
	dibujarIngles();
	dibujarHorario();
}

// Tarjetas de avance de arriba
function actualizarResumen() {
	var ramos = Object.keys(all_ramos).map(function(k) { return all_ramos[k]; });
	var creditos = 0, aprob = 0, totalContables = 0, cursando = 0, crCursando = 0, disponibles = 0;
	ramos.forEach(function(r) {
		var contable = SIN_CONTAR_RAMOS.indexOf(r.sector) === -1;
		if (contable) totalContables++;
		if (r.isApproved()) {
			if (r.sector !== "ING") creditos += r.creditos;
			if (contable) aprob++;
		}
		if (r.isCursando()) { cursando++; crCursando += r.creditos; }
		if (r.isDisponible() && SIN_CONTAR_DISPONIBLES.indexOf(r.sector) === -1) disponibles++;
	});
	var pct = total_creditos ? Math.floor(creditos * 100 / total_creditos) : 0;
	d3.select("#stat-creditos").text(creditos);
	d3.select("#stat-creditos-total").text(total_creditos);
	d3.select("#stat-barra").style("width", pct + "%");
	d3.select("#stat-pct").text(pct + "%");
	d3.select("#stat-ramos").text(aprob);
	d3.select("#stat-ramos-total").text(totalContables);
	d3.select("#stat-cursando").text(cursando);
	d3.select("#stat-cursando-cr").text(crCursando + " cr");
	d3.select("#stat-disponibles").text(disponibles);
	d3.select("#partida").style("display", aprob || cursando || storageGet("bienvenidaVista") ? "none" : null);
}

function elegirModo(m) {
	modoClick = m;
	d3.selectAll(".modo-btn")
		.classed("activo", function() { return this.dataset.modo === m; })
		.attr("aria-pressed", function() { return this.dataset.modo === m; });
	d3.select("body").classed("modo-cursando", m === "cursando");
	d3.select("body").classed("modo-planificar", m === "planificar");
	Object.keys(all_ramos).forEach(function(k) { all_ramos[k].pintar(); });
}

function alternarResaltar() {
	resaltarDisponibles = !resaltarDisponibles;
	storageSet("malla_resaltar", resaltarDisponibles ? "1" : "0");
	d3.select("body").classed("resaltar", resaltarDisponibles);
	d3.select("#btn-resaltar").classed("activo", resaltarDisponibles)
		.attr("aria-pressed", resaltarDisponibles);
}

// Marca como aprobados todos los ramos hasta el semestre elegido
function avanceRapido(hasta) {
	var n = parseInt(hasta, 10);
	document.getElementById("avance-rapido").value = "";
	if (!n) return;
	conDeshacer(function() {
		Object.keys(malla).forEach(function(sem) {
			if (parseInt(sem.slice(1), 10) > n) return;
			Object.keys(malla[sem]).forEach(function(k) {
				if (!malla[sem][k].isApproved() && malla[sem][k].sector !== "ING") malla[sem][k].approveRamo(true);
			});
		});
		actualizar();
		irAlSemestreEnCurso();
		return "Listo, aprobado hasta el semestre " + _s[n - 1] + ". Si debes algún ramo, tócalo para desmarcarlo. El inglés se marca aparte, debajo de la malla.";
	});
}

function limpiarCursando() {
	conDeshacer(function() {
		Object.keys(all_ramos).forEach(function(k) {
			if (all_ramos[k].isCursando()) all_ramos[k].setCursando(false, true);
		});
		estado.cursando.clear();
		actualizar();
		return "Ya no tienes ramos marcados como cursando.";
	});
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
	if (estado.minor && !cursosElegidos().length) {
		mostrarMensaje("Ahora elige tus " + SLOTS_MINOR.length + " cursos de este listado.", "Ver cursos", irACursosMinor);
	}
}

// El listado está debajo de la malla
function irACursosMinor() {
	if (["horario", "notas", "profes"].indexOf(estado.vista) >= 0) elegirVista("oficial");
	irA(document.getElementById("panel-minor"));
}

function actualizarControles() {
	d3.selectAll(".mencion-btn")
		.classed("activo", function() { return this.dataset.m === estado.mencion; })
		.attr("aria-pressed", function() { return this.dataset.m === estado.mencion; });
	d3.select("#ajustes-resumen").text(MENCIONES[estado.mencion].replace(" de Empresas", "") + " · " +
		(estado.minor ? MINORS[estado.minor].nombre : "sin minor"));
	document.title = "Malla Interactiva Ing. Comercial UC · " + MENCIONES[estado.mencion];
	document.getElementById("minor-select").value = estado.minor;
	d3.selectAll(".vista-btn")
		.classed("activo", function() { return this.dataset.vista === estado.vista; })
		.attr("aria-pressed", function() { return this.dataset.vista === estado.vista; });
	d3.select("body").classed("en-plan", estado.vista === "plan");
	d3.select("body").classed("en-malla", estado.vista === "oficial");
	d3.select("body").classed("en-horario", estado.vista === "horario");
	d3.select("body").classed("en-notas", estado.vista === "notas");
	d3.select("body").classed("en-profes", estado.vista === "profes");
	document.getElementById("periodo-actual").value = estado.periodoActual;
	document.getElementById("max-creditos").value = estado.maxCreditos;
}

function iniciarControles() {
	var select = d3.select("#minor-select");
	select.append("option").attr("value", "").text("Sin elegir todavía");
	Object.keys(MINORS).forEach(function(k) {
		select.append("option").attr("value", k).text(MINORS[k].nombre);
	});
	select.on("change", function() { elegirMinor(this.value); });
	d3.select("#btn-cursos-minor").on("click", irACursosMinor);
	d3.select("#btn-ajustes").on("click", function() {
		var abierto = !d3.select("#ajustes").classed("abierto");
		d3.select("#ajustes").classed("abierto", abierto);
		d3.select(this).attr("aria-expanded", abierto);
	});
	var chips = d3.select("#partida-chips");
	_s.slice(0, 9).forEach(function(s, i) {
		chips.append("button").attr("type", "button").attr("class", "tecla").attr("aria-label", "Hasta el semestre " + s)
			.text(s).on("click", function() { avanceRapido(i + 1); });
	});
	d3.select("#btn-recien").on("click", function() {
		storageSet("bienvenidaVista", "1");
		d3.select("#partida").style("display", "none");
		mostrarMensaje("Toca Cursando, abajo, y marca los ramos que estás tomando.");
	});
	d3.select("body").classed("resaltar", resaltarDisponibles);
	// los menús se cierran al elegir algo o tocar afuera
	document.addEventListener("click", function(e) {
		document.querySelectorAll("details.menu[open]").forEach(function(d) {
			if (!d.contains(e.target) || e.target.closest(".menu-caja button")) d.open = false;
		});
	});
	d3.selectAll(".mencion-btn").on("click", function() { elegirMencion(this.dataset.m); });
	d3.select("#buscar-curso").on("input", dibujarPanelMinor);
	d3.select("#solo-disponibles").on("change", dibujarPanelMinor);
	d3.select("#solo-dictan").on("change", dibujarPanelMinor);
	d3.selectAll(".modo-btn").on("click", function() { elegirModo(this.dataset.modo); });
	d3.select("#btn-resaltar").on("click", alternarResaltar)
		.classed("activo", resaltarDisponibles).attr("aria-pressed", resaltarDisponibles);
	var avance = d3.select("#avance-rapido");
	avance.append("option").attr("value", "").text("Aprobé todo hasta…");
	for (var i = 1; i <= 10; i++) {
		avance.append("option").attr("value", i).text("Aprobé hasta el semestre " + _s[i - 1]);
	}
	avance.on("change", function() { avanceRapido(this.value); });

	// planificador
	d3.selectAll(".vista-btn").on("click", function() { elegirVista(this.dataset.vista); });
	var per = d3.select("#periodo-actual");
	opcionesPeriodoActual().forEach(function(p) { per.append("option").attr("value", p).text(p); });
	if (opcionesPeriodoActual().indexOf(estado.periodoActual) === -1) estado.periodoActual = periodoPorDefecto();
	per.property("value", estado.periodoActual)
		.on("change", function() { estado.periodoActual = this.value; dibujarMalla(); });
	var maxCr = d3.select("#max-creditos");
	CREDITOS_OPCIONES.forEach(function(c) { maxCr.append("option").attr("value", c).text("Máx. " + c + " cr por semestre"); });
	maxCr.property("value", estado.maxCreditos)
		.on("change", function() { estado.maxCreditos = parseInt(this.value, 10); dibujarMalla(); });
	d3.select("#btn-autoplan").on("click", function() {
		conDeshacer(function() {
			var antes = JSON.stringify(estado.plan);
			var habia = Object.keys(estado.plan).some(function(k) { return all_ramos[k]; });
			// Respeta lo que ya estaba puesto; si no queda nada por completar, reordena todo
			autoPlanificar(false);
			var completo = JSON.stringify(estado.plan) === antes;
			if (completo) autoPlanificar(true);
			dibujarMalla();
			return completo ? "Reordenamos tu plan desde cero." : (habia ? "Completamos tu plan sin mover lo que ya tenías. " : "Plan listo. ") +
				"Toca o arrastra un ramo para cambiarlo de semestre.";
		});
	});
	d3.select("#btn-borrar-plan").on("click", borrarPlan);

	elegirModo("aprobar");
	actualizarControles();
}

function elegirVista(v) {
	estado.vista = vistaValida(v);
	cerrarPopover();
	actualizarControles();
	dibujarMalla();
	irAlSemestreEnCurso();
	// si ya se había bajado, la vista nueva parte desde arriba
	var mando = document.querySelector(".mando-ancla");
	if (mando.getBoundingClientRect().top < 0) mando.scrollIntoView();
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

function dibujarPanelMinor() { conservarFoco(dibujarCursosMinor); }

function dibujarCursosMinor() {
	var panel = d3.select("#panel-minor");
	var m = MINORS[estado.minor];
	panel.style("display", m ? null : "none");
	var elegidos = cursosElegidos();
	d3.select("#btn-cursos-minor").style("display", m && estado.vista !== "horario" && estado.vista !== "notas" ? null : "none")
		.text(elegidos.length ? "Ver mis cursos (" + elegidos.length + " de " + SLOTS_MINOR.length + ")" : "Elegir mis " + SLOTS_MINOR.length + " cursos");
	if (!m) return;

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

	// Los elegidos van en espacios fijos: así la lista no se mueve al marcar
	var espacios = d3.select("#minor-elegidos").html("");
	SLOTS_MINOR.forEach(function(_, i) {
		var c = elegidos[i] && cursoMinor(elegidos[i]);
		var e = espacios.append("div").attr("class", "espacio" + (c ? " lleno" : ""));
		e.append("span").text(c ? c.n : "Curso " + (i + 1));
		if (c) e.append("button").attr("type", "button").attr("class", "btn-quitar").attr("aria-label", "Quitar " + c.n).text("×")
			.on("click", function() { alternarCurso(c.s, false); });
	});

	// Lista de cursos
	var filtro = (document.getElementById("buscar-curso").value || "").trim().toLowerCase();
	var soloDisponibles = document.getElementById("solo-disponibles").checked;
	var soloDictan = document.getElementById("solo-dictan").checked;
	var lista = d3.select("#minor-cursos");
	var scroll = lista.node().scrollTop;
	lista.html("");
	var mostrados = 0;

	var cursos = m.cursos.slice().sort(function(a, b) {
		return (b.m || 0) - (a.m || 0);
	});
	cursos.forEach(function(c) {
		var elegido = elegidos.indexOf(c.s) !== -1;
		var cumple = compilarRequisito(c.r)(aprobados);
		var bloqueo = motivoBloqueo(c, elegidos);
		if (filtro && (c.s + " " + c.n).toLowerCase().indexOf(filtro) === -1) return;
		if (soloDisponibles && !elegido && (!cumple || bloqueo)) return;
		var oferta = OFERTA.cursos[c.s];
		if (soloDictan && !elegido && !oferta) return;
		mostrados++;

		var fila = lista.append("label").attr("class", "curso" + (elegido ? " elegido" : "") + (bloqueo ? " bloqueado" : ""));
		fila.append("input").attr("type", "checkbox").attr("data-foco", "minor-" + c.s)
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
		meta.append("span").attr("class", "tag " + (oferta ? "tag-dicta" : ""))
			.text(oferta ? "Se dicta " + OFERTA.periodo
				// el Material Docente no trae los cursos de otras facultades (por ejemplo, Gobierno)
				: /^EA/.test(c.s) ? "No se dicta " + OFERTA.periodo : "Revisa si se dicta en Buscacursos");
		var req = info.append("div").attr("class", "curso-req");
		req.append("span").text("Requisitos: ");
		req.node().appendChild(textoRequisito(c, aprobados));
		if (oferta) dibujarOfertaDeMinor(info, c.s, oferta);
		if (bloqueo) info.append("div").attr("class", "curso-nota").text(bloqueo);
		else if (c.nota) info.append("div").attr("class", "curso-nota").text(c.nota);
	});
	if (!mostrados) lista.append("p").attr("class", "vacio").text("No hay cursos que coincidan con el filtro.");
	lista.node().scrollTop = scroll;
}

// Secciones, fechas y botón para llevar un curso del minor al horario del semestre
function dibujarOfertaDeMinor(info, sigla, oferta) {
	oferta.s.forEach(function(sec) {
		var evs = evaluacionesDe(sec).map(function(ev) { return ev.tipo + " " + fechaTexto(ev.fecha); });
		var div = info.append("div").attr("class", "curso-req curso-seccion");
		div.append("strong").text("Sec. " + sec.n + " · " + (bloquesTexto(sec.h) || "horario por fijar"));
		div.append("span").text((sec.a.length ? " · ay. " + bloquesTexto(sec.a) : "") + (sec.p ? " · " + sec.p : "") +
			(sec.i ? " · en inglés" : "") + (evs.length ? ". " + evs.join(", ") : ". Fechas por fijar"));
		agregarNotas(div, [sec], true);
	});
	var ya = estaElegido(sigla);
	info.append("button").attr("type", "button").attr("class", "vidrio-btn btn-chico").attr("data-foco", "horario-" + sigla)
		.text(ya ? "Quitar de mi horario" : "Agregar a mi horario")
		.on("click", function() {
			d3.event.preventDefault(); // la fila es un label: no marcar la casilla
			if (ya) quitarDelHorario(sigla); else agregarAlHorario(sigla);
			dibujarPanelMinor();
		});
}

function alternarCurso(sigla, agregar) {
	conDeshacer(function() {
		var lista = (estado.cursosMinor[estado.minor] || []).slice();
		var i = lista.indexOf(sigla), texto = "", curso = cursoMinor(sigla);
		// El espacio "Optativo o Minor" puede estar marcado: la marca pasa al curso que lo ocupa, y de vuelta
		function pasarMarca(de, a) {
			var marca = "";
			[["cursando", "cursando"], ["aprobados", "aprobado"]].forEach(function(x) {
				if (estado[x[0]].delete(de)) { estado[x[0]].add(a); marca = x[1]; }
			});
			return marca;
		}
		if (agregar && i === -1 && lista.length < SLOTS_MINOR.length) {
			var marca = pasarMarca(SLOTS_MINOR[lista.length], sigla);
			lista.push(sigla);
			if (marca) texto = curso.n + " quedó como " + marca + ", porque ese espacio ya lo tenías marcado.";
		}
		if (!agregar && i !== -1) {
			lista.splice(i, 1);
			pasarMarca(sigla, SLOTS_MINOR[lista.length]);
		}
		estado.cursosMinor[estado.minor] = lista;
		dibujarMalla();
		return texto;
	});
}

function limpiarRamos() {
	conDeshacer(function() {
		estado.aprobados.clear();
		estado.cursando.clear();
		estado.plan = {};
		estado.ingles = revisarIngles({});
		storageSet("bienvenidaVista", "");
		dibujarMalla();
		return "Partiste de cero.";
	});
}

modelo.iniciar();
iniciarHorario();
iniciarNotas();
iniciarControles();
iniciarIngles();
dibujarMalla();
irAlSemestreEnCurso();
iniciarCompartir();
