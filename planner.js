/*
 * Planificador de semestres: asigna cada ramo pendiente a un semestre futuro
 * (2027-1, 2027-2, ...) respetando prerrequisitos y un máximo de créditos.
 *
 * estado.plan = { SIGLA: n } donde n = 1 es el próximo semestre, 2 el siguiente, etc.
 * El semestre actual (n = 0) son los ramos marcados como "cursando".
 */

var CREDITOS_OPCIONES = [30, 40, 45, 50, 55, 60, 65];

function periodoPorDefecto() {
	var hoy = new Date(), y = hoy.getFullYear(), m = hoy.getMonth() + 1;
	if (m < 3) return (y - 1) + "-2";
	if (m < 8) return y + "-1";
	return y + "-2";
}

// "2026-2" + 1 => "2027-1"
function etiquetaPeriodo(n) {
	var partes = (estado.periodoActual || periodoPorDefecto()).split("-");
	var idx = parseInt(partes[0], 10) * 2 + (parseInt(partes[1], 10) - 1) + n;
	return Math.floor(idx / 2) + "-" + (idx % 2 + 1);
}

function opcionesPeriodoActual() {
	var y = new Date().getFullYear(), lista = [];
	for (var a = y - 5; a <= y + 1; a++) { lista.push(a + "-1"); lista.push(a + "-2"); }
	return lista;
}

// ¿Cumple los prerrequisitos de r con las siglas del conjunto?
function cumplePrer(r, hechos) {
	if (r.reqFn) return r.reqFn(hechos);
	return r.prer.every(function(p) {
		var opciones = Array.isArray(p) ? p : [p];
		if (!opciones.some(function(s) { return all_ramos[s]; })) return true;
		return opciones.some(function(s) { return hechos.has(s); });
	});
}

// Siglas terminadas antes del semestre n (aprobados + cursando + planificados antes)
function hechosAntesDe(n) {
	var hechos = new Set(estado.aprobados);
	if (n >= 1) estado.cursando.forEach(function(s) { hechos.add(s); });
	Object.keys(estado.plan).forEach(function(s) {
		if (estado.plan[s] < n) hechos.add(s);
	});
	return hechos;
}

function periodoDe(sigla) {
	if (estado.aprobados.has(sigla)) return -1;
	if (estado.cursando.has(sigla)) return 0;
	if (all_ramos[sigla] && all_ramos[sigla].cerrado) return -1; // nada que planificar
	if (estado.plan[sigla] !== undefined) return estado.plan[sigla];
	return null; // sin planificar
}

// Largo de la cadena de ramos que dependen de este (los más largos van primero)
function largosDeCadena() {
	var dependientes = {};
	Object.keys(all_ramos).forEach(function(k) {
		var r = all_ramos[k];
		var reqs = [];
		r.prer.forEach(function(p) { (Array.isArray(p) ? p : [p]).forEach(function(s) { reqs.push(s); }); });
		if (r.reqTexto) (r.reqTexto.match(/[A-Z]{3}\d{3}[A-Z0-9]?/g) || []).forEach(function(s) { reqs.push(s); });
		reqs.forEach(function(s) {
			if (!all_ramos[s]) return;
			(dependientes[s] = dependientes[s] || []).push(k);
		});
	});
	var memo = {};
	function largo(s, visitando) {
		if (memo[s] !== undefined) return memo[s];
		if (visitando[s]) return 0;
		visitando[s] = true;
		var max = 0;
		(dependientes[s] || []).forEach(function(d) { max = Math.max(max, largo(d, visitando)); });
		visitando[s] = false;
		return (memo[s] = 1 + max);
	}
	var res = {};
	Object.keys(all_ramos).forEach(function(k) { res[k] = largo(k, {}); });
	return res;
}

function creditosEn(n) {
	var total = 0;
	Object.keys(all_ramos).forEach(function(k) {
		if (periodoDe(k) === n) total += all_ramos[k].creditos;
	});
	return total;
}

// Completa el plan: pone cada ramo pendiente en el primer semestre posible
function autoPlanificar(desdeCero) {
	if (desdeCero) {
		Object.keys(all_ramos).forEach(function(k) { delete estado.plan[k]; });
	}
	var max = estado.maxCreditos;
	var cadena = largosDeCadena();
	var pendientes = Object.keys(all_ramos).filter(function(k) { return periodoDe(k) === null; });
	var vacios = 0;
	for (var n = 1; n <= 24 && pendientes.length; n++) {
		var hechos = hechosAntesDe(n);
		var cr = creditosEn(n);
		var candidatos = pendientes.filter(function(k) { return cumplePrer(all_ramos[k], hechos); });
		candidatos.sort(function(a, b) {
			var ra = all_ramos[a], rb = all_ramos[b];
			return (ra.semestre - rb.semestre) || (cadena[b] - cadena[a]) || (rb.creditos - ra.creditos);
		});
		var agregados = 0;
		candidatos.forEach(function(k) {
			var c = all_ramos[k].creditos;
			if (c === 0 || cr + c <= max) {
				estado.plan[k] = n;
				cr += c;
				agregados++;
			}
		});
		pendientes = pendientes.filter(function(k) { return estado.plan[k] === undefined; });
		vacios = agregados ? 0 : vacios + 1;
		if (vacios >= 2 && cr === 0) break; // lo que queda no se puede cumplir
	}
}

/* ---------- cuándo egresas ---------- */

// Simula el plan sin tocar el de verdad. Devuelve el número de semestre del último ramo, o null si algo no calza.
function simularEgreso(maxCreditos, desdeCero) {
	var plan = estado.plan, max = estado.maxCreditos, ultimo = 0, completo = true;
	estado.plan = Object.assign({}, plan);
	estado.maxCreditos = maxCreditos;
	autoPlanificar(desdeCero);
	Object.keys(all_ramos).forEach(function(k) {
		var p = periodoDe(k);
		if (p === null) completo = false;
		else if (p > ultimo) ultimo = p;
	});
	estado.plan = plan;
	estado.maxCreditos = max;
	return completo ? ultimo : null;
}

// "2029-2" => "diciembre de 2029"
function mesDeEgreso(n, corto) {
	var p = etiquetaPeriodo(n).split("-"), mes = p[1] === "1" ? "julio" : "diciembre";
	return corto ? mes.slice(0, 3) + " " + p[0] : mes + " de " + p[0];
}

var CARGAS_EGRESO = [40, 50, 60];
function dibujarEgreso() {
	var listo = Object.keys(all_ramos).every(function(k) { return all_ramos[k].isApproved() || all_ramos[k].cerrado; });
	var n = listo ? null : simularEgreso(estado.maxCreditos, false);
	d3.select("#stat-egreso-caja").style("display", n === null ? "none" : null);
	if (n !== null) d3.select("#stat-egreso").text(mesDeEgreso(n, true));
	if (estado.vista !== "plan") return;
	var caja = d3.select("#egreso").style("display", n === null ? "none" : null);
	if (n === null) return;
	d3.select("#egreso-fecha").text(mesDeEgreso(n));
	d3.select("#egreso-detalle").text(n === 0 ? "Terminas con lo que estás cursando." : "Te " + (n === 1 ? "queda 1 semestre" : "quedan " + n + " semestres") + " después de " + etiquetaPeriodo(0) + ", con hasta " + estado.maxCreditos + " créditos en cada uno.");
	var fechas = CARGAS_EGRESO.map(function(c) { return { c: c, n: simularEgreso(c, true) }; }).filter(function(x) { return x.n !== null; });
	var antes = Math.min.apply(null, fechas.map(function(x) { return x.n; }));
	var cont = caja.select("#egreso-cargas").html(""), primero = true;
	fechas.forEach(function(x) {
		var b = cont.append("button").attr("type", "button").attr("class", "egreso-carga" + (x.c === estado.maxCreditos ? " activa" : "")).attr("data-foco", "egreso-" + x.c)
			.on("click", function() {
				conDeshacer(function() {
					estado.maxCreditos = x.c;
					autoPlanificar(true);
					actualizarControles();
					dibujarMalla();
					return "Rehicimos tu plan con hasta " + x.c + " créditos por semestre. Egresas en " + mesDeEgreso(x.n) + ".";
				});
			});
		b.append("span").text("Hasta " + x.c + " cr");
		b.append("strong").text(mesDeEgreso(x.n, true));
		if (x.n === antes && primero && fechas.some(function(y) { return y.n > antes; })) { b.append("em").text("Lo antes posible"); primero = false; }
	});
}

function borrarPlan() {
	conDeshacer(function() {
		Object.keys(all_ramos).forEach(function(k) { delete estado.plan[k]; });
		dibujarMalla();
		return "Borramos tu plan. Tus ramos aprobados y cursando siguen igual.";
	});
}

// Columnas para la vista "Mi plan"
function columnasPlan() {
	var ultimo = 0, sinPlan = [];
	Object.keys(all_ramos).forEach(function(k) {
		var p = periodoDe(k);
		if (p === null) sinPlan.push(all_ramos[k]);
		else if (p > ultimo) ultimo = p;
	});
	var cols = [];
	for (var n = 0; n <= ultimo + 1; n++) {
		var ramos = Object.keys(all_ramos).filter(function(k) { return periodoDe(k) === n; })
			.map(function(k) { return all_ramos[k]; })
			.sort(function(a, b) { return a.semestre - b.semestre || a.id - b.id; });
		var cr = ramos.reduce(function(s, r) { return s + r.creditos; }, 0);
		cols.push({
			n: n,
			titulo: n === 0 ? "Ahora " + etiquetaPeriodo(0) : etiquetaPeriodo(n),
			sub: cr + " cr" + (n > 0 && cr > estado.maxCreditos ? " · " + (cr - estado.maxCreditos) + " de más" : ""),
			tipo: n === 0 ? "actual" : (cr > estado.maxCreditos ? "exceso" : "normal"),
			ramos: ramos
		});
	}
	if (sinPlan.length) {
		sinPlan.sort(function(a, b) { return a.semestre - b.semestre || a.id - b.id; });
		cols.push({ n: null, titulo: "Sin planificar", sub: sinPlan.length + " ramos", tipo: "pendiente", ramos: sinPlan });
	}
	return cols;
}

// Marca en rojo los ramos planificados antes de cumplir sus requisitos
function validarPlan() {
	var problemas = 0;
	Object.keys(all_ramos).forEach(function(k) {
		var r = all_ramos[k], p = periodoDe(k);
		var enVistaPlan = estado.vista === "plan";
		var aviso = false;
		if (p !== null && p >= 0) aviso = !cumplePrer(r, hechosAntesDe(p));
		if (aviso) problemas++;
		r.setAviso(aviso && (enVistaPlan || p > 0));
		r.setPlanLabel(!enVistaPlan && p !== null && p > 0 ? etiquetaPeriodo(p) : "");
	});
	return problemas;
}

function resumenPlan() {
	var ultimo = -1, sinPlan = 0;
	Object.keys(all_ramos).forEach(function(k) {
		var p = periodoDe(k);
		if (p === null) sinPlan++;
		else if (p > ultimo) ultimo = p;
	});
	var problemas = validarPlan();
	var partes = [];
	if (!sinPlan && ultimo >= 0) {
		partes.push("Tu plan está completo");
	} else if (sinPlan) {
		partes.push(sinPlan + " ramo" + (sinPlan > 1 ? "s" : "") + " sin planificar");
	}
	if (problemas) partes.push(problemas + " con requisitos sin cumplir a tiempo");
	d3.select("#plan-resumen").text(partes.join(" · ") || "Todo aprobado");
	d3.select("#plan-resumen").classed("con-problemas", problemas > 0);
}

/* ---------- menú para elegir semestre ---------- */

var ramoDelPopover = null;

function cerrarPopover() {
	var pop = document.getElementById("popover");
	var nodo = pop.contains(document.activeElement) && ramoDelPopover && ramoDelPopover.nodo();
	pop.classList.remove("abierto");
	if (ramoDelPopover) ocultarLineas();
	ramoDelPopover = null;
	if (nodo) nodo.focus({ preventScroll: true });
}

// Aprueba un ramo junto con todo lo que pide
function aprobarConRequisitos(r) {
	// si el requisito da alternativas ("A o B"), basta con una
	var piden = r.reqFn ? r.reqFn.falta(siglasAprobadas()).map(function(s) { return all_ramos[s]; }).filter(Boolean) : requisitosDe(r);
	piden.forEach(function(q) { if (!q.isApproved()) aprobarConRequisitos(q); });
	if (!r.isApproved()) r.approveRamo(true);
}

// ancla: junto a qué se abre, si no es el bloque de la malla
function abrirPopover(r, ancla) {
	var pop = d3.select("#popover").html("");
	ramoDelPopover = r;
	var actual = periodoDe(r.sigla);
	var cabecera = pop.append("div").attr("class", "pop-cabecera");
	cabecera.append("div").attr("class", "pop-sigla").text(r.sigla + " · " + r.creditos + " cr");
	cabecera.append("div").attr("class", "pop-nombre").text(r.nombre);

	var ok = cumplePrer(r, hechosAntesDe(1));
	var faltan = r.isApproved() || r.isCursando() ? [] : r.faltantes();
	if (faltan.length) pop.append("p").attr("class", "pop-falta").text("Te falta " + faltan.join(", ") + ".");
	var hechos = siglasAprobadas(), dl = pop.append("dl").attr("class", "pop-datos");
	function dato(titulo, ramos, conMarca) {
		if (!ramos.length) return;
		dl.append("dt").text(titulo);
		var dd = dl.append("dd");
		ramos.forEach(function(q) {
			var tiene = hechos.has(q.sigla);
			dd.append("span").attr("class", conMarca && tiene ? "tiene" : null).text((conMarca ? (tiene ? "✓ " : "○ ") : "") + q.nombre + (conMarca && q.isCursando() ? " (cursando)" : ""));
		});
	}
	dato("Pide", requisitosDe(r), true);
	dato("Se puede tomar junto con", r.coreq.map(resolverPrer).filter(Boolean), true);
	dato("Abre", ramosQueAbre(r.sigla), false);
	dibujarAreas(pop, r);
	var esTest = esTestIngles(r.sigla);
	if (esTest) dibujarPreguntaTest(pop, r.sigla, "pop");
	if (!r.cerrado && !(esTest && actual === -1)) {
	pop.append("div").attr("class", "pop-titulo").text(esTest ? "¿Cuándo lo rindes?" : "¿Cuándo lo tomas?");
	var grid = pop.append("div").attr("class", "pop-grid");
	var ultimo = 1;
	Object.keys(all_ramos).forEach(function(k) { var p = periodoDe(k); if (p > ultimo) ultimo = p; });
	for (var n = 1; n <= Math.max(ultimo + 1, 6); n++) {
		(function(n) {
			var valido = cumplePrer(r, hechosAntesDe(n));
			grid.append("button").attr("type", "button")
				.attr("class", "pop-chip" + (actual === n ? " activo" : "") + (valido ? "" : " invalido"))
				.attr("title", valido ? "" : "Aún no cumplirías los requisitos")
				.text(etiquetaPeriodo(n))
				.on("click", function() { asignarPeriodo(r, n); });
		})(n);
	}
	var acciones = pop.append("div").attr("class", "pop-acciones");
	acciones.append("button").attr("type", "button")
		.attr("class", "vidrio-btn" + (actual === 0 ? " activo-azul" : ""))
		.text(esTest ? "Este semestre" : "Cursando ahora")
		.on("click", function() { asignarPeriodo(r, 0); });
	if (!esTest) acciones.append("button").attr("type", "button")
		.attr("class", "vidrio-btn" + (actual === -1 ? " activo" : ""))
		.text(faltan.length ? "Aprobado igual" : "Aprobado")
		.on("click", function() { asignarPeriodo(r, -1); });
	if (esEuc(r.sigla) && actual !== -1) {
		acciones.append("button").attr("type", "button").attr("class", "vidrio-btn")
			.text(estado.ingles.r.indexOf(r.sigla) !== -1 ? "Ya no está por repetir" : "Lo reprobé")
			.on("click", function() { alternarReprobado(r.sigla); });
	}
	if (!esTest && faltan.length && requisitosDe(r).length) {
		acciones.append("button").attr("type", "button").attr("class", "vidrio-btn")
			.text("Aprobado, con sus requisitos")
			.on("click", function() {
				conDeshacer(function() {
					var n = APPROVED.length;
					cerrarPopover();
					aprobarConRequisitos(r);
					actualizar();
					if (estado.vista === "plan") dibujarMalla();
					return "Marcamos " + (APPROVED.length - n) + " ramos como aprobados.";
				});
			});
	}
	if (actual !== null) {
		acciones.append("button").attr("type", "button")
			.attr("class", "vidrio-btn peligro")
			.text("Quitar")
			.on("click", function() { asignarPeriodo(r, null); });
	}
	if (OFERTA.cursos[r.sigla] && actual !== -1) {
		var ya = estaElegido(r.sigla);
		acciones.append("button").attr("type", "button")
			.attr("class", "vidrio-btn")
			.text(ya ? "Quitar del horario " + OFERTA.periodo : "Agregar al horario " + OFERTA.periodo)
			.on("click", function() {
				if (ya) quitarDelHorario(r.sigla); else agregarAlHorario(r.sigla);
				cerrarPopover();
			});
	}
	if (!ok && actual !== -1) {
		pop.append("div").attr("class", "pop-nota").text("Los semestres en gris son antes de que cumplas sus requisitos.");
	}
	}

	// Posicionar cerca del click, sin salirse de la pantalla
	var nodo = pop.node();
	pop.classed("abierto", true);
	var ancho = nodo.offsetWidth, alto = nodo.offsetHeight;
	var marco = (ancla || r.nodo()).getBoundingClientRect();
	var x = marco.left + marco.width / 2, y = marco.bottom - 6;
	var left = Math.min(Math.max(12, x - ancho / 2), window.innerWidth - ancho - 12);
	var top = y + 14;
	if (top + alto > window.innerHeight - 12) top = Math.max(12, marco.top - alto - 8);
	// posición absoluta en la página: el menú no se mueve ni se cierra al hacer scroll
	pop.style("left", (left + window.scrollX) + "px").style("top", (top + window.scrollY) + "px");
	pop.attr("aria-label", r.nombre);
	mostrarLineas(r.sigla);
	nodo.focus({ preventScroll: true });
}

function asignarPeriodo(r, n) {
	cerrarPopover();
	conDeshacer(function() {
		moverRamo(r, n);
		var texto = n === null ? "sin planificar" : n === -1 ? "aprobado" : n === 0 ? "cursando ahora" : "para " + etiquetaPeriodo(n);
		return r.nombre + ": " + texto + ".";
	});
}

function moverRamo(r, n) {
	delete estado.plan[r.sigla];
	if (r.isApproved() && n !== -1) r.approveRamo(true);
	if (r.isCursando() && n !== 0) r.setCursando(false, true);
	if (n === -1 && !r.isApproved()) r.approveRamo(true);
	if (n === 0 && !r.isCursando()) r.setCursando(true, true);
	if (n !== null && n > 0) estado.plan[r.sigla] = n;
	actualizar();
	if (estado.vista === "plan") dibujarMalla();
}

document.addEventListener("click", function(e) {
	var pop = document.getElementById("popover");
	if (!pop || !pop.classList.contains("abierto")) return;
	if (pop.contains(e.target) || (e.target.closest && e.target.closest(".ramo, .paso-ingles"))) return;
	cerrarPopover();
});
document.addEventListener("keydown", function(e) { if (e.key === "Escape") cerrarPopover(); });
