/*
 * Datos de las mallas de Ingeniería Comercial UC (Admisión 2024, versión septiembre 2026).
 * Fuente: Resolución VRA N°080/2019 modificada, Anexo III - Diagrama Curricular.
 *
 * Formato de cada ramo:
 *   [nombre, sigla, créditos, sector, prerrequisitos?, correquisitos?]
 *
 * - prerrequisitos: lista de siglas que deben estar aprobadas.
 *   Un elemento que es a su vez una lista significa "cualquiera de estas"
 *   (por ejemplo ["EAA2420", "EAE2130"] = EAA2420 ó EAE2130).
 * - correquisitos: siglas que se pueden cursar en paralelo (no bloquean el ramo,
 *   solo se muestran con borde punteado).
 */

// Semestres I a V: iguales para ambas menciones
const LICENCIATURA_BASE = {
  s1: [
    ["Cálculo I", "MAT1610", 10, "OTRAS"],
    ["Introducción a la Microeconomía", "EAE1110", 10, "ECON"],
    ["Contabilidad", "EAA1210", 10, "ADMIN"],
    ["Comportamiento Organizacional", "EAA1110", 10, "ADMIN"],
    ["Integridad Académica en la UC", "VRA4000", 0, "REQ"],
    ["Examen de Comunicación Escrita", "VRA100C", 0, "REQ"],
    ["English Placement Test ALTE 2", "VRA2010", 0, "REQ"]
  ],
  s2: [
    ["Probabilidad y Estadística", "EAA1510", 10, "ADMIN", [], ["MAT1620"]],
    ["Introducción al Álgebra Lineal", "MAT1279", 10, "OTRAS"],
    ["Cálculo II", "MAT1620", 10, "OTRAS", ["MAT1610"]],
    ["Introducción a la Macroeconomía", "EAE1210", 10, "ECON", ["EAE1110"]],
    ["Filosofía: ¿Para qué?", "FIL2001", 10, "FG"],
    ["English Test (Sufficiency ALTE 3)", "VRA3010", 0, "REQ"]
  ],
  s3: [
    ["Inferencia Estadística", "EAA1520", 10, "ADMIN", ["EAA1510"]],
    ["Aplic. Mat. para Economía y Negocios", "EAF2010", 10, "FAC", ["MAT1620", "MAT1279"]],
    ["Análisis Económico: La Experiencia Chilena", "EAE1220", 10, "ECON", ["EAE1210"]],
    ["Fundamentos de Finanzas", "EAA1220", 10, "ADMIN", ["EAA1510", "EAA1210"]],
    ["Teológico", "TTF", 10, "FG"]
  ],
  s4: [
    ["Econometría", "EAE2510", 10, "ECON", ["EAA1520", "MAT1279"]],
    ["Microeconomía I", "EAE2110", 10, "ECON", ["EAF2010", "EAE1220"]],
    ["Estrategia de la Organización", "EAA2410", 10, "ADMIN", ["EAA1220", "EAE1110"]],
    ["Fundamentos de Marketing", "EAA2310", 10, "ADMIN", ["EAA1510", "EAA1210", "EAA1110"]],
    ["Formación General", "FG1", 10, "FG"]
  ],
  s5: [
    ["Introducción a la Programación", "IIC1103", 10, "OTRAS"],
    ["Microeconomía II", "EAE2120", 10, "ECON", ["EAE2110"]],
    ["Macroeconomía I", "EAE2210", 10, "ECON", ["EAE1220"], ["EAE2510"]],
    ["Teoría Financiera", "EAA2210", 10, "ADMIN", ["EAA2410", "EAA1520"], ["EAE2110", "IIC1103"]],
    ["Formación General", "FG2", 10, "FG"]
  ]
};

// Semestre VI: el diagrama permite Estrategia Competitiva (EAA2420) ó Competencia
// y Mercado (EAE2130). Se muestra la que exige cada mención más adelante.
function semestre6(electivo) {
  return [
    ["Optativo de Profundización ó Curso de Minor", "OPM1", 10, "OPM"],
    electivo,
    ["Contabilidad de Costos", "EAA2220", 5, "ADMIN", ["EAA2410"]],
    ["Marketing Analytics", "EAA2320", 10, "ADMIN", ["EAE2510", "EAA2310"]],
    ["Ética, Economía y Empresa", "ETI209", 10, "OTRAS", ["EAA2410", "EAE1220"]],
    ["Formación General", "FG3", 10, "FG"]
  ];
}

const LICENCIATURA_FINAL = {
  s7: [
    ["Optativo de Profundización ó Curso de Minor", "OPM2", 10, "OPM"],
    ["Empresa y Legislación", "EAA2230", 5, "ADMIN", ["EAA2410"]],
    ["Macroeconomía II", "EAE2220", 10, "ECON", ["EAE2210"]],
    ["Contabilidad Gerencial", "EAA2240", 10, "ADMIN", ["EAA2210", "EAA2220"]],
    ["Dirección de Personas", "EAA2110", 10, "ADMIN", ["EAA1110", "ETI209"]],
    ["Formación General", "FG4", 10, "FG"]
  ],
  s8: [
    ["Optativo de Profundización ó Curso de Minor", "OPM3", 10, "OPM"],
    ["Optativo de Profundización ó Curso de Minor", "OPM4", 10, "OPM"],
    ["Formación General usada como Opt. de Prof. ó Curso de Minor", "OPM5", 10, "OPM"],
    ["Práctica Social", "EAF2500", 10, "FAC", ["EAE2120", "EAE2210", "EAA2110", "EAA2220", "EAA2310"]],
    ["Formación General", "FG5", 10, "FG"]
  ]
};

const ECONOMETRIA_APLICADA = ["EAE3101", "EAE3102", "EAE350B"];

const datasets = {
  ICOMA: Object.assign({}, LICENCIATURA_BASE, {
    s6: semestre6(["Estrategia Competitiva", "EAA2420", 10, "ADMIN", ["EAA2410", "EAE2120"]])
  }, LICENCIATURA_FINAL, {
    s9: [
      ["Dirección de Empresas y Estrategia", "EAA3401", 10, "ADMIN", ["EAA2110", "EAA2240", "EAA2320"], ["EAA3201"]],
      ["Dirección Financiera", "EAA3201", 10, "ADMIN", ["EAA2240"]],
      ["Gestión de Operaciones", "EAA3501", 10, "ADMIN", ["EAE2510", ["EAA2420", "EAE2130", "EAA2240"]]],
      ["Optativo de Profundización (EAA3...)", "OPTA1", 10, "OPT"],
      ["Optativo de Profundización (EAA3... ó EAE3...)", "OPTA2", 10, "OPT"]
    ],
    s10: [
      ["Creación de Nuevas Empresas", "EAA3601", 10, "ADMIN", ["EAA3401", "EAA3201", "EAA2420"]],
      ["Liderazgo Estratégico", "EAA3101", 5, "ADMIN", ["EAA2110", "EAA3401"]],
      ["Optativo de Profundización (EAA3...)", "OPTA3", 10, "OPT"],
      ["Optativo de Profundización (EAA3... ó EAE3...)", "OPTA4", 10, "OPT"],
      ["Práctica Profesional", "EAA3500", 15, "ADMIN", ["EAF2500", "EAA3401", "EAA3201", "EAA2420"]]
    ]
  }),

  ICOME: Object.assign({}, LICENCIATURA_BASE, {
    s6: semestre6(["Competencia y Mercado", "EAE2130", 10, "ECON", ["EAE2120"]])
  }, LICENCIATURA_FINAL, {
    s9: [
      // Se cursa UNO de los tres: Microeconometría Aplicada (EAE3101), Macroeconometría
      // Aplicada (EAE3102) o Teoría Econométrica I (EAE350B, 12 cr.). Todos piden EAE2510.
      ["Micro ó Macro-econometría Aplicada ó Teoría Econométrica I", "EAE3101", 10, "ECON", ["EAE2510"]],
      ["Macroeconomía Internacional", "EAE3210", 10, "ECON", ["EAE2120", "EAE2220"]],
      ["Optativo de Profundización (EAE3...)", "OPTE1", 10, "OPT"],
      ["Optativo de Profundización (EAE3...)", "OPTE2", 10, "OPT"],
      ["Optativo de Profundización (EAE3... ó EAA3...)", "OPTE3", 10, "OPT"]
    ],
    s10: [
      ["Desafíos de la Economía Aplicada", "EAE3601", 15, "ECON", ["EAE2130", "EAE3210", ECONOMETRIA_APLICADA]],
      ["Optativo de Profundización (EAE3...)", "OPTE4", 10, "OPT"],
      ["Optativo de Profundización (EAE3... ó EAA3...)", "OPTE5", 10, "OPT"],
      ["Práctica Profesional", "EAE3500", 15, "ECON", ["EAF2500", "EAE2130", "EAE3210", ECONOMETRIA_APLICADA]]
    ]
  })
};

// [color de fondo, descripción en la leyenda, color del texto]
// Colores tomados de la leyenda del diagrama curricular oficial.
const SECTORES = {
  ECON:  ["#8EB4E3", "Cursos de Economía", "#ffffff"],
  ADMIN: ["#FFF2A8", "Cursos de Administración", "#333333"],
  OTRAS: ["#FBC9A0", "Cursos de otras disciplinas", "#333333"],
  FAC:   ["#C9DCA6", "Cursos de la Facultad", "#333333"],
  FG:    ["#CDE6EE", "Formación General", "#333333"],
  OPM:   ["#FFE600", "Optativo de Profundización ó Minor", "#333333"],
  OPT:   ["#D3D3D3", "Optativo de Profundización de la Mención", "#333333"],
  REQ:   ["#FFFFFF", "Otros requisitos", "#333333"],
  MINOR: ["#F7A541", "Curso de Minor / Optativo elegido", "#333333"]
};

const colorSets = { ICOMA: SECTORES, ICOME: SECTORES };
