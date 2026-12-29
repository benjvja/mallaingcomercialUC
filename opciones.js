/*
 * Opciones A, B y C para el día de la inscripción: si en Banner se acaba el cupo de una, se pasa a la siguiente.
 * Cada opción es un horario completo, y `horario` es siempre la que se está editando.
 * Los ramos van en el orden en que se van a inscribir.
 */
var LETRAS = ["A", "B", "C"];
var opciones = { activa: "A", lista: { A: horario, B: { elegidos: [], otros: [] }, C: { elegidos: [], otros: [] } } };
// NRC por sección ("EAA2210-1") que escribió o pegó el alumno, para los ramos que no lo traen.
// Los de la Facultad vienen en oferta.js (campo "nrc" de la sección, sacado de Buscacursos) y se usan esos.
var nrcs = {};

function guardarOpciones() { storageSet("malla_opciones", JSON.stringify(opciones)); }

function leerOpciones() {
	var g = leerJSON("malla_opciones", null);
	if (g && g.lista && g.lista[g.activa]) {
		opciones = g;
	} else { // horario guardado antes de que existieran las opciones
		opciones.lista.A = { elegidos: leerJSON("malla_horario", []), otros: leerJSON("malla_horario_otros", []) };
	}
	var fuera = {}; // OFG guardados que ya no se dictan
	LETRAS.forEach(function(l) {
		var o = opciones.lista[l] = opciones.lista[l] || { elegidos: [], otros: [] };
		o.elegidos = o.elegidos.filter(function(e) { return seccion(e.s, e.n); });
		// los OFG se leen de nuevo del catálogo: al cambiar de semestre cambian su horario y su NRC
		o.otros = o.otros.map(function(x) {
			if (!x.ofg) return x;
			var c = ofgs[x.ofg.s];
			if (!c) fuera[x.nombre] = true;
			return c && (ramoOfg(x.ofg.s, x.ofg.n) || ramoOfg(x.ofg.s, c.s[0].n));
		}).filter(Boolean);
	});
	fuera = Object.keys(fuera);
	if (fuera.length) {
		guardarOpciones();
		mostrarMensaje("Sacamos de tus opciones " + fuera.join(", ") + ": no " + (fuera.length === 1 ? "aparece" : "aparecen") + " en los OFG de " + OFG.periodo + ".");
	}
	horario = opciones.lista[opciones.activa];
	nrcs = leerJSON("malla_nrc", {});
}

function tieneRamos(l) { return opciones.lista[l].elegidos.length + opciones.lista[l].otros.length > 0; }

function elegirOpcion(l) {
	opciones.activa = l;
	horario = opciones.lista[l];
	mesElegido = null;
	dibujarHorario();
}

function copiarOpcion(de, a) {
	conDeshacer(function() {
		opciones.lista[a] = JSON.parse(JSON.stringify(opciones.lista[de]));
		elegirOpcion(a);
		return "Copiamos la opción " + de + " en la " + a + ". Ahora cambia los ramos o secciones que se podrían llenar.";
	});
}

/* ---------- NRC y orden ---------- */

function claveNrc(r) { return r.ofg ? r.ofg.s + "-" + r.ofg.n : r.otro ? r.id : r.sigla + "-" + r.sec.n; }
function nrcDe(r) { return r.sec.nrc || nrcs[claveNrc(r)] || ""; }

// Lista única con el orden de inscripción (los ramos de otra facultad van mezclados)
function ramosEnOrden(l) {
	var o = opciones.lista[l], orden = o.orden || [];
	function lugar(r) { var i = orden.indexOf(r.id); return i < 0 ? 99 : i; }
	return ramosDelHorario(o).map(function(r, i) { return { r: r, i: i }; })
		.sort(function(a, b) { return lugar(a.r) - lugar(b.r) || a.i - b.i; })
		.map(function(x) { return x.r; });
}

function subirRamo(l, i) {
	var ids = ramosEnOrden(l).map(function(r) { return r.id; });
	ids.splice(i - 1, 0, ids.splice(i, 1)[0]);
	opciones.lista[l].orden = ids;
	guardarOpciones();
	dibujarOpciones();
}

// Opciones anteriores que usan la misma sección: si se llenó ahí, acá tampoco va a haber cupo
function repetidaEn(r, l) {
	return LETRAS.slice(0, LETRAS.indexOf(l)).filter(function(otra) {
		return ramosDelHorario(opciones.lista[otra]).some(function(x) { return claveNrc(x) === claveNrc(r); });
	});
}

function copiarNrcs(l) {
	var ramos = ramosEnOrden(l), con = ramos.filter(nrcDe);
	if (!con.length) return mostrarMensaje("Primero escribe los NRC de la opción " + l + ". Aparecen en Buscacursos.");
	var faltan = ramos.length - con.length;
	var listo = function() {
		mostrarMensaje("Copiamos " + (con.length === 1 ? "1 NRC" : con.length + " NRC") + " de la opción " + l + "." +
			(faltan ? (faltan === 1 ? " Falta 1." : " Faltan " + faltan + ".") : ""));
	};
	var error = function() { mostrarMensaje("No se pudo copiar. Los NRC son " + con.map(nrcDe).join(", ") + "."); };
	if (!navigator.clipboard) return error();
	navigator.clipboard.writeText(con.map(nrcDe).join("\n")).then(listo, error);
}

/* ---------- dibujo ---------- */

function dibujarPestanas() {
	var cont = d3.select("#opciones-pestanas").html("");
	LETRAS.forEach(function(l) {
		var n = opciones.lista[l].elegidos.length + opciones.lista[l].otros.length;
		var b = cont.append("button").attr("type", "button").attr("data-foco", "opcion-" + l).attr("data-opcion", l)
			.attr("class", l === opciones.activa ? "activo" : null).attr("aria-pressed", l === opciones.activa)
			.attr("aria-label", "Opción " + l + ", " + (n ? n + (n === 1 ? " ramo" : " ramos") : "vacía"))
			.on("click", function() { elegirOpcion(l); });
		b.append("span").text("Opción " + l);
		if (n) b.append("b").text(n);
	});
}

function dibujarOpciones() { conservarFoco(function() { dibujarPestanas(); dibujarTarjetasOpciones(); }); }

function dibujarTarjetasOpciones() {
	var alguna = LETRAS.filter(tieneRamos);
	d3.select("#panel-opciones").style("display", alguna.length ? null : "none");
	var cont = d3.select("#opciones").html("");
	LETRAS.forEach(function(l) {
		var activa = l === opciones.activa, ramos = ramosEnOrden(l);
		var t = cont.append("section").attr("class", "opcion" + (activa ? " activa" : "") + (ramos.length ? "" : " opcion-vacia")).attr("aria-label", "Opción " + l);
		var cab = t.append("div").attr("class", "opcion-cab");
		cab.append("span").attr("class", "opcion-letra").text(l);
		var tit = cab.append("div");
		tit.append("h3").text("Opción " + l);
		if (!ramos.length) {
			tit.append("p").text("Vacía");
			var origen = alguna.filter(function(x) { return x !== l; })[0];
			t.append("p").attr("class", "opcion-ayuda").text("Tu plan de respaldo por si se acaban los cupos.");
			if (origen) t.append("button").attr("type", "button").attr("class", "vidrio-btn primario").attr("data-foco", "copiar-" + l)
				.text("Partir de la opción " + origen).on("click", function() { copiarOpcion(origen, l); });
			if (!activa) t.append("button").attr("type", "button").attr("class", "vidrio-btn").attr("data-foco", "editar-" + l)
				.text("Armar desde cero").on("click", function() { elegirOpcion(l); irA(document.getElementById("vista-horario")); });
			return;
		}
		var cr = ramos.reduce(function(s, r) { return s + r.creditos; }, 0);
		var graves = todosLosTopes(ramos).filter(function(x) { return x.nivel === "grave"; }).length;
		tit.append("p").text(ramos.length + (ramos.length === 1 ? " ramo" : " ramos") + " · " + cr + " créditos");
		if (ramos.length > 1) cab.append("span").attr("class", "chip " + (graves ? "chip-mal" : "chip-ok"))
			.text(graves ? graves + (graves === 1 ? " tope" : " topes") : "Sin topes");

		var ol = t.append("ol").attr("class", "opcion-ramos");
		ramos.forEach(function(r, i) {
			var li = ol.append("li").style("--c", r.color);
			var subir = li.append("button").attr("type", "button").attr("class", "opcion-subir").attr("data-foco", "subir-" + l + "-" + r.id)
				.attr("title", i ? "Inscribir antes" : null)
				.attr("aria-label", i ? "Inscribir " + r.nombre + " antes" : r.nombre + " va primero").property("disabled", !i)
				.on("click", function() { subirRamo(l, i); });
			subir.append("span").text(i + 1);
			var info = li.append("div").attr("class", "opcion-info");
			info.append("strong").text(nombreCorto(r.nombre));
			info.append("span").text(r.otro && !r.ofg ? bloquesTexto(r.sec.h) : detalleRamo(r) + (r.sec.p ? " · " + r.sec.p : ""));
			var rep = repetidaEn(r, l);
			if (rep.length) info.append("em").text("Misma sección que en " + rep.join(" y "));
			var campo = li.append("label").attr("class", "opcion-nrc");
			campo.append("span").text("NRC");
			var clave = claveNrc(r);
			campo.append("input").attr("type", "text").attr("inputmode", "numeric").attr("maxlength", 6).attr("autocomplete", "off")
				.attr("placeholder", "-----").attr("data-nrc", clave).attr("data-foco", "nrc-" + l + "-" + clave)
				.attr("aria-label", "NRC de " + r.nombre + (r.ofg ? ", sección " + r.ofg.n : r.otro ? "" : ", sección " + r.sec.n))
				.property("value", nrcDe(r)).property("readOnly", !!r.sec.nrc)
				.on("focus", function() { if (this.readOnly) this.select(); })
				.on("input", function() {
					var campoActual = this, v = this.value.replace(/\D/g, "");
					this.value = v;
					if (v) nrcs[clave] = v; else delete nrcs[clave];
					storageSet("malla_nrc", JSON.stringify(nrcs));
					// la misma sección en otra opción tiene el mismo NRC
					document.querySelectorAll("[data-nrc]").forEach(function(x) {
						if (x !== campoActual && x.getAttribute("data-nrc") === clave) x.value = v;
					});
				});
		});
		var pie = t.append("div").attr("class", "opcion-pie");
		if (activa) pie.append("span").attr("class", "opcion-editando").text("La estás editando");
		else pie.append("button").attr("type", "button").attr("class", "vidrio-btn").attr("data-foco", "editar-" + l).text("Ver y editar")
			.on("click", function() { elegirOpcion(l); irA(document.getElementById("vista-horario")); });
		pie.append("button").attr("type", "button").attr("class", "vidrio-btn").attr("data-foco", "nrcs-" + l).text("Copiar NRC")
			.on("click", function() { copiarNrcs(l); });
	});
}
