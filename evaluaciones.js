// Muestra las notas de WikiComercial junto a cada profe. Requiere profes.js cargado antes.
(function () {
  var datos = EVALUACIONES_PROFES, porSlug = {};
  datos.profes.forEach(function (p) { porSlug[p.slug] = p; });
  var coma = function (x) { return x.toFixed(1).replace(".", ","); };

  // "J. Vial / J.P. Arellano" -> fichas encontradas (puede ser un arreglo vacío)
  var fichasDe = function (textoProfe) {
    return (textoProfe || "").split(/\s*\/\s*|\s+-\s+/).map(function (x) {
      return porSlug[datos.porOferta[x]];
    }).filter(function (p, i, a) { return p && a.indexOf(p) === i; });
  };

  // Devuelve un <span> con un enlace por profe evaluado, o null si no hay notas.
  // Con conNombre, cada nota va precedida por el nombre del profe.
  window.notaProfe = function (textoProfe, conNombre) {
    var ps = fichasDe(textoProfe);
    if (!ps.length) return null;
    var caja = document.createElement("span");
    caja.className = "notas-profe";
    ps.forEach(function (p) {
      var a = document.createElement("a");
      a.className = "nota-profe";
      a.href = datos.fuente + "/" + p.link;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = (conNombre ? p.nombre + " " : "") + "★ " + coma(p.nota) + " (" + p.n + ")";
      var det = [p.nombre + ": " + p.n + (p.n === 1 ? " evaluación" : " evaluaciones") + " en WikiComercial"];
      [["claridad", "Claridad"], ["exigencia", "Exigencia"], ["disponibilidad", "Disponibilidad"]].forEach(function (k) {
        if (p[k[0]] != null) det.push(k[1] + " " + coma(p[k[0]]));
      });
      if (p.ramos.length) det.push("Evaluado en: " + p.ramos.join(", "));
      a.title = det.join("\n");
      a.setAttribute("aria-label", det.join(". "));
      if (p.n < 3) a.style.opacity = ".6"; // muy pocas evaluaciones
      caja.appendChild(a);
    });
    return caja;
  };

  // Agrega a una selección de d3 las notas de los profes de varias secciones, sin repetir.
  window.agregarNotas = function (sel, secciones, conNombre) {
    var vistos = {}, textos = [];
    secciones.forEach(function (s) {
      if (s.p && !vistos[s.p]) { vistos[s.p] = true; textos.push(s.p); }
    });
    var n = notaProfe(textos.join(" / "), conNombre);
    if (n) sel.append("div").attr("class", "fila-notas").node().appendChild(n);
  };
})();
