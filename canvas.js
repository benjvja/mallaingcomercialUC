// Los datos de las mallas (datasets y colorSets) están en data.js

var carreras = {
	'ICOMA': 'Comercial Administración',
	'ICOME': 'Comercial Economía'
};

var current_malla = 'ICOMA';
var params = new URLSearchParams(window.location.search);
if (params.has('m') && datasets[params.get('m')]) {
	current_malla = params.get('m');
}

var scaleX = 1, scaleY = 1;
var malla = {};
var all_ramos = {};
var total_creditos = 0;
var total_ramos = 0;
var cache_variable = 'approvedRamos_' + current_malla;
var _s = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

// Ancho de cada columna (semestre) antes de escalar
var COL_WIDTH = 130;

function storageGet(key) {
	try { return localStorage.getItem(key); } catch (e) { return null; }
}
function storageSet(key, value) {
	try { localStorage.setItem(key, value); } catch (e) { /* modo privado, etc. */ }
}

d3.select("#carrera").text(carreras[current_malla]);
document.title = "Malla Interactiva " + carreras[current_malla];
d3.selectAll(".navbar a").classed("activo", function() {
	return this.getAttribute("href") === "?m=" + current_malla;
});

main_function(datasets[current_malla], colorSets[current_malla]);

function main_function(data, colorBySector) {
	var semesterKeys = Object.keys(data).sort(function(a, b) {
		return parseInt(a.slice(1), 10) - parseInt(b.slice(1), 10);
	});

	// Construir los ramos
	var id = 1, longest_semester = 0;
	semesterKeys.forEach(function(key) {
		malla[key] = {};
		longest_semester = Math.max(longest_semester, data[key].length);
		data[key].forEach(function(r) {
			var nuevo = new Ramo(r[0], r[1], r[2], r[3], r[4], id++, colorBySector, r[5]);
			malla[key][r[1]] = nuevo;
			all_ramos[r[1]] = nuevo;
			total_creditos += r[2];
			total_ramos++;
		});
	});

	// En pantallas angostas se achica un poco la malla, pero nunca tanto que no se
	// pueda leer: el resto se ve deslizando horizontalmente.
	var container = document.querySelector('.canvas');
	var available = (container ? container.clientWidth : window.innerWidth) - 10;
	var required = COL_WIDTH * semesterKeys.length + 10;
	scaleX = Math.min(1, Math.max(available / required, 0.75));

	var width = COL_WIDTH * semesterKeys.length * scaleX + 20,
		height = (110 * longest_semester + 40) * scaleY + 30;

	var svg = d3.select(".canvas").append("svg")
		.attr("width", width)
		.attr("height", height);
	var drawer = svg.append('g').attr('transform', 'translate(10, 20)');

	// Leyenda (solo los sectores que aparecen en esta malla)
	var usados = new Set();
	Object.keys(all_ramos).forEach(function(k) { usados.add(all_ramos[k].sector); });
	Object.keys(colorBySector).filter(function(k) { return usados.has(k); }).forEach(function(key) {
		var item = d3.select(".color-description").append("div").attr("class", "leyenda-item");
		item.append("span").attr("class", "leyenda-color")
			.style("background", colorBySector[key][0]);
		item.append("span").text(colorBySector[key][1]);
	});

	// Dibujar semestres
	var globalX = 0;
	semesterKeys.forEach(function(semKey, i) {
		var globalY = 0;
		drawer.append("rect")
			.attr("x", globalX).attr("y", globalY)
			.attr("width", 120 * scaleX).attr("height", 30 * scaleY)
			.attr("fill", 'gray');
		drawer.append("text")
			.attr('x', globalX + 60 * scaleX)
			.attr('y', globalY + 20 * scaleY)
			.text(_s[i])
			.attr('text-anchor', 'middle')
			.attr("font-family", "sans-serif")
			.attr("font-weight", "bold")
			.attr("fill", "white");
		globalY += 40 * scaleY;

		Object.keys(malla[semKey]).forEach(function(ramoKey) {
			malla[semKey][ramoKey].draw(drawer, globalX, globalY, scaleX, scaleY);
			globalY += 110 * scaleY;
		});
		globalX += COL_WIDTH * scaleX;
	});
	drawer.selectAll(".ramo-label")
		.call(wrap, 115 * scaleX, (100 - 100 / 5 * 2) * scaleY);

	// Recuperar ramos aprobados guardados (ignorando siglas que ya no existen,
	// por ejemplo si la malla se actualizó)
	var guardado = storageGet(cache_variable);
	if (guardado) {
		guardado.split(",").forEach(function(sigla) {
			if (all_ramos[sigla] && !all_ramos[sigla].isApproved()) {
				all_ramos[sigla].approveRamo(true);
			}
		});
	}

	onRamosChange = actualizar;
	actualizar();
}

// Revisa prerrequisitos, actualiza los créditos y guarda el progreso
function actualizar() {
	Object.keys(all_ramos).forEach(function(k) { all_ramos[k].verifyPrer(); });

	var current_credits = 0;
	APPROVED.forEach(function(r) { current_credits += r.creditos; });
	var pctCreditos = total_creditos ? Math.floor(current_credits * 100 / total_creditos) : 0;
	var pctRamos = total_ramos ? Math.floor(APPROVED.length * 100 / total_ramos) : 0;
	d3.select("#creditos").text(current_credits + " de " + total_creditos +
		" (" + pctCreditos + "%) · Ramos: " + APPROVED.length + " de " + total_ramos +
		" (" + pctRamos + "%)");

	storageSet(cache_variable, APPROVED.map(function(r) { return r.sigla; }).join(","));
}

// Encaja el texto en un rectángulo dado. Si el texto no cabe, se achica la letra.
function wrap(text, width, height) {
	text.each(function() {
		var text = d3.select(this),
			words = text.text().split(/\s+/).reverse(),
			word,
			line = [],
			lineNumber = 0,
			lineHeight = 1.1, // ems
			y = text.attr("y"),
			dy = parseFloat(text.attr("dy")),
			fontsize = parseInt(text.attr("font-size"), 10),
			tspan = text.text(null).append("tspan").attr("x", text.attr("x")).attr("y", y).attr("dy", dy + "em"),
			textLines,
			textHeight;
		while (word = words.pop()) {
			line.push(word);
			tspan.text(line.join(" "));
			while (tspan.node().getComputedTextLength() > width) {
				if (line.length == 1) {
					if (fontsize <= 7) break;
					text.attr("font-size", String(--fontsize));
				} else {
					line.pop();
					tspan.text(line.join(" "));
					line = [word];
					tspan = text.append("tspan").attr("x", text.attr("x")).attr("y", y).attr("dy", ++lineNumber * lineHeight + dy + "em").text(word);
				}
			}
		}
		textLines = text.selectAll('tspan').size();
		if (textLines === 1) {
			text.selectAll('tspan').attr('y', (+y) + 5);
		} else {
			// centrar verticalmente el bloque de líneas
			text.selectAll('tspan').attr('y', (+y) + 4 - (textLines - 1) * lineHeight * fontsize / 2);
		}
		textHeight = text.node().getBBox().height;
		while (textHeight > height - 5 && fontsize > 7) {
			text.attr("font-size", String(--fontsize));
			text.selectAll('tspan').attr('y', (+y) + 4 - (textLines - 1) * lineHeight * fontsize / 2);
			textHeight = text.node().getBBox().height;
		}
	});
}

function limpiarRamos() {
	for (var i = APPROVED.length - 1; i >= 0; i--) {
		APPROVED[i].approveRamo(true);
	}
	actualizar();
}

function cerrarBienvenida() {
	d3.select("#bienvenida").remove();
	storageSet("bienvenidaVista", "1");
}
if (storageGet("bienvenidaVista")) d3.select("#bienvenida").remove();
