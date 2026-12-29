/*
 * La carrera en 3D: cada ramo es un bloque que crece cuando lo cursas y lo apruebas.
 * Proyección ortográfica en un canvas, sin librerías. Solo dibuja cuando algo cambia.
 */
var modelo = (function() {
	var ALTO = { bloqueado: 0.12, disponible: 0.42, cursando: 0.8, aprobado: 1.35 };
	var LADO = 0.8, PASO = 1, FONDO = 1.02;
	var canvas, ctx, bloques = [], semestres = 0, filas = 1;
	var giro = -0.5, elevacion = 0.62, escala = 20, cx = 0, cy = 0;
	var cuadro = 0, encima = null, poligonos = [];
	var quieto = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

	function rgb(hex) {
		return [1, 3, 5].map(function(i) { return parseInt(hex.slice(i, i + 2), 16); });
	}
	function mezcla(a, b, t) {
		return a.map(function(v, i) { return Math.round(v + (b[i] - v) * t); });
	}
	function css(c) { return "rgb(" + c.join(",") + ")"; }

	var cosG, sinG, cosE, sinE;
	function punto(x, y, z) {
		return [cx + (x * cosG - z * sinG) * escala,
			cy + ((x * sinG + z * cosG) * sinE - y * cosE) * escala];
	}
	function cara(puntos, color) {
		ctx.beginPath();
		puntos.forEach(function(p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
		ctx.closePath();
		ctx.fillStyle = color;
		ctx.fill();
	}

	// Caja con su cara de arriba y los dos costados que miran a quien la ve
	function caja(x0, x1, z0, z1, y0, y1, arriba, lado) {
		var ladoX = sinG > 0 ? x1 : x0;
		cara([punto(ladoX, y0, z0), punto(ladoX, y0, z1), punto(ladoX, y1, z1), punto(ladoX, y1, z0)], css(mezcla(lado, [20, 28, 50], 0.22)));
		cara([punto(x0, y0, z1), punto(x1, y0, z1), punto(x1, y1, z1), punto(x0, y1, z1)], css(lado));
		var techo = [punto(x0, y1, z0), punto(x1, y1, z0), punto(x1, y1, z1), punto(x0, y1, z1)];
		cara(techo, css(arriba));
		return techo;
	}

	function colores(b) {
		var c = rgb(b.r.color);
		if (b.estado === "aprobado") return [mezcla(c, [255, 255, 255], 0.22), mezcla(c, [20, 28, 50], 0.12)];
		if (b.estado === "cursando") return [mezcla(c, [255, 255, 255], 0.55), mezcla(c, [255, 255, 255], 0.12)];
		if (b.estado === "disponible") return [[255, 255, 255], mezcla(c, [255, 255, 255], 0.5)];
		return [[229, 232, 239], [212, 217, 227]];
	}

	function encajar() {
		var w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
		if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
			canvas.width = Math.round(w * d);
			canvas.height = Math.round(h * d);
		}
		ctx.setTransform(d, 0, 0, d, 0, 0);
		// el tamaño se calcula con el giro máximo, así el modelo no cambia de porte al girarlo
		var a = semestres * PASO + 0.6, f = filas * FONDO + 0.6;
		escala = Math.min(w / (a * 0.96 + f * 0.5), h / ((a * 0.5 + f * 0.96) * sinE + 1.5 * cosE));
		cx = w / 2;
		cy = h / 2 + 0.55 * cosE * escala;
		return [w, h];
	}

	function dibujar() {
		cosG = Math.cos(giro); sinG = Math.sin(giro);
		cosE = Math.cos(elevacion); sinE = Math.sin(elevacion);
		var t = encajar();
		ctx.clearRect(0, 0, t[0], t[1]);
		var ax = semestres * PASO / 2 + 0.2, az = filas * FONDO / 2 + 0.2;
		// sombra y base
		ctx.save();
		ctx.shadowColor = "rgba(50, 60, 95, 0.18)";
		ctx.shadowBlur = 22 * (window.devicePixelRatio || 1);
		ctx.shadowOffsetY = 12 * (window.devicePixelRatio || 1);
		cara([punto(-ax, -0.3, -az), punto(ax, -0.3, -az), punto(ax, -0.3, az), punto(-ax, -0.3, az)], "#dde1ea");
		ctx.restore();
		caja(-ax, ax, -az, az, -0.3, 0, [246, 247, 250], [221, 225, 234]);

		poligonos = [];
		bloques.slice().sort(function(a, b) {
			return (a.x * sinG + a.z * cosG) - (b.x * sinG + b.z * cosG);
		}).forEach(function(b) {
			var m = LADO / 2, c = colores(b), y = Math.max(b.alto, 0.02);
			var sup = b === encima ? mezcla(c[0], [62, 111, 200], 0.35) : c[0];
			// sombra que el bloque deja sobre la base
			cara([punto(b.x - m, 0, b.z - m), punto(b.x + m + y * 0.35, 0, b.z - m + y * 0.12),
				punto(b.x + m + y * 0.35, 0, b.z + m + y * 0.12), punto(b.x - m, 0, b.z + m)], "rgba(40, 55, 100, 0.13)");
			var techo = caja(b.x - m, b.x + m, b.z - m, b.z + m, 0, y, sup, c[1]);
			ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(techo[3][0], techo[3][1]);
			ctx.lineTo(techo[2][0], techo[2][1]);
			ctx.stroke();
			poligonos.push({ b: b, techo: techo, base: punto(b.x, 0, b.z + m) });
		});
	}

	function pedir() {
		if (!cuadro) cuadro = requestAnimationFrame(paso);
	}
	function paso(ahora) {
		cuadro = 0;
		var sigue = false;
		bloques.forEach(function(b) {
			var meta = ALTO[b.estado];
			if (quieto) { b.alto = meta; return; }
			if (ahora < b.desde) { sigue = true; return; }
			b.vel = (b.vel + (meta - b.alto) * 0.09) * 0.76;
			b.alto += b.vel;
			if (Math.abs(meta - b.alto) < 0.004 && Math.abs(b.vel) < 0.004) { b.alto = meta; b.vel = 0; }
			else sigue = true;
		});
		dibujar();
		if (sigue) pedir();
	}

	function estadoDe(r) {
		return r.isApproved() ? "aprobado" : r.isCursando() ? "cursando" : r.isBloqueado() || r.cerrado ? "bloqueado" : "disponible";
	}

	function buscar(ev) {
		var caja = canvas.getBoundingClientRect(), x = ev.clientX - caja.left, y = ev.clientY - caja.top;
		// de adelante hacia atrás
		for (var i = poligonos.length - 1; i >= 0; i--) {
			var p = poligonos[i], ctxPath = new Path2D();
			p.techo.concat([]).forEach(function(q, j) { if (j) ctxPath.lineTo(q[0], q[1]); else ctxPath.moveTo(q[0], q[1]); });
			ctxPath.closePath();
			var xs = p.techo.map(function(q) { return q[0]; }), ys = p.techo.map(function(q) { return q[1]; });
			var enCuerpo = x >= Math.min.apply(null, xs) && x <= Math.max.apply(null, xs) &&
				y >= (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2 && y <= p.base[1];
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			var enTecho = ctx.isPointInPath(ctxPath, x, y);
			ctx.restore();
			if (enTecho || enCuerpo) return p.b;
		}
		return null;
	}

	function rotulo(b) {
		var el = document.getElementById("modelo-rotulo");
		el.textContent = b ? b.r.nombre : el.dataset.texto;
	}

	return {
		iniciar: function() {
			canvas = document.getElementById("modelo");
			ctx = canvas.getContext("2d");
			var arrastre = null;
			canvas.addEventListener("pointerdown", function(e) {
				arrastre = { x: e.clientX, giro: giro, movio: false };
				canvas.setPointerCapture(e.pointerId);
			});
			canvas.addEventListener("pointermove", function(e) {
				if (arrastre) {
					var dx = e.clientX - arrastre.x;
					if (Math.abs(dx) > 5) arrastre.movio = true;
					giro = Math.max(-1.05, Math.min(1.05, arrastre.giro - dx * 0.008));
					pedir();
					return;
				}
				var b = buscar(e);
				if (b !== encima) { encima = b; rotulo(b); pedir(); }
			});
			canvas.addEventListener("pointerup", function(e) {
				var toque = arrastre && !arrastre.movio;
				arrastre = null;
				if (!toque) return;
				var b = buscar(e);
				if (b) irARamo(b.r.sigla);
			});
			canvas.addEventListener("pointercancel", function() { arrastre = null; });
			canvas.addEventListener("pointerleave", function() {
				if (!arrastre && encima) { encima = null; rotulo(null); pedir(); }
			});
			if (window.ResizeObserver) new ResizeObserver(pedir).observe(canvas);
			else window.addEventListener("resize", pedir);
		},

		// Se llama al redibujar la malla: conserva las alturas para que los cambios se vean crecer
		armar: function(columnas) {
			var antes = {};
			bloques.forEach(function(b) { antes[b.i + "-" + b.j] = b; });
			var primera = !bloques.length, ahora = performance.now();
			semestres = columnas.length;
			filas = Math.max.apply(null, columnas.map(function(c) { return c.length; }));
			bloques = [];
			columnas.forEach(function(ramos, i) {
				ramos.forEach(function(r, j) {
					var a = antes[i + "-" + j];
					bloques.push({
						r: r, i: i, j: j, estado: "bloqueado",
						x: (i - (semestres - 1) / 2) * PASO, z: (j - (filas - 1) / 2) * FONDO,
						alto: a ? a.alto : 0, vel: 0, desde: primera ? ahora + i * 45 + j * 25 : 0
					});
				});
			});
		},

		actualizar: function() {
			bloques.forEach(function(b) { b.estado = estadoDe(b.r); });
			pedir();
		}
	};
})();
