/*
 * Buscacursos no deja que otros programas lo lean, pero el alumno sí puede copiar la tabla de resultados
 * y pegarla aquí: de ahí salen los NRC, los horarios que cambiaron y los ramos de otras facultades.
 */
var FORMATOS_BC = /^(Presencial|H[ií]brido|Online.*|Presencial y Online.*|Aprendizaje Servicio|Práctica Profesional)$/i;
var CAMPUS_BC = /^(San Joaquín|Casa Central|Oriente|Lo Contador|Villarrica|Campus Externo)$/i;
var TIPOS_AYUDANTIA = /^(AYU|LAB|TAL)/;

// Texto copiado de la tabla => [{ nrc, s, n, nombre, p, c, h, a }]
function leerBuscacursos(texto) {
	var inicio = /(?:^|\s)(\d{5})\s+([A-Z]{3}\d{3}[0-9A-Z]?)(?=\s)/g, marcas = [], m;
	while ((m = inicio.exec(texto))) marcas.push({ nrc: m[1], s: m[2], desde: inicio.lastIndex, ini: m.index });
	return marcas.map(function(x, i) {
		var trozo = texto.slice(x.desde, i + 1 < marcas.length ? marcas[i + 1].ini : texto.length);
		var sec = trozo.match(/^(?:\s+(?:S[IÍ]|NO))*\s+(\d{1,3})(?=\s)/i);
		if (!sec) return null;
		var campos = trozo.slice(sec[0].length).split(/[\t\n\r]+|\s{2,}/).map(function(c) { return c.trim(); }).filter(Boolean);
		var campus = campos.findIndex(function(c) { return CAMPUS_BC.test(c); });
		var datos = (campus < 0 ? [] : campos.slice(0, campus)).filter(function(c) {
			return !/^(S[IÍ]|NO|,)$/i.test(c) && !FORMATOS_BC.test(c) && !/^(Artes|Humanidades|Salud y Bienestar|Ciencia y Tec.*|Ecolog.*|Formaci[oó]n (Teol|Filos).*|Ciencias Sociales|Pensamiento Mat.*)$/i.test(c);
		});
		var r = { nrc: x.nrc, s: x.s, n: +sec[1], nombre: datos[0] || x.s, p: datos.slice(1, 3).join(" / ").replace(/,(?= \/|$)/g, ""), c: parseInt(campos[campus + 1], 10), h: [], a: [] };
		var re = /(?:^|\s)([LMWJVS](?:-[LMWJVS])*):([1-9](?:,[1-9])*)\s+([A-Z]{3,4})/g, b;
		while ((b = re.exec(trozo))) {
			var destino = TIPOS_AYUDANTIA.test(b[3]) ? r.a : r.h, tramos = [];
			b[2].split(",").map(Number).forEach(function(mod) {
				var u = tramos[tramos.length - 1];
				if (u && mod === u[1] + 1) u[1] = mod; else tramos.push([mod, mod]);
			});
			b[1].split("-").forEach(function(d) { tramos.forEach(function(t) { destino.push([d, t[0], t[1]]); }); });
		}
		return r;
	}).filter(Boolean);
}

function mismosBloques(a, b) {
	function clave(l) {
		var c = [];
		l.forEach(function(x) { for (var m = x[1]; m <= x[2]; m++) c.push(x[0] + m); });
		return c.sort().join();
	}
	return clave(a) === clave(b);
}

function usarBuscacursos(texto) {
	var filas = leerBuscacursos(texto), caja = d3.select("#pegado-resultado").html("");
	if (!filas.length) return caja.append("p").attr("class", "curso-nota").text("No encontramos ramos en ese texto. Selecciona la tabla de resultados completa, con la columna NRC.");
	var guardados = 0, distintos = [], nuevas = [], fuera = [], otroNrc = [];
	filas.forEach(function(f) {
		var sec = seccion(f.s, f.n);
		if (!OFERTA.cursos[f.s]) return fuera.push(f);
		guardados++;
		if (!sec) nuevas.push(f);
		else {
			// clases y ayudantías juntas: a veces Buscacursos llama clase a lo que el Material Docente llama ayudantía
			if (f.h.length && !mismosBloques(f.h.concat(f.a), sec.h.concat(sec.a))) distintos.push([f, sec]);
			if (sec.nrc && sec.nrc !== f.nrc) otroNrc.push([f, sec]);
		}
	});
	// si casi nada calza, lo más probable es que haya copiado otro semestre: esos NRC no sirven
	if (distintos.length >= 2 && distintos.length > guardados / 2) {
		return caja.append("p").attr("class", "curso-nota").text("Casi todos esos horarios son distintos a los de " + OFERTA.periodo + ". Revisa que en Buscacursos esté elegido ese semestre. No guardamos ningún NRC.");
	}
	var puestos = 0;
	filas.forEach(function(f) {
		var sec = seccion(f.s, f.n);
		if (!sec || sec.nrc) return;
		nrcs[f.s + "-" + f.n] = f.nrc;
		puestos++;
	});
	storageSet("malla_nrc", JSON.stringify(nrcs));
	dibujarOpciones();
	caja = d3.select("#pegado-resultado");
	if (puestos) caja.append("p").append("strong").text("Guardamos " + (puestos === 1 ? "1 NRC" : puestos + " NRC") + ". Ya aparecen en tus opciones.");
	else if (guardados > nuevas.length && !otroNrc.length) caja.append("p").append("strong").text("Los NRC de la Facultad que pegaste son los mismos que ya tiene la malla.");
	if (otroNrc.length) {
		var cambios = caja.append("div").attr("class", "tope-req");
		cambios.append("p").text("Ojo, estas secciones tienen otro NRC en lo que pegaste. Confirma cuál es antes de inscribir:");
		cambios = cambios.append("ul");
		otroNrc.forEach(function(d) {
			cambios.append("li").text(nombreCorto(OFERTA.cursos[d[0].s].n) + ", sección " + d[0].n + ": " + d[0].nrc + " en vez de " + d[1].nrc + ".");
		});
	}
	if (distintos.length) {
		var ul = caja.append("div").attr("class", "tope-req");
		ul.append("p").text("Ojo, estas secciones tienen otro horario en Buscacursos que en el Material Docente:");
		ul = ul.append("ul");
		distintos.forEach(function(d) {
			ul.append("li").text(nombreCorto(OFERTA.cursos[d[0].s].n) + ", sección " + d[0].n + ": " + bloquesTexto(d[0].h.concat(d[0].a)) + " en vez de " + (bloquesTexto(d[1].h.concat(d[1].a)) || "por fijar") + ".");
		});
	}
	if (nuevas.length) caja.append("p").text("Hay secciones que no están en el Material Docente: " + nuevas.slice(0, 5).map(function(f) { return nombreCorto(OFERTA.cursos[f.s].n) + " " + f.n; }).join(", ") +
		(nuevas.length > 5 ? " y " + (nuevas.length - 5) + " más" : "") + ".");
	if (!fuera.length) return;
	caja.append("p").text("De otras facultades, para agregar a la opción " + opciones.activa + ":");
	var lista = caja.append("div").attr("class", "pegado-lista");
	fuera.slice(0, 40).forEach(function(f) {
		var fila = lista.append("div").attr("class", "oferta-fila"), info = fila.append("div").attr("class", "curso-info");
		var tit = info.append("div").attr("class", "curso-titulo");
		tit.append("strong").text(f.s);
		tit.append("span").text(" " + f.nombre);
		info.append("div").attr("class", "curso-req").text("Sec. " + f.n + " · " + (bloquesTexto(f.h.concat(f.a)) || "sin horario fijo") + (f.p ? " · " + f.p : ""));
		fila.append("button").attr("type", "button").attr("class", "vidrio-btn primario").text("Agregar").on("click", function() {
			var id = "bc-" + f.s, boton = this;
			conDeshacer(function() {
				// reemplaza al mismo ramo si estaba con el horario de referencia
				horario.otros = horario.otros.filter(function(o) { return o.id !== id && !(o.ofg && o.ofg.s === f.s); });
				horario.otros.push({ id: id, nombre: f.nombre, c: f.c > 0 && f.c <= 60 ? f.c : 10, h: f.h, a: f.a, t: [], p: f.p });
				nrcs[id] = f.nrc;
				storageSet("malla_nrc", JSON.stringify(nrcs));
				dibujarHorario();
				boton.textContent = "Agregado";
				return "Agregamos " + f.nombre + " con su NRC a la opción " + opciones.activa + ".";
			});
		});
	});
}

function iniciarBuscacursos() {
	d3.select("#btn-pegado").on("click", function() { usarBuscacursos(document.getElementById("pegado").value); });
}
