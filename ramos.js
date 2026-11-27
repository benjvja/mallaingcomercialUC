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
	var ramo;

	function colorDe(sector) {
		return (colorBySector[sector] || ["#999999"])[0];
	}

	this.draw = function(canvas, posX, posY, scaleX, scaleY) {
		ramo = canvas.append('g')
			.attr('id', self.sigla)
			.style('cursor', 'pointer');
		var sizeX = 100 * scaleX * 1.2,
			sizeY = 100 * scaleY,
			graybar = sizeY / 5,
			textColor = (colorBySector[sector] && colorBySector[sector][2]) || "white";

		ramo.append("rect")
			.attr("x", posX)
			.attr("y", posY)
			.attr("width", sizeX)
			.attr("height", sizeY)
			.attr("fill", colorDe(sector))
			.attr("stroke", "#BBBBBB");

		// barras superior e inferior
		ramo.append("rect")
			.attr("x", posX).attr("y", posY)
			.attr("width", sizeX).attr("height", graybar)
			.attr("fill", '#6D6E71');
		ramo.append("rect")
			.attr("x", posX).attr("y", posY + sizeY - graybar)
			.attr("width", sizeX).attr("height", graybar)
			.attr("fill", '#6D6E71');

		// créditos
		ramo.append("rect")
			.attr("x", posX + sizeX - 22 * scaleX)
			.attr("y", posY + sizeY - graybar + 2)
			.attr("width", 20 * scaleX)
			.attr("height", graybar - 4)
			.attr("fill", 'white');
		ramo.append("text")
			.attr("x", posX + sizeX - 12 * scaleX)
			.attr("y", posY + sizeY - graybar / 2 + 4)
			.attr("text-anchor", "middle")
			.text(self.creditos)
			.attr("font-family", "sans-serif")
			.attr("fill", "black")
			.attr("font-size", 11);

		// nombre
		ramo.append("text")
			.attr("x", posX + sizeX / 2)
			.attr("y", posY + sizeY / 2)
			.text(self.nombre)
			.attr("class", "ramo-label")
			.attr("font-family", 'sans-serif')
			.attr("fill", textColor)
			.attr("font-size", 13)
			.attr("text-anchor", "middle")
			.attr("dy", 0);

		// sigla
		ramo.append("text")
			.attr("x", posX + 3)
			.attr("y", posY + graybar / 2 + 4)
			.text(/^(FG|OPM|OPT)/.test(self.sigla) ? "" : self.sigla)
			.attr("font-family", "sans-serif")
			.attr("font-weight", "bold")
			.attr("fill", "white")
			.attr("font-size", scaleX < 0.75 ? 9 : 11);

		// número del ramo
		ramo.append("circle")
			.attr("cx", posX + sizeX - 10)
			.attr("cy", posY + graybar / 2)
			.attr("fill", "white")
			.attr("r", 8);
		ramo.append("text")
			.attr("x", posX + sizeX - 10)
			.attr("y", posY + graybar / 2 + 3.5)
			.attr("text-anchor", "middle")
			.attr('font-family', 'sans-serif')
			.attr("fill", "black")
			.attr('font-size', 10)
			.text(self.id);

		// círculos de prerrequisitos (relleno) y correquisitos (borde punteado)
		var c_x = 0,
			r = scaleX < 0.75 ? 8 : 9,
			fontsize = scaleX < 0.75 ? 10 : 11,
			cy = posY + sizeY - graybar / 2;
		function circulo(p, esCoreq) {
			var req = resolverPrer(p);
			if (!req) return;
			var cx = posX + 3 + r + c_x;
			ramo.append("circle")
				.attr('cx', cx).attr('cy', cy).attr('r', r)
				.attr('fill', esCoreq ? '#6D6E71' : colorDe(req.sector))
				.attr('stroke', 'white')
				.attr('stroke-dasharray', esCoreq ? '2,2' : null)
				.append("title").text((esCoreq ? "Correquisito: " : "Requisito: ") + req.nombre);
			ramo.append('text')
				.attr('x', cx).attr('y', cy + 4)
				.text(req.id)
				.attr("text-anchor", "middle")
				.attr("font-family", "sans-serif")
				.attr("font-size", fontsize)
				.attr("pointer-events", "none")
				.attr('fill', esCoreq ? 'white' : '#222');
			c_x += r * 2 + 1;
		}
		self.prer.forEach(function(p) { circulo(p, false); });
		self.coreq.forEach(function(p) { circulo(p, true); });

		// capa que oscurece el ramo cuando faltan prerrequisitos
		ramo.append("rect")
			.attr("x", posX).attr("y", posY)
			.attr("width", sizeX).attr("height", sizeY)
			.attr("fill", 'white')
			.attr("opacity", 0.001)
			.attr("class", "non-approved");

		var cross = ramo.append('g').attr("class", "cross").attr("opacity", 0)
			.attr("pointer-events", "none");
		cross.append("path")
			.attr("d", "M" + posX + "," + posY + "L" + (posX + sizeX) + "," + (posY + sizeY))
			.attr("stroke", "#550000")
			.attr("stroke-width", 9);

		// borde verde: disponible para tomar (solo con "Resaltar disponibles")
		ramo.append("rect")
			.attr("class", "disp-mark")
			.attr("x", posX + 2).attr("y", posY + 2)
			.attr("width", sizeX - 4).attr("height", sizeY - 4)
			.attr("fill", "none")
			.attr("stroke", "#18a957")
			.attr("stroke-width", 4)
			.attr("opacity", 0)
			.attr("pointer-events", "none");

		// marca de "cursando este semestre"
		var marca = ramo.append("g").attr("class", "cursando-mark").attr("opacity", 0)
			.attr("pointer-events", "none");
		marca.append("rect")
			.attr("x", posX + 2).attr("y", posY + 2)
			.attr("width", sizeX - 4).attr("height", sizeY - 4)
			.attr("fill", "none")
			.attr("stroke", "#1d4ed8")
			.attr("stroke-width", 4)
			.attr("stroke-dasharray", "8,4");
		marca.append("rect")
			.attr("x", posX + sizeX / 2 - 32).attr("y", posY + graybar - 2)
			.attr("width", 64).attr("height", 14).attr("rx", 7)
			.attr("fill", "#1d4ed8");
		marca.append("text")
			.attr("x", posX + sizeX / 2).attr("y", posY + graybar + 8)
			.attr("text-anchor", "middle")
			.attr("font-family", "sans-serif")
			.attr("font-size", 9)
			.attr("font-weight", "bold")
			.attr("fill", "white")
			.text("CURSANDO");

		ramo.append("title").text(self.nombre + " (" + self.sigla + ")" +
			(self.reqTexto ? " · Requisitos: " + self.reqTexto : ""));
		ramo.on('click', function() {
			if (typeof clickRamo === "function") clickRamo(self);
			else self.approveRamo();
		});
	};

	this.setCursando = function(valor, silencioso) {
		cursando = !!valor;
		ramo.select(".cursando-mark").transition().duration(80).attr("opacity", cursando ? 1 : 0);
		if (!silencioso) onRamosChange();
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
			ramo.select(".cross").transition().duration(80).attr("opacity", 1);
			APPROVED.push(self);
		} else {
			ramo.select(".cross").transition().duration(80).attr("opacity", 0);
			var _i = APPROVED.indexOf(self);
			if (_i > -1) APPROVED.splice(_i, 1);
		}
		approved = !approved;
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
		ramo.select(".non-approved").attr("opacity", cumple ? 0.001 : 0.71);
		disponible = cumple && !approved && !cursando;
		var resaltar = typeof resaltarDisponibles !== "undefined" && resaltarDisponibles;
		ramo.select(".disp-mark").attr("opacity", resaltar && disponible ? 1 : 0);
	};

	this.isApproved = function() {
		return approved;
	};
}
