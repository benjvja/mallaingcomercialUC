/*
 * Mis notas: promedio ponderado acumulado (PPA), cuánto se necesita en lo que queda y calculadora por ramo.
 * Reglas del Reglamento del Estudiante de Pregrado UC, artículos 25 y 27: la nota final lleva un decimal,
 * se aprueba con 4,0, el promedio se pondera por créditos y cuentan los aprobados y los reprobados.
 * Las notas quedan solo en este navegador: no van en el link de compartir.
 */
var NOTAS_VACIAS = '{"finales":{},"otros":[],"parciales":{},"meta":null}';
var notas = JSON.parse(NOTAS_VACIAS);
/*
 * finales   = { SIGLA: [nota, notas de veces anteriores...] }
 * otros     = [{ id, n, c, v }] ramos que no están en la malla
 * parciales = { SIGLA: { meta, e: [{ n: "Prueba 1", p: 25, v: 5.1 }] } }
 */
function guardarNotas() { storageSet("malla_notas", JSON.stringify(notas)); }

function iniciarNotas() {
	notas = Object.assign(JSON.parse(NOTAS_VACIAS), leerJSON("malla_notas", {}));
	d3.select("#meta-ppa").on("input", function() {
		notas.meta = leerNota(this.value);
		guardarNotas();
		dibujarResumenNotas();
	});
	d3.select("#form-nota").on("submit", function() {
		d3.event.preventDefault();
		var f = this, v = leerNota(f.nota.value), c = parseInt(f.creditos.value, 10), nombre = f.nombre.value.trim();
		var error = !nombre ? "Escribe el nombre del ramo." : v === null ? "Escribe una nota entre 1,0 y 7,0." : !(c > 0 && c <= 60) ? "Revisa los créditos." : "";
		d3.select("#form-nota-error").text(error);
		if (error) return;
		notas.otros.push({ id: "n" + Date.now(), n: nombre, c: c, v: v });
		f.reset();
		cambioEnNotas();
	});
	d3.select("#archivo-notas").on("change", function() {
		var archivo = this.files[0], campo = this;
		if (!archivo) return;
		leerPlanilla(archivo).then(function(filas) { mostrarHallazgo(notasDeFilas(filas)); })
			.catch(function() { mostrarHallazgo([], "No pudimos leer ese archivo. Prueba con un Excel (.xlsx), o copia la tabla y pégala aquí."); })
			.then(function() { campo.value = ""; });
	});
	d3.select("#texto-notas").on("input", function() {
		if (this.value.trim()) mostrarHallazgo(notasDeFilas(filasDeTexto(this.value))); else d3.select("#hallazgo-notas").html("");
	});
	d3.select("#btn-ir-malla").on("click", function() { elegirVista("oficial"); });
}

// "5,6", "56" o "5.6" => 5.6. Las letras valen lo que dice el reglamento.
function leerNota(texto) {
	var t = String(texto === undefined || texto === null ? "" : texto).trim().toUpperCase().replace(",", ".");
	if ({ D: 1, A: 1, R: 1 }[t]) return { D: 7, A: 5, R: 3 }[t];
	if (/^[1-7]\d$/.test(t)) t = t[0] + "." + t[1];
	if (!/^[1-7](\.\d*)?$/.test(t)) return null;
	var n = Math.round(parseFloat(t) * 10 + 1e-6) / 10;
	return n >= 1 && n <= 7 ? n : null;
}
function conComa(n, decimales) { return n.toFixed(decimales === undefined ? 1 : decimales).replace(".", ","); }

/* ---------- cálculos ---------- */

function creditosDe(sigla) {
	if (all_ramos[sigla]) return all_ramos[sigla].creditos;
	if (OFERTA.cursos[sigla]) return OFERTA.cursos[sigla].c;
	if (ofgs[sigla]) return ofgs[sigla].c;
	return 0;
}

// Ramos que se muestran con nota: los aprobados y los que ya tienen una nota escrita
function siglasConNota() {
	return Object.keys(all_ramos).filter(function(k) { return all_ramos[k].creditos > 0 && (all_ramos[k].isApproved() || notas.finales[k]); });
}

// Suma de nota por crédito y créditos con nota
function sumaNotas(siglas) {
	var s = { suma: 0, cr: 0, faltan: 0 };
	siglas.forEach(function(k) {
		var lista = (notas.finales[k] || []).filter(function(v) { return v; });
		if (!lista.length) s.faltan++;
		lista.forEach(function(v) { s.suma += v * creditosDe(k); s.cr += creditosDe(k); });
	});
	return s;
}
function sumaTotal() {
	var s = sumaNotas(siglasConNota());
	notas.otros.forEach(function(o) { s.suma += o.v * o.c; s.cr += o.c; });
	return s;
}

// Cómo va un ramo: { puesto: % con nota, llevas, falta: %, total: suma de ponderaciones, necesitas }
function comoVa(sigla) {
	var p = notas.parciales[sigla], r = { puesto: 0, llevas: 0, total: 0 };
	p.e.forEach(function(x) {
		if (!x.p) return;
		r.total += x.p;
		if (x.v) { r.puesto += x.p; r.llevas += x.p * x.v; }
	});
	r.falta = 100 - r.puesto;
	r.necesitas = r.falta > 0 ? (p.meta * 100 - r.llevas) / r.falta : null;
	return r;
}

/* ---------- dibujo ---------- */

function cambioEnNotas() {
	guardarNotas();
	dibujarNotas();
}

function dibujarNotas() {
	if (estado.vista !== "notas") return;
	conservarFoco(function() {
		dibujarCalculadoras();
		dibujarFinales();
		document.getElementById("meta-ppa").value = notas.meta ? conComa(notas.meta) : "";
	});
	dibujarResumenNotas();
}

function dibujarResumenNotas() {
	var s = sumaTotal(), queda = 0, siglas = siglasConNota();
	Object.keys(all_ramos).forEach(function(k) { if (!all_ramos[k].isApproved()) queda += all_ramos[k].creditos; });
	d3.select("#ppa").text(s.cr ? conComa(s.suma / s.cr, 2) : "–");
	d3.select("#ppa-detalle").text(!s.cr ? "Escribe tus notas y aparece aquí."
		: "Con " + s.cr + " créditos con nota." + (s.faltan ? (s.faltan === 1 ? " Te falta 1 nota." : " Te faltan " + s.faltan + " notas.") : ""));
	var texto = "";
	if (notas.meta && s.cr && queda) {
		var n = (notas.meta * (s.cr + queda) - s.suma) / queda, meta = conComa(notas.meta);
		texto = n > 7 ? "Para un " + meta + " ya no alcanza: con puros 7 en lo que queda llegarías a " + conComa(Math.floor((s.suma + 7 * queda) / (s.cr + queda) * 100) / 100, 2) + "."
			: n <= 4 ? "Vas sobrado: con aprobar todo lo que queda terminas sobre " + meta + "."
			: "Necesitas promedio " + conComa(Math.ceil(n * 10 - 1e-6) / 10) + " en los " + queda + " créditos que te quedan.";
		if (s.faltan) texto += " Es aproximado, porque te faltan notas por escribir.";
	} else if (notas.meta && s.cr) texto = "Ya aprobaste todo.";
	d3.select("#meta-resultado").text(texto);
	var cursando = Object.keys(all_ramos).filter(function(k) { return all_ramos[k].isCursando() && all_ramos[k].creditos; });
	d3.select("#notas-vacio").style("display", siglas.length || cursando.length || notas.otros.length ? "none" : null);
	d3.select("#panel-calculadora").style("display", cursando.length ? null : "none");
	d3.select("#panel-finales").style("display", siglas.length || notas.otros.length ? null : "none");
}

function campoNota(cont, valor, etiqueta, foco, alCambiar) {
	return cont.append("input").attr("type", "text").attr("inputmode", "decimal").attr("autocomplete", "off").attr("maxlength", 4)
		.attr("class", "campo-nota" + (valor && valor < 4 ? " roja" : "")).attr("placeholder", "–").attr("aria-label", etiqueta).attr("data-foco", foco)
		.property("value", valor ? conComa(valor) : "")
		.on("input", function() {
			var v = leerNota(this.value), mal = this.value.trim() && v === null;
			this.classList.toggle("mal", !!mal);
			this.classList.toggle("roja", !!v && v < 4);
			alCambiar(v);
		})
		.on("blur", function() {
			var v = leerNota(this.value);
			if (v !== null) this.value = conComa(v);
		});
}

function dibujarFinales() {
	var cont = d3.select("#notas-finales").html("");
	function ponerNota(k, i, v) {
		var l = notas.finales[k] = notas.finales[k] || [];
		l[i] = v;
		while (l.length && l[l.length - 1] === null) l.pop();
		if (!l.length) delete notas.finales[k];
		guardarNotas();
		dibujarResumenNotas();
	}
	function fila(grupo, nombre, cr) {
		var f = grupo.append("div").attr("class", "nota-fila");
		var t = f.append("div").attr("class", "nota-ramo");
		t.append("strong").text(nombre);
		t.append("span").text(cr + " cr");
		return f;
	}
	Object.keys(malla).forEach(function(sem, i) {
		var ramos = Object.keys(malla[sem]).filter(function(k) { return siglasConNota().indexOf(k) !== -1; });
		if (!ramos.length) return;
		var g = cont.append("section").attr("class", "nota-grupo"), cab = g.append("h3");
		cab.append("span").text("Semestre " + _s[i]);
		var prom = cab.append("small");
		function promediar() {
			var s = sumaNotas(ramos);
			prom.text(s.cr ? "promedio " + conComa(s.suma / s.cr) : "");
		}
		promediar();
		ramos.forEach(function(k) {
			var r = all_ramos[k], lista = notas.finales[k] || [], f = fila(g, nombreCorto(r.nombre), r.creditos);
			if (!r.isApproved()) f.select("span").text(r.creditos + " cr · sin aprobar");
			for (var j = lista.length - 1; j >= 1; j--) (function(j) {
				campoNota(f, lista[j], r.nombre + ", vez anterior", "nota-" + k + "-" + j, function(v) { ponerNota(k, j, v); promediar(); });
			})(j);
			campoNota(f, lista[0], "Nota de " + r.nombre, "nota-" + k + "-0", function(v) {
				ponerNota(k, 0, v);
				promediar();
				repetir.property("disabled", v === null);
			});
			var repetir = f.append("button").attr("type", "button").attr("class", "nota-repetir").attr("data-foco", "repetir-" + k).text("+")
				.attr("title", "Lo tomé antes y lo reprobé").attr("aria-label", "Agregar una vez anterior de " + r.nombre)
				.property("disabled", !lista[0])
				.on("click", function() {
					notas.finales[k].push(3);
					cambioEnNotas();
					mostrarMensaje("Agregamos una vez anterior con un 3,0. Cámbiala por tu nota, o bórrala para quitarla.");
				});
		});
	});
	if (!notas.otros.length) return;
	var g = cont.append("section").attr("class", "nota-grupo");
	g.append("h3").append("span").text("Otros ramos");
	notas.otros.forEach(function(o) {
		var f = fila(g, o.n, o.c);
		campoNota(f, o.v, "Nota de " + o.n, "otra-" + o.id, function(v) { if (v !== null) { o.v = v; guardarNotas(); dibujarResumenNotas(); } });
		f.append("button").attr("type", "button").attr("class", "nota-repetir").attr("aria-label", "Quitar " + o.n).text("×").on("click", function() {
			conDeshacer(function() {
				notas.otros = notas.otros.filter(function(x) { return x.id !== o.id; });
				cambioEnNotas();
				return "Quitamos " + o.n + ".";
			});
		});
	});
}

/* ---------- calculadora de los ramos que se están cursando ---------- */

// Parte con los nombres de las evaluaciones del Material Docente, si el ramo está ahí
function parcialesDe(k) {
	if (!notas.parciales[k]) {
		var c = OFERTA.cursos[k], tipos = c ? evaluacionesDe(c.s[0]).map(function(e) { return e.tipo; }) : [];
		if (tipos.length < 2) tipos = ["Prueba 1", "Prueba 2", "Examen"];
		notas.parciales[k] = { meta: 4, e: tipos.map(function(t) { return { n: t, p: null, v: null }; }) };
	}
	return notas.parciales[k];
}

// "Prueba 1: 25%, Prueba 2 (25%), Examen 30 %" => [{ n, p }]
function leerPonderaciones(texto) {
	var lista = [], re = /([^\n%;•|]*?)[\s:=\-–(]*(\d{1,3}(?:[.,]\d+)?)\s*%\)?/g, m;
	while ((m = re.exec(texto))) {
		var n = m[1].replace(/^[\s,.:;)\-–•*]+|[\s,:;(\-–]+$/g, "").replace(/^y /i, "").slice(-40), p = parseFloat(m[2].replace(",", "."));
		if (p > 0 && p <= 100) lista.push({ n: n || "Evaluación " + (lista.length + 1), p: p, v: null });
	}
	return lista;
}

function dibujarCalculadoras() {
	var cont = d3.select("#calculadoras").html("");
	Object.keys(all_ramos).filter(function(k) { return all_ramos[k].isCursando() && all_ramos[k].creditos; }).forEach(function(k) {
		var r = all_ramos[k], p = parcialesDe(k);
		var t = cont.append("section").attr("class", "calc").style("--c", r.color).attr("aria-label", r.nombre);
		var cab = t.append("div").attr("class", "calc-cab");
		cab.append("h3").text(nombreCorto(r.nombre));
		var meta = cab.append("label").text("Quiero un");
		campoNota(meta, p.meta, "Nota que quiero en " + r.nombre, "meta-" + k, function(v) { if (v !== null) { p.meta = v; cambio(); } });
		var res = t.append("p").attr("class", "calc-res").attr("aria-live", "polite");
		var cierre = t.append("div").attr("class", "calc-cierre");
		var tabla = t.append("div").attr("class", "calc-tabla");
		p.e.forEach(function(x, i) {
			var f = tabla.append("div").attr("class", "calc-fila");
			f.append("input").attr("type", "text").attr("class", "calc-nombre").attr("maxlength", 40).attr("aria-label", "Evaluación " + (i + 1)).attr("data-foco", "eval-n-" + k + i)
				.property("value", x.n).on("input", function() { x.n = this.value; guardarNotas(); });
			var pct = f.append("label").attr("class", "calc-pct");
			pct.append("input").attr("type", "text").attr("inputmode", "decimal").attr("maxlength", 5).attr("placeholder", "0").attr("data-foco", "eval-p-" + k + i)
				.attr("aria-label", "Cuánto vale " + x.n + ", en porcentaje").property("value", x.p ? String(x.p).replace(".", ",") : "")
				.on("input", function() {
					var v = parseFloat(this.value.replace(",", "."));
					x.p = v > 0 && v <= 100 ? v : null;
					cambio();
				});
			pct.append("span").text("%");
			campoNota(f, x.v, "Nota de " + x.n, "eval-v-" + k + i, function(v) { x.v = v; cambio(); });
			f.append("button").attr("type", "button").attr("class", "nota-repetir").attr("aria-label", "Quitar " + x.n).text("×")
				.on("click", function() { p.e.splice(i, 1); cambioEnNotas(); });
		});
		var pie = t.append("div").attr("class", "calc-pie");
		pie.append("button").attr("type", "button").attr("class", "enlace").attr("data-foco", "eval-mas-" + k).text("Agregar evaluación")
			.on("click", function() { p.e.push({ n: "Evaluación " + (p.e.length + 1), p: null, v: null }); cambioEnNotas(); });
		var det = t.append("details").attr("class", "calc-pegar");
		det.append("summary").text("Pegar las ponderaciones del programa");
		var area = det.append("textarea").attr("rows", 3).attr("placeholder", "Prueba 1 25%, Prueba 2 25%, Controles 20%, Examen 30%").attr("aria-label", "Ponderaciones de " + r.nombre);
		det.append("button").attr("type", "button").attr("class", "vidrio-btn").text("Usar").on("click", function() {
			var l = leerPonderaciones(area.node().value);
			if (!l.length) return mostrarMensaje("No encontramos porcentajes en ese texto.");
			conDeshacer(function() {
				p.e = l;
				cambioEnNotas();
				var total = l.reduce(function(s, x) { return s + x.p; }, 0);
				return "Pusimos " + l.length + " evaluaciones de " + nombreCorto(r.nombre) + (Math.abs(total - 100) > 0.5 ? ". Suman " + conComa(total, 0) + " %, revísalas." : ".");
			});
		});

		function mostrar() {
			var c = comoVa(k), meta = conComa(p.meta), n = c.necesitas;
			var final = Math.round(c.llevas / 10 + 1e-6) / 10;
			res.attr("class", "calc-res" + (c.puesto && (n === null ? final < 4 : n > 7) ? " mal" : c.puesto && (n === null || n <= 1) ? " bien" : ""));
			res.text(c.total > 100.5 ? "Tus ponderaciones suman " + conComa(c.total, 0) + " %. Deberían sumar 100 %."
				: !c.puesto ? "Escribe cuánto vale cada evaluación y las notas que ya tengas."
				: n === null || c.falta < 0.01 ? "Terminas con " + conComa(final) + "."
				: n > 7 ? "Para un " + meta + " ya no alcanza. Con un 7 en lo que queda llegas a " + conComa(Math.floor((c.llevas + 7 * c.falta) / 10 + 1e-6) / 10) + "."
				: n <= 1 ? "Ya tienes asegurado el " + meta + "."
				: "Necesitas " + conComa(Math.ceil(n * 10 - 1e-6) / 10) + " en el " + conComa(c.falta, c.falta % 1 ? 1 : 0) + " % que falta para terminar con " + meta + ".");
			cierre.html("");
			if (c.falta < 0.01 && c.total < 100.5) cierre.append("button").attr("type", "button").attr("class", "vidrio-btn primario").attr("data-foco", "cerrar-" + k)
				.text(final >= 4 ? "Aprobar con " + conComa(final) : "Guardar el " + conComa(final) + " en mi promedio")
				.on("click", function() { cerrarRamo(r, final); });
		}
		function cambio() { guardarNotas(); mostrar(); }
		mostrar();
	});
}

// Pasa la nota final al promedio y deja el ramo aprobado (o pendiente, si lo reprobó)
function cerrarRamo(r, final) {
	conDeshacer(function() {
		notas.finales[r.sigla] = [final].concat(notas.finales[r.sigla] || []);
		delete notas.parciales[r.sigla];
		if (final >= 4) r.approveRamo(true); else r.setCursando(false, true);
		guardarNotas();
		actualizar();
		return nombreCorto(r.nombre) + (final >= 4 ? " aprobado" : " reprobado") + " con " + conComa(final) + ". Ya está en tu promedio.";
	});
}

/* ---------- traer notas desde un Excel o un texto pegado ---------- */

function filasDeTexto(texto) {
	return texto.split(/\r?\n/).map(function(l) {
		if (/\t|;/.test(l)) return l.split(/\t|;/);
		if ((l.match(/,/g) || []).length >= 2 && !/\d,\d(\s|$)/.test(l)) return l.split(",");
		return l.split(/\s{2,}/);
	});
}

// Busca en cada fila una sigla y una nota. Devuelve [{ s, n, c, v }] en el orden en que aparecen.
function notasDeFilas(filas) {
	var col = {}, lista = [];
	filas.forEach(function(f) {
		f = f.map(function(x) { return String(x === undefined || x === null ? "" : x).replace(/^"|"$/g, "").trim(); });
		var m = f.join("\t").toUpperCase().match(/(?:^|[^A-Z0-9])([A-Z]{3})[\s-]?(\d{3}[0-9A-Z]?)(?![0-9A-Z])/);
		if (!m) { // ¿es el encabezado?
			f.forEach(function(x, i) {
				var t = normalizar(x);
				if (/^(nota|calificacion)/.test(t) && col.nota === undefined) col.nota = i;
				else if (/^cred/.test(t)) col.cr = i;
				else if (/^(nombre|asignatura|curso|ramo)/.test(t)) col.nombre = i;
			});
			return;
		}
		var sigla = m[1] + m[2], v = null;
		if (col.nota !== undefined) v = leerNota(f[col.nota]);
		if (v === null) {
			var d = f.join(" ").match(/(?:^|\s)([1-7][.,]\d{1,2})(?=\s|$)/);
			if (d) v = leerNota(d[1]);
		}
		if (v === null) return;
		var cr = col.cr !== undefined ? parseInt(f[col.cr], 10) : NaN;
		var nombre = col.nombre !== undefined && !/^[A-Z]{3}[\s-]?\d{3}/i.test(f[col.nombre] || "") ? f[col.nombre]
			: f.filter(function(x) { return /[a-záéíóú]{3}/i.test(x) && !/\d{3}/.test(x); }).sort(function(a, b) { return b.length - a.length; })[0];
		lista.push({ s: sigla, n: (nombre || sigla).slice(0, 60), c: cr > 0 && cr <= 60 ? cr : null, v: v });
	});
	return lista;
}

function mostrarHallazgo(lista, error) {
	var caja = d3.select("#hallazgo-notas").html("");
	if (!lista.length) return caja.append("p").attr("class", "curso-nota").text(error || "No encontramos notas. Cada fila debe traer la sigla del ramo y la nota.");
	caja.append("p").append("strong").text(lista.length === 1 ? "Encontramos 1 nota:" : "Encontramos " + lista.length + " notas:");
	var ul = caja.append("ul").attr("class", "hallazgo");
	lista.forEach(function(x) {
		var li = ul.append("li");
		li.append("span").text(x.s + " " + (all_ramos[x.s] ? nombreCorto(all_ramos[x.s].nombre) : ofgs[x.s] ? ofgs[x.s].n : x.n === x.s ? "" : x.n));
		li.append("strong").attr("class", x.v < 4 ? "roja" : null).text(conComa(x.v));
	});
	caja.append("button").attr("type", "button").attr("class", "vidrio-btn primario").text("Usar estas notas").on("click", function() { usarNotas(lista); });
}

function usarNotas(lista) {
	conDeshacer(function() {
		var porSigla = {}, orden = [], aprobadosAntes = APPROVED.length;
		lista.forEach(function(x) {
			if (!porSigla[x.s]) { porSigla[x.s] = []; orden.push(x.s); }
			porSigla[x.s].push(x);
		});
		orden.forEach(function(s) {
			var xs = porSigla[s], ofg = ofgs[s], lugar = all_ramos[s] ? s : null;
			var cr = xs[0].c || creditosDe(s) || 10;
			// un teológico u OFG de 10 créditos ocupa su espacio en la malla
			if (!lugar && /^TTF/.test(s) && !notas.finales.TTF) lugar = "TTF";
			if (!lugar && ofg && cr === 10 && AREAS_LIBRES.indexOf(ofg.area) !== -1) {
				var libres = Object.keys(all_ramos).filter(esEspacioFG);
				lugar = libres.filter(function(k) { return estado.areasFG[k] === ofg.area; })[0] ||
					libres.filter(function(k) { return !estado.areasFG[k] && !notas.finales[k]; })[0] || null;
				if (lugar && notas.finales[lugar]) lugar = null;
				if (lugar) estado.areasFG[lugar] = ofg.area;
			}
			if (lugar && !creditosDe(lugar)) return; // exámenes y otros requisitos sin créditos
			if (!lugar) {
				xs.forEach(function(x, i) {
					var id = "x" + s + "-" + i;
					notas.otros = notas.otros.filter(function(o) { return o.id !== id; });
					notas.otros.push({ id: id, n: ofg ? ofg.n : x.n, c: cr, v: x.v });
				});
				return;
			}
			// primero la vez en que lo aprobó, después las anteriores
			var vs = xs.map(function(x) { return x.v; }).sort(function(a, b) { return (b >= 4) - (a >= 4); });
			notas.finales[lugar] = vs;
			if (vs[0] >= 4 && !all_ramos[lugar].isApproved()) all_ramos[lugar].approveRamo(true);
		});
		document.getElementById("texto-notas").value = "";
		d3.select("#hallazgo-notas").html("");
		document.getElementById("traer-notas").open = false;
		guardarNotas();
		var nuevos = APPROVED.length - aprobadosAntes;
		actualizar();
		dibujarMalla();
		return "Listo, " + (lista.length === 1 ? "1 nota" : lista.length + " notas") + " en tu promedio." + (nuevos > 0 ? " También marcamos " + (nuevos === 1 ? "1 ramo como aprobado." : nuevos + " ramos como aprobados.") : "");
	});
}

/* ---------- lectura de archivos ---------- */

function leerPlanilla(archivo) {
	return archivo.arrayBuffer().then(function(buf) {
		var b = new Uint8Array(buf);
		if (b[0] === 0x50 && b[1] === 0x4b) return leerXlsx(buf);
		var texto = new TextDecoder("utf-8").decode(b);
		if (texto.indexOf("\ufffd") !== -1) texto = new TextDecoder("windows-1252").decode(b);
		if (/<t[rd][\s>]/i.test(texto)) { // los portales suelen bajar una tabla web con nombre de Excel
			var doc = new DOMParser().parseFromString(texto, "text/html");
			return Array.from(doc.querySelectorAll("tr")).map(function(tr) {
				return Array.from(tr.children).map(function(td) { return td.textContent.trim(); });
			});
		}
		return filasDeTexto(texto);
	});
}

// Un .xlsx es un zip con XML adentro: basta con las hojas y la lista de textos
function leerXlsx(buf) {
	var v = new DataView(buf), b = new Uint8Array(buf), fin = buf.byteLength - 22, archivos = {};
	while (fin >= 0 && v.getUint32(fin, true) !== 0x06054b50) fin--;
	if (fin < 0) return Promise.reject(new Error("zip"));
	for (var i = 0, p = v.getUint32(fin + 16, true), n = v.getUint16(fin + 10, true); i < n; i++) {
		var largo = v.getUint16(p + 28, true), nombre = new TextDecoder().decode(b.subarray(p + 46, p + 46 + largo));
		archivos[nombre] = { metodo: v.getUint16(p + 10, true), peso: v.getUint32(p + 20, true), desde: v.getUint32(p + 42, true) };
		p += 46 + largo + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
	}
	function xml(nombre) {
		var a = archivos[nombre];
		if (!a) return Promise.resolve(null);
		var ini = a.desde + 30 + v.getUint16(a.desde + 26, true) + v.getUint16(a.desde + 28, true), datos = b.slice(ini, ini + a.peso);
		var texto = a.metodo ? new Response(new Blob([datos]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text()
			: Promise.resolve(new TextDecoder().decode(datos));
		return texto.then(function(t) { return new DOMParser().parseFromString(t, "application/xml"); });
	}
	function textoDe(nodo) { return Array.from(nodo.getElementsByTagName("t")).map(function(t) { return t.textContent; }).join(""); }
	var hojas = Object.keys(archivos).filter(function(k) { return /^xl\/worksheets\/[^\/]+\.xml$/.test(k); }).sort();
	return Promise.all([xml("xl/sharedStrings.xml")].concat(hojas.map(xml))).then(function(docs) {
		var textos = docs[0] ? Array.from(docs[0].getElementsByTagName("si")).map(textoDe) : [], filas = [];
		docs.slice(1).forEach(function(d) {
			Array.from(d.getElementsByTagName("row")).forEach(function(row) {
				var fila = [];
				Array.from(row.getElementsByTagName("c")).forEach(function(c, i) {
					var letras = (c.getAttribute("r") || "").replace(/\d/g, "");
					var j = letras ? letras.split("").reduce(function(t, l) { return t * 26 + l.charCodeAt(0) - 64; }, 0) - 1 : i;
					var val = c.getElementsByTagName("v")[0], t = c.getAttribute("t");
					var texto = t === "inlineStr" ? textoDe(c) : val ? (t === "s" ? textos[+val.textContent] : val.textContent) : "";
					// 5.6 puede venir guardado como 5.5999999999999996
					if (!t && /\.\d{6,}/.test(texto)) texto = String(Math.round(parseFloat(texto) * 100) / 100);
					fila[j] = texto;
				});
				filas.push(Array.from(fila));
			});
		});
		return filas;
	});
}
