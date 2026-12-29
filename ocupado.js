/*
 * Horas ocupadas: módulos en que el alumno no puede ir a clases (trabajo, entrenamiento, viaje).
 * Son las mismas para las opciones A, B y C. Se guardan como { "L1": "Trabajo" }.
 */
var TIPOS_OCUPADO = ["Trabajo", "Deporte", "Otro"];
var ocupado = {};
var marcandoOcupado = false, tipoOcupado = TIPOS_OCUPADO[0];

function guardarOcupado() { storageSet("malla_ocupado", JSON.stringify(ocupado)); }

function leerOcupado() {
	var g = leerJSON("malla_ocupado", {});
	ocupado = {};
	Object.keys(g).forEach(function(k) { if (/^[LMWJVS][1-9]$/.test(k)) ocupado[k] = String(g[k]).slice(0, 20); });
}

function nombreOcupado(k) { return ocupado[k] === "Otro" ? "tu hora ocupada" : "tu hora de " + ocupado[k].toLowerCase(); }

function alternarOcupado(k) {
	if (ocupado[k] === tipoOcupado) delete ocupado[k]; else ocupado[k] = tipoOcupado;
	guardarOcupado();
	dibujarHorario();
}

// Clases, ayudantías y pruebas de una sección que caen en horas ocupadas, con el mismo formato que topesEntre
function topesOcupado(r) {
	var lista = [], nom = r.nombre ? nombreCorto(r.nombre) : r.sigla;
	if (!Object.keys(ocupado).length) return lista;
	[[r.sec.h, "clase", 60], [r.sec.a, "ayudantía", 8]].forEach(function(x) {
		x[0].forEach(function(b) {
			for (var m = b[1]; m <= b[2]; m++) {
				if (!ocupado[b[0] + m]) continue;
				lista.push({ nivel: "grave", tipo: "horario", peso: x[2], ocupado: true,
					texto: DIAS_LARGO[b[0]] + ", módulo " + m + ": " + x[1] + " de " + nom + " en " + nombreOcupado(b[0] + m) });
			}
		});
	});
	evaluacionesDe(r.sec).forEach(function(ev) {
		if (!ev.rango || ev.tipo === "Examen") return;
		var dia = diaUC(ev.fecha), k = Object.keys(ocupado).filter(function(c) { return c[0] === dia && seCruzan(ev.rango, rangoModulos(+c[1], +c[1])); })[0];
		if (k) lista.push({ nivel: "leve", tipo: "prueba", peso: 2, fecha: ev.fecha, ocupado: true,
			texto: fechaTexto(ev.fecha) + ": " + ev.tipo.toLowerCase() + " de " + nom + " en " + nombreOcupado(k) });
	});
	return lista;
}

function dibujarControlOcupado() {
	var n = Object.keys(ocupado).length;
	d3.select("#btn-ocupado").text(marcandoOcupado ? "Listo" : n ? "Mis horas ocupadas (" + n + ")" : "Marcar horas ocupadas")
		.classed("primario", marcandoOcupado).attr("aria-pressed", marcandoOcupado);
	d3.select("#panel-semana").classed("marcando", marcandoOcupado);
	var caja = d3.select("#ocupado-caja").style("display", marcandoOcupado ? null : "none").html("");
	if (!marcandoOcupado) return;
	caja.append("p").text("Toca los módulos en que no puedes tener clases. Los evitamos al buscar secciones.");
	var seg = caja.append("div").attr("class", "segmentado").attr("role", "group").attr("aria-label", "Motivo");
	TIPOS_OCUPADO.forEach(function(t) {
		seg.append("button").attr("type", "button").attr("class", t === tipoOcupado ? "activo" : null).attr("aria-pressed", t === tipoOcupado)
			.attr("data-foco", "tipo-" + t).text(t).on("click", function() { tipoOcupado = t; dibujarHorario(); });
	});
	if (n) caja.append("button").attr("type", "button").attr("class", "vidrio-btn sutil peligro").text("Borrar todas").on("click", function() {
		conDeshacer(function() {
			ocupado = {};
			guardarOcupado();
			dibujarHorario();
			return "Borramos tus horas ocupadas.";
		});
	});
}

function iniciarOcupado() {
	leerOcupado();
	d3.select("#btn-ocupado").on("click", function() {
		marcandoOcupado = !marcandoOcupado;
		dibujarHorario();
	});
}
