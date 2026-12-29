/*
 * Calendario para imprimir: una hoja carta horizontal con la semana y una por cada mes.
 * Usa jsPDF (jspdf.min.js), que se baja recién cuando alguien pide el PDF.
 */
var calendarioPDF = (function() {
	var ANCHO = 279.4, ALTO = 215.9, MARGEN = 11;
	var TINTA = [38, 44, 58], GRIS = [93, 100, 117], LINEA = [205, 210, 221], FONDO = [240, 242, 246], ROJO = [184, 73, 61];
	var cargando = null, doc, marca = "";

	function cargar() {
		if (window.jspdf) return Promise.resolve();
		if (cargando) return cargando;
		cargando = new Promise(function(listo, falla) {
			var s = document.createElement("script");
			s.src = "jspdf.min.js?v=1";
			s.onload = listo;
			s.onerror = function() { cargando = null; falla(new Error("sin conexión")); };
			document.head.appendChild(s);
		});
		return cargando;
	}

	/* ---------- utilidades de dibujo ---------- */

	function rgb(hex) { return [1, 3, 5].map(function(i) { return parseInt(hex.slice(i, i + 2), 16); }); }
	function mezcla(a, b, t) { return a.map(function(v, i) { return Math.round(v + (b[i] - v) * t); }); }
	function caja(x, y, w, h, relleno, borde, grosor) {
		if (relleno) doc.setFillColor.apply(doc, relleno);
		if (borde) { doc.setDrawColor.apply(doc, borde); doc.setLineWidth(grosor || 0.2); }
		doc.roundedRect(x, y, w, h, 1.3, 1.3, relleno && borde ? "FD" : relleno ? "F" : "S");
	}
	function letra(tamano, negrita, color) {
		doc.setFont("helvetica", negrita ? "bold" : "normal");
		doc.setFontSize(tamano);
		doc.setTextColor.apply(doc, color || TINTA);
	}
	// Escribe en a lo más `max` líneas; si no cabe, corta con puntos suspensivos. Devuelve cuántas usó.
	function parrafo(texto, x, y, ancho, max, alto) {
		var lineas = doc.splitTextToSize(texto, ancho);
		if (lineas.length > max) {
			lineas = lineas.slice(0, max);
			var fin = lineas[max - 1];
			while (fin && doc.getTextWidth(fin + "...") > ancho) fin = fin.slice(0, -1);
			lineas[max - 1] = fin.trim() + "...";
		}
		lineas.forEach(function(l, i) { doc.text(l, x, y + i * alto); });
		return lineas.length;
	}

	// Achica la letra hasta que la palabra más larga quepa entera
	function ajustar(texto, ancho, tamano, minimo) {
		var palabras = texto.split(" ");
		doc.setFontSize(tamano);
		while (tamano > minimo && palabras.some(function(p) { return doc.getTextWidth(p) > ancho; })) doc.setFontSize(tamano -= 0.5);
	}

	function encabezado(titulo) {
		letra(25, true);
		doc.text(titulo, MARGEN, 21);
		letra(9.5, false, GRIS);
		doc.text((marca ? marca + " · " : "") + "Semestre " + OFERTA.periodo + " · Ingeniería Comercial UC", ANCHO - MARGEN, 20.5, { align: "right" });
	}

	// Mis ramos con su color, abajo de cada hoja. Devuelve dónde empieza.
	function altoPie(ramos) { return 11 + Math.ceil(ramos.length / 4) * 4.6; }
	function pie(ramos, nota) {
		var y = ALTO - altoPie(ramos), ancho = (ANCHO - 2 * MARGEN) / 4;
		ramos.forEach(function(r, i) {
			var x = MARGEN + (i % 4) * ancho, yy = y + Math.floor(i / 4) * 4.6;
			doc.setFillColor.apply(doc, rgb(r.color));
			doc.circle(x + 1.4, yy - 1.1, 1.4, "F");
			letra(8.5, true);
			parrafo(nombreCorto(r.nombre) + (r.ofg && !ofgDeReferencia() ? " · sec. " + r.ofg.n : r.otro ? "" : " · sec. " + r.sec.n), x + 4, yy, ancho - 6, 1, 4);
		});
		letra(7, false, GRIS);
		if (ofgDeReferencia() && ramos.some(function(r) { return r.ofg; })) nota = "OFG con su horario de " + OFG.periodo + ", de referencia. " + nota;
		parrafo(nota, MARGEN, ALTO - 7.5, ANCHO - 2 * MARGEN, 1, 3);
	}
	var AVISO = "Fechas del Material Docente de la Facultad. Confírmalas en la intranet y en Buscacursos.";

	/* ---------- hojas ---------- */

	function hojaMes(mes, datos, ramos) {
		var anio = parseInt(OFERTA.periodo, 10), titulo = MESES[mes].charAt(0).toUpperCase() + MESES[mes].slice(1);
		encabezado(titulo + " " + anio);
		var primero = new Date(anio, mes, 1), dias = new Date(anio, mes + 1, 0).getDate();
		var hueco = (primero.getDay() + 6) % 7, filas = Math.ceil((hueco + dias) / 7);
		var x0 = MARGEN, y0 = 33, w = (ANCHO - 2 * MARGEN) / 7, h = (ALTO - altoPie(ramos) - 6 - y0) / filas;
		["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"].forEach(function(d, i) {
			letra(9, true, GRIS);
			doc.text(d, x0 + i * w + 1.5, y0 - 2.5);
		});
		for (var n = 1; n <= dias; n++) {
			var pos = hueco + n - 1, x = x0 + (pos % 7) * w, y = y0 + Math.floor(pos / 7) * h;
			var iso = isoDe(new Date(anio, mes, n)), nota = datos.especiales[iso], evs = datos.porDia[iso] || [];
			var libre = pos % 7 === 6 || (nota && !esSoloAviso(nota));
			caja(x + 0.5, y + 0.5, w - 1, h - 1, libre ? FONDO : [255, 255, 255], LINEA);
			letra(11, true, libre ? GRIS : TINTA);
			doc.text(String(n), x + 2.3, y + 5.6);
			var yy = y + 7.4;
			if (nota) {
				letra(7.5, false, GRIS);
				// al lado del número si hay evaluaciones que mostrar abajo
				var usadas = parrafo(nota, x + (evs.length ? 9 : 2.3), y + (evs.length ? 4.2 : 9.8), w - (evs.length ? 11 : 4.5), 3, 2.8);
				if (evs.length) yy = Math.max(yy, y + 4.2 + usadas * 2.8);
			}
			var alto = Math.min(14.4, (y + h - 1.4 - yy) / Math.max(1, evs.length));
			evs.forEach(function(e) {
				evento(e, x + 1.5, yy, w - 3, alto - 0.7, datos.alerta[iso] === "grave");
				yy += alto;
			});
		}
		pie(ramos, (datos.porFijar ? datos.porFijar + " " : "") + AVISO);
	}

	// El examen va relleno oscuro: también se distingue impreso en blanco y negro
	function evento(e, x, y, w, h, tope) {
		var c = rgb(e.r.color), examen = e.ev.tipo === "Examen";
		caja(x, y, w, h, examen ? mezcla(c, [0, 0, 0], 0.5) : mezcla(c, [255, 255, 255], 0.62), tope ? ROJO : examen ? null : c, tope ? 0.8 : 0.3);
		var color = examen ? [255, 255, 255] : TINTA, hora = e.ev.hora || "hora por fijar";
		if (h < 9) { // varios el mismo día: todo en una línea
			letra(6.8, true, color);
			parrafo(e.ev.tipo.replace("Prueba", "P").replace("Control", "C") + " " + nombreCorto(e.r.nombre) + ", " + hora, x + 1.4, y + h / 2 + 0.9, w - 2.4, 1, 3);
			return;
		}
		var paso = Math.min(4.2, h / 3.25);
		letra(paso * 2.2, true, color);
		doc.text(e.ev.tipo + (tope ? " (tope)" : ""), x + 1.6, y + paso * 0.95);
		letra(paso * 2.15, false, color);
		parrafo(nombreCorto(e.r.nombre), x + 1.6, y + paso * 1.95, w - 2.4, 1, 3);
		letra(paso * 2, false, color);
		parrafo(hora, x + 1.6, y + paso * 2.9, w - 2.4, 1, 3);
	}

	function hojaSemana(ramos) {
		encabezado("Mi semana");
		var s = celdasSemana(ramos), y0 = 33, xm = MARGEN + 17;
		var w = (ANCHO - MARGEN - xm) / s.dias.length, h = (ALTO - altoPie(ramos) - 6 - y0) / s.maxMod;
		s.dias.forEach(function(d, i) {
			letra(9.5, true, GRIS);
			doc.text(DIAS_LARGO[d], xm + i * w + 1.5, y0 - 2.5);
		});
		for (var m = 1; m <= s.maxMod; m++) {
			var y = y0 + (m - 1) * h;
			letra(12, true);
			doc.text(String(m), MARGEN, y + 6);
			letra(7.5, false, GRIS);
			doc.text(OFERTA.modulos[m][0], MARGEN, y + 10);
			doc.text(OFERTA.modulos[m][1], MARGEN, y + 13.2);
			s.dias.forEach(function(d, i) {
				var x = xm + i * w, lista = s.celdas[d + m] || [], tapado = ocupado[d + m];
				caja(x + 0.5, y + 0.5, w - 1, h - 1, tapado ? FONDO : [255, 255, 255], LINEA);
				if (tapado && !lista.length) {
					letra(9, false, GRIS);
					doc.text(tapado, x + 3, y + 6);
				}
				var a = (w - 2) / Math.max(1, lista.length);
				lista.forEach(function(b, k) {
					var c = rgb(b.r.color), bx = x + 1 + k * a;
					caja(bx, y + 1, a - 0.3, h - 2, b.ay ? [255, 255, 255] : mezcla(c, [255, 255, 255], 0.62), c, b.ay ? 0.6 : 0.3);
					letra(9.5, true);
					var dentro = lista.length > 1 ? 1.2 : 2, ancho = a - 2 * dentro;
					ajustar(nombreCorto(b.r.nombre), ancho, 9.5, 5);
					var n = parrafo(nombreCorto(b.r.nombre), bx + dentro, y + 6, ancho, 2, 3.9);
					letra(8, false, GRIS);
					parrafo(b.ay ? "Ayudantía" : "Clase" + (b.r.sec.p && lista.length === 1 ? " · " + b.r.sec.p : ""), bx + dentro, y + 6.4 + n * 3.9, ancho, 1, 3);
				});
			});
		}
		pie(ramos, "Con relleno: clase. Solo con borde: ayudantía. " + AVISO);
	}

	// Una columna por opción, para tenerla al lado mientras se inscribe en Banner
	function hojaOpciones() {
		encabezado("Mis opciones para inscribir");
		var sep = 5, w = (ANCHO - 2 * MARGEN - 2 * sep) / 3, y0 = 30, fondo = ALTO - 14;
		LETRAS.forEach(function(l, k) {
			var x = MARGEN + k * (w + sep), ramos = ramosEnOrden(l), c = rgb(COLORES_HORARIO[k]);
			caja(x, y0, w, fondo - y0, [255, 255, 255], LINEA, 0.3);
			caja(x, y0, w, 15, mezcla(c, [255, 255, 255], 0.62), c, 0.3);
			letra(16, true);
			doc.text("Opción " + l, x + 4, y0 + 7);
			letra(8.5, false);
			doc.text(ramos.length ? ramos.length + (ramos.length === 1 ? " ramo" : " ramos") + " · " + ramos.reduce(function(s, r) { return s + r.creditos; }, 0) + " créditos" : "Sin ramos guardados", x + 4, y0 + 12);
			var alto = Math.min(20, (fondo - y0 - 17) / Math.max(1, ramos.length));
			ramos.forEach(function(r, i) {
				var y = y0 + 16 + i * alto, m = y + alto / 2, t = Math.min(1, alto / 15);
				if (i) { doc.setDrawColor.apply(doc, LINEA); doc.setLineWidth(0.2); doc.line(x + 4, y, x + w - 4, y); }
				doc.setDrawColor.apply(doc, TINTA);
				doc.setLineWidth(0.35);
				doc.rect(x + 4, m - 2.1, 4.2, 4.2); // casilla para marcar el que ya quedó inscrito
				letra(10.5 * t, true);
				parrafo((i + 1) + ". " + nombreCorto(r.nombre), x + 11, m - 2.6 * t, w - 35, 1, 4);
				letra(8 * t, false, GRIS);
				parrafo(detalleRamo(r), x + 11, m + 1.2 * t, w - 35, 1, 4);
				parrafo((bloquesTexto(r.sec.h) || "Horario por fijar") + (r.sec.p ? " · " + r.sec.p : ""), x + 11, m + 4.7 * t, w - 35, 1, 4);
				doc.text("NRC", x + w - 22, m - 2.6);
				var nrc = nrcDe(r);
				if (nrc) { letra(13, true); doc.text(nrc, x + w - 22, m + 2.6); }
				else { doc.setDrawColor.apply(doc, GRIS); doc.setLineWidth(0.25); doc.line(x + w - 22, m + 3, x + w - 4, m + 3); }
			});
		});
		letra(7.5, false, GRIS);
		doc.text("Si se acaba el cupo de una opción, pasa a la siguiente. Confirma cada NRC en Buscacursos antes de inscribir.", MARGEN, ALTO - 7.5);
	}

	return {
		// que: número de mes (2 = marzo), "opciones", o nada para la semana y todos los meses
		descargar: function(que, boton) {
			var ramos = ramosDelHorario();
			if (!ramos.length && que !== "opciones") return Promise.resolve();
			if (boton) boton.disabled = true;
			return cargar().then(function() {
				doc = new window.jspdf.jsPDF({ unit: "mm", format: "letter", orientation: "landscape", compress: true });
				doc.setProperties({ title: "Calendario " + OFERTA.periodo });
				marca = que !== "opciones" && LETRAS.filter(tieneRamos).length > 1 ? "Opción " + opciones.activa : "";
				var datos = datosCalendario(ramos, todosLosTopes(ramos));
				if (que === "opciones") hojaOpciones();
				else if (que === undefined) {
					hojaSemana(ramos);
					MESES_CALENDARIO.forEach(function(m) { doc.addPage(); hojaMes(m, datos, ramos); });
				} else hojaMes(que, datos, ramos);
				doc.save((que === "opciones" ? "opciones-" : "calendario-" + (que === undefined ? "" : MESES[que] + "-") +
					(marca ? "opcion-" + opciones.activa.toLowerCase() + "-" : "")) + OFERTA.periodo + ".pdf");
				mostrarMensaje("Tu PDF está listo. Imprímelo en hoja carta horizontal.");
			}).catch(function() {
				mostrarMensaje("No se pudo crear el PDF. Revisa tu conexión e intenta de nuevo.");
			}).then(function() { if (boton) boton.disabled = false; });
		}
	};
})();
