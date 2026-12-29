/*
 * Cada ramo es un bloque de la malla. El relieve dice en qué está:
 * hundido = te faltan requisitos, levantado = lo puedes tomar, con color = aprobado.
 */

var APPROVED = [];

// Se llama cada vez que cambia el estado de un ramo (lo define canvas.js)
var onRamosChange = function() {};

// Devuelve el ramo (dentro de all_ramos) que representa un prerrequisito.
// Un prerrequisito puede ser una sigla o una lista de alternativas ("cualquiera de").
function resolverPrer(p) {
	var opciones = Array.isArray(p) ? p : [p];
	for (var i = 0; i < opciones.length; i++) {
		if (all_ramos[opciones[i]]) return all_ramos[opciones[i]];
	}
	return null;
}

// Como se les dice a los ramos en los espacios chicos
var ABREVIATURAS = [
	[/^Probabilidad y Estadística$/, "Proba"],
	[/^Introducción (a la|al) /, "Intro. "],
	[/^Fundamentos de /, ""],
	[/^Análisis Económico: La Experiencia Chilena$/, "Exp. Chilena"],
	[/^Aplic\. Mat\. para Economía y Negocios$/, "Aplic. Mat."],
	[/^Estrategia de la Organización$/, "Organización"],
	[/^Comportamiento Organizacional$/, "Comp. Organiz."],
	[/^Dirección de Empresas y Estrategia$/, "Dir. Empresas"],
	[/^Dirección de Personas$/, "Personas"],
	[/^Teoría Financiera$/, "T. Financiera"],
	[/^Ética, Economía y Empresa$/, "Ética"],
	[/^Empresa y Legislación$/, "Legislación"],
	[/^Microeconometría Aplicada$/, "Microeconometría"],
	[/^Dirección Financiera$/, "Dir. Financiera"],
	[/^Estrategia Competitiva$/, "Competitiva"],
	[/^Micro ó Macro-econometría.*$/, "Econometría Aplic."],
	[/Microeconomía/, "Micro"],
	[/Macroeconomía/, "Macro"],
	[/^Contabilidad de Costos$/, "Costos"],
	[/Contabilidad/, "Conta"],
	[/Inferencia Estadística/, "Inferencia"],
	[/Formación General/, "FG"],
	[/^Curso de (inglés|salida) /, ""],
	[/^English Placement Test.*$/, "Diagnóstico"],
	[/^English Test.*$/, "TOEIC"]
];
function nombreCorto(nombre) {
	return ABREVIATURAS.reduce(function(n, a) { return n.replace(a[0], a[1]); }, nombre);
}

// Espacios sin sigla oficial (formación general, optativos)
function esEspacio(sigla) { return /^(FG|OPM|OPT)/.test(sigla); }

function siglasAprobadas() {
	return new Set(APPROVED.map(function(r) { return r.sigla; }));
}

function Ramo(nombre, sigla, creditos, sector, prer, id, colorBySector, coreq) {
	this.nombre = nombre;
	this.sigla = sigla;
	this.creditos = creditos;
	this.sector = sector;
	this.prer = prer || [];
	this.coreq = coreq || [];
	this.id = id;
	this.color = (colorBySector[sector] || ["#8e8e93"])[0];
	this.reqFn = null;   // función opcional que reemplaza la revisión de prerrequisitos
	this.cerrado = "";   // test de inglés que ya no está pendiente: "Reprobado" o "No hace falta"
	this.reqTexto = "";  // texto de requisitos para mostrar (cursos de minor)
	var approved = false;
	var cursando = false;
	var disponible = false;
	var bloqueado = false;
	var aviso = false;
	var plan = "";
	var self = this;
	var ramo = d3.select(null); // vacío hasta que se dibuja (en "Mi plan" los aprobados no se dibujan)

	this.draw = function(columna) {
		ramo = columna.append("button")
			.attr("type", "button")
			.attr("class", "ramo")
			.attr("data-sigla", self.sigla)
			.attr("tabindex", -1)
			.style("--c", self.color);
		var arriba = ramo.append("span").attr("class", "ramo-arriba");
		arriba.append("span").text(estado.areasFG[self.sigla] ? "OFG" : esEspacio(self.sigla) ? "" : self.sigla);
		arriba.append("span").attr("class", "ramo-icono").attr("aria-hidden", "true");
		ramo.append("span").attr("class", "ramo-nombre").text(self.nombre);
		var abajo = ramo.append("span").attr("class", "ramo-abajo");
		abajo.append("span").attr("class", "ramo-nota");
		abajo.append("span").attr("class", "ramo-cr").text(self.creditos + " cr");
		ramo.on("click", function() { clickRamo(self); });
	};

	this.nodo = function() { return ramo.node(); };

	// Nombres de los requisitos que faltan
	this.faltantes = function(hechos) {
		hechos = hechos || siglasAprobadas();
		if (self.reqFn) return self.reqFn.falta(hechos).map(function(s) { return all_ramos[s] ? all_ramos[s].nombre : s; });
		return self.prer.filter(function(p) {
			var opciones = Array.isArray(p) ? p : [p];
			return opciones.some(function(s) { return all_ramos[s]; }) &&
				!opciones.some(function(s) { return hechos.has(s); });
		}).map(function(p) { return resolverPrer(p).nombre; });
	};

	// Pone la tarjeta al día con el estado del ramo
	this.pintar = function() {
		if (!ramo.node()) return;
		var faltan = bloqueado ? self.faltantes() : [];
		var enPlan = estado.vista === "plan";
		var nota = "", voz = "";
		if (aviso) {
			nota = "Antes de tiempo";
			voz = "planificado antes de cumplir sus requisitos";
		} else if (approved) {
			voz = "aprobado";
		} else if (self.cerrado) {
			nota = self.cerrado;
			voz = nota.toLowerCase();
		} else if (cursando) {
			nota = enPlan ? "" : "Cursando";
			voz = "cursando";
		} else if (plan) {
			nota = plan;
			voz = "planificado para " + plan;
		} else if (bloqueado && !enPlan) {
			nota = "Falta " + nombreCorto(faltan[0]) + (faltan.length > 1 ? " +" + (faltan.length - 1) : "");
			voz = "bloqueado, falta " + faltan.join(", ");
		} else if (estado.ingles.r.indexOf(self.sigla) !== -1) {
			nota = "Por repetir";
			voz = "reprobado, por repetir";
		} else if (!enPlan) {
			voz = "lo puedes tomar";
		}
		ramo.classed("aprobado", approved)
			.classed("cursando", cursando)
			.classed("bloqueado", bloqueado && !enPlan)
			.classed("cerrado", !!self.cerrado)
			.classed("con-aviso", aviso)
			.classed("con-plan", !!plan)
			.attr("aria-pressed", modoClick === "cursando" ? cursando : approved)
			.attr("aria-label", self.nombre + ", " + self.creditos + " créditos" + (voz ? ", " + voz : ""));
		ramo.select(".ramo-nota").text(nota);
	};

	this.setCursando = function(valor, silencioso) {
		cursando = !!valor;
		if (!silencioso) onRamosChange();
	};

	this.setAviso = function(valor) { aviso = !!valor; };

	this.setPlanLabel = function(texto) { plan = texto || ""; };

	this.isCursando = function() { return cursando; };

	this.isDisponible = function() { return disponible; };

	this.isBloqueado = function() { return bloqueado; };

	this.approveRamo = function(silencioso) {
		cursando = false;
		if (!approved) {
			APPROVED.push(self);
		} else {
			var i = APPROVED.indexOf(self);
			if (i > -1) APPROVED.splice(i, 1);
		}
		approved = !approved;
		if (!silencioso) onRamosChange();
	};

	this.verifyPrer = function() {
		var cumple = cumplePrer(self, siglasAprobadas());
		bloqueado = !cumple && !approved && !cursando && !self.cerrado;
		disponible = cumple && !approved && !cursando && !self.cerrado;
	};

	this.isApproved = function() { return approved; };
}
