/*
 * Ruta de inglés B2: diagnóstico VRA2010, cursos EUC si se reprueba, TOEIC VRA3010 y curso de salida EUC7000.
 * Fuentes: "Requisito de idioma de inglés B2" de English UC (enero 2026) y
 * "Niveles de inglés requeridos por carrera" de Formación General (2025).
 * Los puntajes se revisan todos los años: la página pregunta qué cursos indicó el resultado, no los calcula.
 *
 * estado.ingles = {
 *   d:  primer EUC que indicó el VRA2010 reprobado,
 *   d2: primer EUC que indicó el segundo VRA2010 (se puede repetir después de EUC4000),
 *   t:  primer EUC que indicó el TOEIC reprobado,
 *   r:  EUC reprobados que hay que repetir
 * }
 * Lo aprobado, cursando y planificado se guarda igual que en cualquier otro ramo.
 */
var DIAGNOSTICO = "VRA2010", TOEIC = "VRA3010", SALIDA = "EUC7000";
var CURSOS_EUC = ["EUC1000", "EUC2000", "EUC3000", "EUC4000", "EUC5000", "EUC6000"];
var CREDITOS_EUC = 5;
// Puntajes de la guía 2025, solo como referencia
var PUNTAJES_VRA2010 = [["15 o menos", "EUC1000"], ["16 a 19", "EUC2000"], ["20 a 25", "EUC3000"], ["26 a 29", "EUC4000"], ["30 a 35", "EUC5000"], ["36 a 39", "EUC6000"], ["40 o más", ""]];
var PUNTAJES_TOEIC = [["550 a 628", "EUC5000"], ["629 a 706", "EUC6000"], ["707 a 784", "EUC7000"], ["785 o más", ""]];

function esTestIngles(sigla) { return sigla === DIAGNOSTICO || sigla === TOEIC; }
function esEuc(sigla) { return /^EUC\d{4}$/.test(sigla); }

// Deja solo lo que se reconoce de lo guardado
function revisarIngles(d) {
	var r = { r: [] };
	d = d && typeof d === "object" ? d : {};
	if (CURSOS_EUC.indexOf(d.d) !== -1) r.d = d.d;
	if (r.d && (d.d2 === "EUC5000" || d.d2 === "EUC6000")) r.d2 = d.d2;
	if (["EUC5000", "EUC6000", SALIDA].indexOf(d.t) !== -1) r.t = d.t;
	if (Array.isArray(d.r)) r.r = d.r.filter(function(s, i) { return (CURSOS_EUC.indexOf(s) !== -1 || s === SALIDA) && d.r.indexOf(s) === i; });
	return r;
}

function desdeEuc(sigla) { return sigla === SALIDA ? [] : CURSOS_EUC.slice(CURSOS_EUC.indexOf(sigla)); }

// Qué hay que hacer según los resultados. ruta = [[sigla, requisitos], ...] en orden, sin el VRA2010.
function rutaIngles() {
	var i = estado.ingles, ap = estado.aprobados, conDiagnostico = ap.has(DIAGNOSTICO);
	var cumplido = ap.has(TOEIC) || (!!i.t && ap.has(SALIDA));
	function empezado(s) { return ap.has(s) || estado.cursando.has(s); }
	var antes = [], despues = [], previo = null;
	if (i.d) {
		antes = desdeEuc(i.d);
		if (i.d2) antes = antes.filter(function(s) { return s < "EUC5000" || s >= i.d2; });
	}
	// con el diagnóstico o el requisito aprobado ya no se piden más cursos, pero los avances se conservan
	if (conDiagnostico || cumplido) antes = [];
	if (i.d || i.t) antes = CURSOS_EUC.filter(function(s) { return antes.indexOf(s) !== -1 || (i.d && empezado(s) && !(i.t && s >= i.t)); });
	if (i.t) {
		despues = cumplido ? [] : desdeEuc(i.t).filter(function(s) { return antes.indexOf(s) === -1; });
		// un curso ya hecho queda en su lugar aunque el requisito esté cumplido
		despues = CURSOS_EUC.filter(function(s) { return antes.indexOf(s) === -1 && (despues.indexOf(s) !== -1 || empezado(s)); });
		if (!cumplido || empezado(SALIDA)) despues.push(SALIDA);
	}
	var ruta = antes.map(function(s) {
		var paso = [s, previo ? [previo] : []];
		previo = s;
		return paso;
	});
	ruta.push([TOEIC, conDiagnostico || !i.d ? [DIAGNOSTICO] : ["EUC6000"]]);
	previo = null;
	despues.forEach(function(s) {
		ruta.push([s, previo ? [previo] : []]);
		previo = s;
	});
	// Tests que ya no están pendientes aunque no estén aprobados
	var cerrados = {};
	if (!conDiagnostico && (i.d || i.t || cumplido)) cerrados[DIAGNOSTICO] = i.d ? "Reprobado" : "No hace falta";
	if (!ap.has(TOEIC) && i.t) cerrados[TOEIC] = "Reprobado";
	return { ruta: ruta, cerrados: cerrados, cumplido: cumplido };
}

function nombreEuc(s) { return (s === SALIDA ? "Curso de salida " : "Curso de inglés ") + s; }

// Pone la ruta en la malla, un paso por semestre desde el II
function conRutaDeIngles(data) {
	var r = rutaIngles(), toeic = null;
	Object.keys(data).forEach(function(sem) {
		data[sem] = data[sem].filter(function(x) {
			if (x[1] === TOEIC) toeic = x;
			return x[1] !== TOEIC;
		});
	});
	r.ruta.forEach(function(paso, i) {
		data["s" + (i + 2)].push(paso[0] === TOEIC ? toeic.slice(0, 4).concat([paso[1]]) : [nombreEuc(paso[0]), paso[0], CREDITOS_EUC, "ING", paso[1]]);
	});
	return data;
}
function firmaIngles() { return JSON.stringify(rutaIngles()); }

/* ---------- registrar resultados ---------- */

// El segundo VRA2010 se ofrece entre EUC4000 y EUC5000
function puedeRepetirDiagnostico() {
	var i = estado.ingles, ap = estado.aprobados;
	return !!i.d && !i.d2 && !i.t && !ap.has(DIAGNOSTICO) && !rutaIngles().cumplido && ap.has("EUC4000") && !ap.has("EUC5000") && !ap.has("EUC6000");
}

function cambiarIngles(cambio, texto) {
	cerrarPopover();
	preguntando = "";
	conDeshacer(function() {
		cambio(estado.ingles);
		estado.ingles = revisarIngles(estado.ingles);
		dibujarMalla();
		return texto;
	});
}
function marcarTest(sigla, aprobado) {
	var r = all_ramos[sigla];
	delete estado.plan[sigla];
	r.setCursando(false, true);
	if (r.isApproved() !== aprobado) r.approveRamo(true);
	if (aprobado) estado.aprobados.add(sigla); else estado.aprobados.delete(sigla);
	estado.cursando.delete(sigla);
}
function aprobarTest(sigla) {
	cambiarIngles(function(i) {
		marcarTest(sigla, true);
		if (sigla === TOEIC) delete i.t;
	}, sigla === TOEIC ? "TOEIC aprobado. Cumples el inglés de la carrera." : "Diagnóstico aprobado. Ahora puedes rendir el TOEIC.");
}
function reprobarTest(sigla, desde) {
	var segundo = sigla === DIAGNOSTICO && puedeRepetirDiagnostico();
	cambiarIngles(function(i) {
		marcarTest(sigla, false);
		i[sigla === TOEIC ? "t" : segundo ? "d2" : "d"] = desde;
	}, "Agregamos a tu malla " + textoCursos(cursosDesde(sigla, desde)) + ".");
}
function borrarResultado(sigla) {
	var aprobado = estado.aprobados.has(sigla);
	cambiarIngles(function(i) {
		marcarTest(sigla, false);
		if (aprobado) return; // los cursos de un resultado anterior siguen
		if (sigla === TOEIC) delete i.t;
		else if (i.d2) delete i.d2;
		else delete i.d;
	}, (sigla === TOEIC ? "TOEIC" : "Diagnóstico") + " sin resultado.");
}

// Cursos que quedarían por hacer si el resultado manda a "desde"
function cursosDesde(sigla, desde) {
	var l = desdeEuc(desde);
	if (sigla === TOEIC) l = l.concat(SALIDA);
	return l.filter(function(s) { return !estado.aprobados.has(s); });
}
function textoCursos(l) {
	return l.length > 2 ? l[0] + " a " + l[l.length - 1] : l.join(" y ");
}
function opcionesDeCurso(sigla) {
	if (sigla === DIAGNOSTICO) return puedeRepetirDiagnostico() ? ["EUC5000", "EUC6000"] : CURSOS_EUC;
	// después de la secuencia completa solo queda el curso de salida
	return ["EUC5000", "EUC6000", SALIDA].filter(function(s) { return s === SALIDA || !(estado.aprobados.has("EUC6000") || estado.aprobados.has(s)); });
}

var preguntando = ""; // test del que se dijo "Reprobé" y falta elegir el curso

// Los botones para decir cómo te fue. Se usa en la malla y en el panel.
function dibujarPreguntaTest(cont, sigla, lugar) {
	var caja = cont.append("div").attr("class", "ingles-pregunta"), i = estado.ingles, segundo = sigla === DIAGNOSTICO && puedeRepetirDiagnostico();
	function boton(donde, texto, clase, foco, accion) {
		return donde.append("button").attr("type", "button").attr("class", "vidrio-btn " + clase).attr("data-foco", "ingles-" + lugar + "-" + foco).text(texto).on("click", function() {
			d3.event.stopPropagation(); // la pregunta se redibuja: que no se cierre el menú
			accion();
		});
	}
	function redibujar() {
		conservarFoco(function() {
			var padre = caja.node().parentNode, sig = caja.node().nextSibling;
			caja.remove();
			var nueva = dibujarPreguntaTest(d3.select(padre), sigla, lugar);
			if (sig) padre.insertBefore(nueva.node(), sig);
		});
	}
	var resuelto = estado.aprobados.has(sigla) ? "aprobado" : (sigla === TOEIC ? i.t : i.d) ? "reprobado" : "";
	if (resuelto && !segundo) {
		caja.append("p").text("Lo tienes como " + resuelto + ".");
		boton(caja.append("div").attr("class", "botones-ingles"), "Cambiar este resultado", "", "cambiar", function() { borrarResultado(sigla); });
		return caja;
	}
	caja.append("p").attr("class", "ingles-titulo").text(segundo ? "¿Rendiste de nuevo el diagnóstico?" : sigla === TOEIC ? "¿Cómo te fue en el TOEIC?" : "¿Cómo te fue en el diagnóstico?");
	var fila = caja.append("div").attr("class", "botones-ingles");
	boton(fila, "Lo aprobé", "", "si", function() { aprobarTest(sigla); });
	var ops = opcionesDeCurso(sigla), abierto = preguntando === sigla;
	boton(fila, "Lo reprobé", abierto ? "activo" : "", "no", function() {
		if (ops.length === 1) { reprobarTest(sigla, ops[0]); return; }
		preguntando = abierto ? "" : sigla;
		redibujar();
	}).attr("aria-expanded", ops.length > 1 ? abierto : null);
	if (segundo && lugar === "pop") boton(fila, "Cambiar el primer resultado", "", "cambiar", function() { borrarResultado(sigla); });
	if (abierto && ops.length > 1) {
		caja.append("p").text("¿Qué cursos te indicó el resultado?");
		var lista = caja.append("div").attr("class", "botones-ingles");
		ops.forEach(function(s) {
			boton(lista, textoCursos(cursosDesde(sigla, s)), "", s, function() { reprobarTest(sigla, s); });
		});
	}
	return caja;
}

function alternarReprobado(sigla) {
	var estaba = estado.ingles.r.indexOf(sigla) !== -1;
	cambiarIngles(function(i) {
		if (estaba) { i.r = i.r.filter(function(s) { return s !== sigla; }); return; }
		marcarTest(sigla, false);
		i.r.push(sigla);
	}, estaba ? "" : sigla + " queda por repetir. Lo que sigue se mantiene bloqueado.");
}

/* ---------- panel con la ruta completa ---------- */

function siguienteIngles(r) {
	var pend = r.ruta.filter(function(p) { return !estado.aprobados.has(p[0]) && !r.cerrados[p[0]]; })[0];
	return !estado.aprobados.has(DIAGNOSTICO) && !r.cerrados[DIAGNOSTICO] ? DIAGNOSTICO : pend ? pend[0] : null;
}

function dibujarIngles() { conservarFoco(dibujarPanelIngles); }
function dibujarPanelIngles() {
	var panel = d3.select("#panel-ingles"), r = rutaIngles(), toca = r.cumplido ? null : siguienteIngles(r);
	panel.style("display", estado.vista === "oficial" || estado.vista === "plan" ? null : "none");
	var cursando = toca && estado.cursando.has(toca), segundo = puedeRepetirDiagnostico();
	d3.select("#ingles-ahora").text(
		r.cumplido ? "Listo: cumples el inglés B2 que pide la carrera."
		: toca === DIAGNOSTICO ? "Parte por el diagnóstico VRA2010. Si lo apruebas, pasas directo al TOEIC. Si no, tu resultado dice desde qué curso empiezas."
		: toca === TOEIC ? "Te toca rendir el TOEIC VRA3010. Si lo apruebas, cumples el requisito."
		: cursando ? "Estás cursando " + toca + ". Cuando lo apruebes, tócalo en la malla."
		: estado.ingles.r.indexOf(toca) !== -1 ? "Te toca repetir " + toca + "."
		: "Te toca " + toca + "." + (toca === SALIDA ? " Al aprobarlo, cumples el requisito." : segundo ? " También puedes rendir de nuevo el diagnóstico: si lo apruebas, te saltas los cursos que quedan." : ""));

	var pasos = d3.select("#ingles-pasos").html("");
	function paso(sigla, nombre, clase, nota) {
		var li = pasos.append("li").attr("class", clase);
		var b = li.append(all_ramos[sigla] ? "button" : "div").attr("class", "paso-ingles");
		if (all_ramos[sigla]) b.attr("type", "button").attr("data-foco", "paso-" + sigla).on("click", function() { abrirPopover(all_ramos[sigla], b.node()); });
		b.append("strong").text(nombre);
		if (sigla) b.append("span").text(sigla);
		b.append("em").text(nota);
	}
	function pasoDe(sigla) {
		var ap = estado.aprobados.has(sigla), mal = r.cerrados[sigla], cur = estado.cursando.has(sigla), rep = estado.ingles.r.indexOf(sigla) !== -1;
		paso(sigla, sigla === DIAGNOSTICO ? "Diagnóstico" : sigla === TOEIC ? "TOEIC" : sigla === SALIDA ? "Curso de salida" : "Curso de inglés",
			ap ? "hecho" : mal ? "cerrado" : sigla === toca ? "toca" : "",
			ap ? "Aprobado" : mal || (cur ? "Cursando" : rep ? "Por repetir" : sigla === toca ? "Te toca" : "Después"));
	}
	pasoDe(DIAGNOSTICO);
	if (toca === DIAGNOSTICO) paso("", "Cursos EUC", "quizas", "Solo si repruebas");
	r.ruta.forEach(function(p) { pasoDe(p[0]); });
	paso("", "Inglés B2", r.cumplido ? "hecho" : "meta", r.cumplido ? "Cumplido" : "Requisito");

	var preg = d3.select("#ingles-resultado").html("");
	if (toca === DIAGNOSTICO || toca === TOEIC) dibujarPreguntaTest(preg, toca, "panel");
	else if (segundo) dibujarPreguntaTest(preg, DIAGNOSTICO, "panel");
}

function iniciarIngles() {
	function tabla(id, filas, ultimo, fin) {
		var t = d3.select(id);
		filas.forEach(function(f) {
			var tr = t.append("tr");
			tr.append("td").text(f[0]);
			tr.append("td").text(f[1] ? f[1] === fin ? f[1] : f[1] + (parseInt(fin.slice(3), 10) - parseInt(f[1].slice(3), 10) > 1000 ? " a " : " y ") + fin : ultimo);
		});
	}
	tabla("#puntajes-vra2010", PUNTAJES_VRA2010, "Aprobado", "EUC6000");
	tabla("#puntajes-toeic", PUNTAJES_TOEIC, "Aprobado", SALIDA);
}
