// Votación de profes. La lista está en profes.json y los votos los guarda servidor/index.js.
(function() {
	// El servidor de votos vive solo en el Worker. Desde cualquier otro dominio (pages.dev) se le pide a esa dirección.
	var WORKER = "https://mallaingecouc.nunezbenja39.workers.dev";
	var enWorker = /(^|\.)workers\.dev$|^localhost$/.test(location.hostname);
	var API = (enWorker ? "" : WORKER) + "/api/votos";
	var panel = d3.select("#panel-profes");
	var profes = [], nombresRamos = {}, votos = {}, mios = {};

	function normalizar(t) {
		return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
	}

	// Un voto por navegador: el identificador es al azar y no dice nada de la persona
	var votante = storageGet("malla_votante");
	if (!votante) {
		votante = crypto.randomUUID();
		storageSet("malla_votante", votante);
	}

	function pedirJSON(url, opciones) {
		return fetch(url, opciones).then(function(r) {
			// Si el servidor de votos no está, puede responder una página y no JSON
			if ((r.headers.get("Content-Type") || "").indexOf("json") < 0) throw new Error("Sin servidor de votos");
			return r.json().then(function(d) {
				if (!r.ok) throw new Error(d.error);
				return d;
			});
		});
	}

	// Nota inicial: opiniones recopiladas fuera de esta página (profes.js). No son votos y nunca se suman a ellos.
	var iniciales = {};
	EVALUACIONES_PROFES.profes.forEach(function(p) { if (p.nota && p.n) iniciales[p.slug] = p; });

	function conComa(x) { return x.toFixed(1).replace(".", ","); }

	function visibles() {
		var palabras = normalizar(d3.select("#buscar-profe").property("value")).split(/\s+/).filter(Boolean);
		var soloMios = d3.select("#solo-mis-profes").property("checked");
		return profes.filter(function(p) {
			if (soloMios && !p.ramos.some(function(s) { return estado.aprobados.has(s) || estado.cursando.has(s); })) return false;
			return palabras.every(function(w) { return p.texto.indexOf(w) >= 0; });
		});
	}

	function textoVotos(p) {
		var n = (votos[p.id] || {}).n || 0;
		var t = n === 0 ? "Sin votos" : n === 1 ? "1 voto" : n + " votos";
		return mios[p.id] ? t + " · el tuyo: " + mios[p.id] : t;
	}

	function pintarTarjeta(p) {
		var t = d3.select(this), v = votos[p.id] || {};
		var ini = iniciales[p.id];
		t.select(".profe-prom").text(v.prom ? conComa(v.prom) : "").attr("title", v.prom ? "Promedio de los votos de esta página" : null);
		t.select(".profe-inicial").style("display", ini ? null : "none")
			.text(ini ? "Nota inicial " + conComa(ini.nota) + " · " + (ini.n === 1 ? "1 opinión" : ini.n + " opiniones") : "");
		t.select(".profe-n").text(textoVotos(p));
		t.selectAll(".estrella")
			.classed("llena", function(k) { return k <= (mios[p.id] || 0); })
			.attr("aria-pressed", function(k) { return String(k === mios[p.id]); });
	}

	function pintar() {
		var lista = visibles();
		var sel = d3.select("#profes-lista").selectAll(".profe").data(lista, function(p) { return p.id; });
		sel.exit().remove();
		var nuevo = sel.enter().append("div").attr("class", "profe");
		var cabeza = nuevo.append("div").attr("class", "profe-cabeza");
		cabeza.append("span").attr("class", "profe-nombre").text(function(p) { return p.nombre; });
		cabeza.append("span").attr("class", "profe-prom");
		nuevo.append("div").attr("class", "profe-ramos").text(function(p) {
			// Hay ramos con el mismo nombre y dos siglas (una por plan de estudios)
			var nombres = p.ramos.map(function(s) { return nombresRamos[s]; });
			return nombres.filter(function(n, i) {
				return nombres.findIndex(function(m) { return normalizar(m) === normalizar(n); }) === i;
			}).join(" · ");
		});
		nuevo.append("div").attr("class", "profe-inicial");
		var pie = nuevo.append("div").attr("class", "profe-pie");
		pie.append("div").attr("class", "estrellas").attr("role", "group")
			.attr("aria-label", function(p) { return "Tu nota para " + p.nombre; })
			.each(function(p) {
				d3.select(this).selectAll("button").data([1, 2, 3, 4, 5]).enter().append("button")
					.attr("type", "button").attr("class", "estrella").text("★")
					.attr("aria-label", function(k) { return k + " de 5"; })
					.on("click", function(k) { votar(p, k, this.parentNode); });
			});
		pie.append("span").attr("class", "profe-n");
		sel.merge(nuevo).order().each(pintarTarjeta);
		d3.select("#profes-vacio").style("display", lista.length ? "none" : null);
	}

	// Tocar de nuevo la misma nota quita el voto
	function votar(p, k, grupo) {
		var nota = mios[p.id] === k ? 0 : k;
		d3.select(grupo).classed("enviando", true);
		d3.select("#profes-aviso").text("");
		pedirJSON(API, {
			method: "POST",
			headers: { "Content-Type": "application/json", "X-Votante": votante },
			body: JSON.stringify({ profe: p.id, nota: nota })
		}).then(function(r) {
			votos[p.id] = r.voto;
			if (r.mio) mios[p.id] = r.mio; else delete mios[p.id];
		}).catch(function(e) {
			d3.select("#profes-aviso").text(e instanceof TypeError ? "No se pudo guardar tu voto. Revisa tu conexión." : e.message);
		}).then(function() {
			d3.select(grupo).classed("enviando", false);
			pintar();
		});
	}

	Promise.all([pedirJSON("profes.json?v=3"), pedirJSON(API, { headers: { "X-Votante": votante } })]).then(function(r) {
		nombresRamos = r[0].ramos;
		profes = r[0].profes;
		profes.forEach(function(p) {
			p.texto = normalizar([p.nombre].concat(p.ramos, p.ramos.map(function(s) { return nombresRamos[s]; })).join(" "));
		});
		// Primero los que ya tienen alguna nota; dentro de cada grupo se mantiene el orden por apellido
		var conNota = function(p) { return iniciales[p.id] || (r[1].votos[p.id] || {}).n; };
		profes = profes.filter(conNota).concat(profes.filter(function(p) { return !conNota(p); }));
		votos = r[1].votos;
		mios = r[1].mios;
		pintar();
		d3.select("#buscar-profe").on("input", pintar);
		d3.select("#solo-mis-profes").on("change", pintar);
		// Si marcas un ramo con el filtro puesto, la lista se pone al día
		document.addEventListener("click", function(e) {
			if (d3.select("#solo-mis-profes").property("checked") && !panel.node().contains(e.target)) setTimeout(pintar, 0);
		});
	}).catch(function() {
		d3.select("#profes-aviso").text("La votación no está disponible en este momento. Recarga la página en un rato.");
	});
})();
