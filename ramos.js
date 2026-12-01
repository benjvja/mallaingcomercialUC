var APPROVED = [];

// Se llama cada vez que cambia el estado de un ramo (lo define canvas.js)
var onRamosChange = function() {};

var TINTA = "#1d1d1f";      // texto principal
var TINTA_SUAVE = "#6e6e73"; // texto secundario
var VERDE = "#28a745";
var AZUL = "#0a7aff";
var ROJO = "#e5483b";
var MORADO = "#7c4dff";

// Devuelve el ramo (dentro de all_ramos) que representa un prerrequisito.
// Un prerrequisito puede ser una sigla o una lista de alternativas ("cualquiera de").
function resolverPrer(p) {
	var opciones = Array.isArray(p) ? p : [p];
	for (var i = 0; i < opciones.length; i++) {
		if (all_ramos[opciones[i]]) return all_ramos[opciones[i]];
	}
	return null;
}

function Ramo(nombre, sigla, creditos, sector, prer, id, colorBySector, coreq) {
	this.nombre = nombre;
	this.sigla = sigla;
	this.creditos = creditos;
	this.sector = sector;
	this.prer = prer || [];
	this.coreq = coreq || [];
	this.id = id;
	this.reqFn = null;   // función opcional que reemplaza la revisión de prerrequisitos
	this.reqTexto = "";  // texto de requisitos para mostrar (cursos de minor)
	var approved = false;
	var cursando = false;
	var disponible = false;
	var self = this;
	var ramo = d3.select(null); // vacío hasta que se dibuja (en "Mi plan" los aprobados no se dibujan)

	function colorDe(sector) {
		return (colorBySector[sector] || ["#8e8e93"])[0];
	}

	this.draw = function(canvas, posX, posY, scaleX, scaleY) {
		ramo = canvas.append('g')
			.attr('id', self.sigla)
			.attr('class', 'ramo')
			.style('cursor', 'pointer');
		var w = 120 * scaleX,
			h = 100 * scaleY,
			radio = 12,
			acento = colorDe(sector),
			esSlot = /^(FG|OPM|OPT)/.test(self.sigla);

		function tarjeta(clase) {
			return ramo.append("rect")
				.attr("class", clase || null)
				.attr("x", posX).attr("y", posY)
				.attr("width", w).attr("height", h)
				.attr("rx", radio);
		}

		// base clara + tinte del área + franja de color
		tarjeta("base")
			.attr("fill", "#ffffff")
			.attr("fill-opacity", 0.9)
			.attr("stroke", "rgba(0,0,0,0.07)")
			.attr("filter", "url(#sombra-ramo)");
		tarjeta().attr("fill", acento).attr("fill-opacity", 0.13);
		ramo.append("rect")
			.attr("x", posX + 5).attr("y", posY + 12)
			.attr("width", 3.5).attr("height", h - 24)
			.attr("rx", 1.75)
			.attr("fill", acento);
		// brillo superior (efecto vidrio)
		ramo.append("rect")
			.attr("x", posX + 1).attr("y", posY + 1)
			.attr("width", w - 2).attr("height", h * 0.45)
			.attr("rx", radio - 1)
			.attr("fill", "url(#brillo-ramo)")
			.attr("pointer-events", "none");

		// sigla
		ramo.append("text")
			.attr("x", posX + 14)
			.attr("y", posY + 17)
			.text(esSlot ? "" : self.sigla)
			.attr("font-size", 10)
			.attr("font-weight", 600)
			.attr("letter-spacing", "0.02em")
			.attr("fill", TINTA_SUAVE);

		// número del ramo (o check si está aprobado)
		var badge = ramo.append("g").attr("class", "badge").attr("pointer-events", "none");
		badge.append("circle")
			.attr("class", "badge-fondo")
			.attr("cx", posX + w - 14).attr("cy", posY + 13)
			.attr("r", 8.5)
			.attr("fill", "rgba(0,0,0,0.06)");
		badge.append("text")
			.attr("class", "badge-num")
			.attr("x", posX + w - 14).attr("y", posY + 16.5)
			.attr("text-anchor", "middle")
			.attr("font-size", 9.5)
			.attr("font-weight", 600)
			.attr("fill", TINTA_SUAVE)
			.text(self.id);
		badge.append("path")
			.attr("class", "badge-check")
			.attr("d", "M" + (posX + w - 18) + "," + (posY + 13) + " l3,3 l5.5,-6")
			.attr("fill", "none")
			.attr("stroke", "white")
			.attr("stroke-width", 2)
			.attr("stroke-linecap", "round")
			.attr("stroke-linejoin", "round")
			.attr("opacity", 0);

		// nombre
		ramo.append("text")
			.attr("x", posX + w / 2 + 3)
			.attr("y", posY + h / 2 + 1)
			.text(self.nombre)
			.attr("class", "ramo-label")
			.attr("fill", TINTA)
			.attr("font-size", 12.5)
			.attr("font-weight", 600)
			.attr("text-anchor", "middle")
			.attr("dy", 0);

		// créditos
		ramo.append("text")
			.attr("x", posX + w - 9)
			.attr("y", posY + h - 9)
			.attr("text-anchor", "end")
			.attr("font-size", 10)
			.attr("font-weight", 600)
			.attr("fill", TINTA_SUAVE)
			.text(self.creditos + " cr");

		// círculos de prerrequisitos (relleno) y correquisitos (borde punteado)
		var c_x = 0, r = 8, cy = posY + h - 13;
		function circulo(p, esCoreq) {
			var req = resolverPrer(p);
			if (!req) return;
			var cx = posX + 14 + r + c_x - 4;
			var color = colorDe(req.sector);
			ramo.append("circle")
				.attr('cx', cx).attr('cy', cy).attr('r', r)
				.attr('fill', esCoreq ? '#ffffff' : color)
				.attr('stroke', esCoreq ? color : 'white')
				.attr('stroke-width', esCoreq ? 1.5 : 1.5)
				.attr('stroke-dasharray', esCoreq ? '2.5,2' : null)
				.append("title").text((esCoreq ? "Correquisito: " : "Requisito: ") + req.nombre);
			ramo.append('text')
				.attr('x', cx).attr('y', cy + 3.3)
				.text(req.id)
				.attr("text-anchor", "middle")
				.attr("font-size", 9)
				.attr("font-weight", 700)
				.attr("pointer-events", "none")
				.attr('fill', esCoreq ? color : 'white');
			c_x += r * 2 + 2;
		}
		self.prer.forEach(function(p) { circulo(p, false); });
		self.coreq.forEach(function(p) { circulo(p, true); });

		// velo cuando faltan prerrequisitos
		tarjeta("non-approved")
			.attr("fill", "#eef0f5")
			.attr("opacity", 0.001);

		// aprobado: velo blanco + línea diagonal suave + check verde
		var hecho = ramo.append('g').attr("class", "cross").attr("opacity", 0)
			.attr("pointer-events", "none");
		hecho.append("rect")
			.attr("x", posX).attr("y", posY)
			.attr("width", w).attr("height", h)
			.attr("rx", radio)
			.attr("fill", "#f6f7f9")
			.attr("opacity", 0.5);
		hecho.append("rect")
			.attr("x", posX + 0.75).attr("y", posY + 0.75)
			.attr("width", w - 1.5).attr("height", h - 1.5)
			.attr("rx", radio)
			.attr("fill", "none")
			.attr("stroke", VERDE)
			.attr("stroke-opacity", 0.45)
			.attr("stroke-width", 1.5);

		// disponible (con "Resaltar disponibles")
		tarjeta("disp-mark")
			.attr("fill", "none")
			.attr("stroke", VERDE)
			.attr("stroke-width", 2.5)
			.attr("opacity", 0)
			.attr("pointer-events", "none");

		// cursando este semestre
		var marca = ramo.append("g").attr("class", "cursando-mark").attr("opacity", 0)
			.attr("pointer-events", "none");
		marca.append("rect")
			.attr("x", posX + 1).attr("y", posY + 1)
			.attr("width", w - 2).attr("height", h - 2)
			.attr("rx", radio)
			.attr("fill", "none")
			.attr("stroke", AZUL)
			.attr("stroke-width", 2.5)
			.attr("stroke-dasharray", "7,4");
		marca.append("rect")
			.attr("x", posX + w / 2 - 30).attr("y", posY - 7)
			.attr("width", 60).attr("height", 15).attr("rx", 7.5)
			.attr("fill", AZUL);
		marca.append("text")
			.attr("x", posX + w / 2).attr("y", posY + 3.5)
			.attr("text-anchor", "middle")
			.attr("font-size", 8.5)
			.attr("font-weight", 700)
			.attr("letter-spacing", "0.06em")
			.attr("fill", "white")
			.text("CURSANDO");

		// requisitos no cumplidos a tiempo (planificador)
		var aviso = ramo.append("g").attr("class", "aviso-mark").attr("opacity", 0)
			.attr("pointer-events", "none");
		aviso.append("rect")
			.attr("x", posX + 1).attr("y", posY + 1)
			.attr("width", w - 2).attr("height", h - 2)
			.attr("rx", radio)
			.attr("fill", "none")
			.attr("stroke", ROJO)
			.attr("stroke-width", 2.5);
		aviso.append("circle")
			.attr("cx", posX + w - 14).attr("cy", posY + 13).attr("r", 8.5)
			.attr("fill", ROJO);
		aviso.append("text")
			.attr("x", posX + w - 14).attr("y", posY + 17)
			.attr("text-anchor", "middle")
			.attr("font-size", 11).attr("font-weight", 800)
			.attr("fill", "white").text("!");

		// semestre planificado (en la vista oficial)
		var plan = ramo.append("g").attr("class", "plan-mark").attr("opacity", 0)
			.attr("pointer-events", "none");
		plan.append("rect")
			.attr("class", "plan-fondo")
			.attr("x", posX + w / 2 - 24).attr("y", posY - 7)
			.attr("width", 48).attr("height", 15).attr("rx", 7.5)
			.attr("fill", MORADO);
		plan.append("text")
			.attr("class", "plan-texto")
			.attr("x", posX + w / 2).attr("y", posY + 3.5)
			.attr("text-anchor", "middle")
			.attr("font-size", 9).attr("font-weight", 700)
			.attr("letter-spacing", "0.03em")
			.attr("fill", "white");

		ramo.append("title").text(self.nombre + " (" + self.sigla + ")" +
			(self.reqTexto ? " · Requisitos: " + self.reqTexto : ""));
		ramo.on('click', function() {
			if (typeof clickRamo === "function") clickRamo(self);
			else self.approveRamo();
		});
	};

	function pintarAprobado() {
		ramo.select(".cross").transition().duration(150).attr("opacity", approved ? 1 : 0);
		ramo.select(".badge").raise();
		ramo.select(".badge-fondo").attr("fill", approved ? VERDE : "rgba(0,0,0,0.06)");
		ramo.select(".badge-num").attr("opacity", approved ? 0 : 1);
		ramo.select(".badge-check").attr("opacity", approved ? 1 : 0);
	}

	this.setCursando = function(valor, silencioso) {
		cursando = !!valor;
		ramo.select(".cursando-mark").transition().duration(150).attr("opacity", cursando ? 1 : 0);
		if (cursando) ramo.raise();
		if (!silencioso) onRamosChange();
	};

	this.setAviso = function(valor) {
		ramo.select(".aviso-mark").attr("opacity", valor ? 1 : 0);
	};

	this.setPlanLabel = function(texto) {
		ramo.select(".plan-texto").text(texto || "");
		ramo.select(".plan-mark").attr("opacity", texto ? 1 : 0);
	};

	// En "Mi plan" no se oscurecen los ramos bloqueados: se avisa con borde rojo
	this.quitarVelo = function() {
		ramo.select(".non-approved").attr("opacity", 0.001);
	};

	this.isCursando = function() {
		return cursando;
	};

	this.isDisponible = function() {
		return disponible;
	};

	this.approveRamo = function(silencioso) {
		if (!approved && cursando) this.setCursando(false, true);
		if (!approved) {
			APPROVED.push(self);
		} else {
			var _i = APPROVED.indexOf(self);
			if (_i > -1) APPROVED.splice(_i, 1);
		}
		approved = !approved;
		pintarAprobado();
		if (!silencioso) onRamosChange();
	};

	this.verifyPrer = function() {
		var aprobados = new Set(APPROVED.map(function(r) { return r.sigla; }));
		var cumple = self.reqFn ? self.reqFn(aprobados) : self.prer.every(function(p) {
			var opciones = Array.isArray(p) ? p : [p];
			// Si ningún ramo de la lista existe en esta malla, no bloquea
			if (!opciones.some(function(s) { return all_ramos[s]; })) return true;
			return opciones.some(function(s) { return aprobados.has(s); });
		});
		ramo.select(".non-approved").attr("opacity", cumple || approved ? 0.001 : 0.62);
		disponible = cumple && !approved && !cursando;
		var resaltar = typeof resaltarDisponibles !== "undefined" && resaltarDisponibles;
		ramo.select(".disp-mark").attr("opacity", resaltar && disponible ? 1 : 0);
	};

	this.isApproved = function() {
		return approved;
	};
}
