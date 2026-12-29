/*
 * Minors y optativos de profundización de Ingeniería Comercial UC (admisiones 2020 y posteriores).
 * Fuente: documentos de la Facultad, actualización 05-11-2026. Generado a partir de los PDF oficiales.
 * Cada curso: s = sigla, n = nombre, c = créditos, r = requisitos (texto UC: "y", "o", paréntesis,
 * "(c)" = correquisito), m = 1 si es curso mínimo del minor, eq = cursos equivalentes (no se pueden
 * contar ambos), nota = advertencia.
 * Cuatro cursos pedían solo siglas de planes antiguos, que nadie de Admisión 2024 puede cumplir. Se les sumó la
 * sigla actual: EAA200E y EAA2841 según el Material Docente 1-2027; EAA209D y EAA209C porque EAA200B hoy es EAA2410.
 * IBE no venía en esos PDF. EAA2225, EAA2350 y EAE2412 están marcados para este minor en el Material Docente 1-2027 y
 * EAE2415 en el correo de inscripción 2-2026. EAA2710, EAE2411, los mínimos y la regla salen de la malla de Creemos:
 * falta confirmarlos con el PDF oficial del minor.
 */
const MINORS = {
 "INN": {
  "nombre": "Minor en Innovación",
  "codigo": "N349",
  "descripcion": "Profundiza en innovación y áreas relacionadas como Diseño e Ingeniería: detectar desafíos y proponer soluciones innovadoras.",
  "regla": "Al menos 1 curso mínimo + optativos hasta completar 5 cursos y 50 créditos.",
  "cursos": [
   {
    "s": "EAA209D",
    "n": "Fundamentos del Emprendimiento y la Innovación",
    "c": 10,
    "r": "EAA2410 o EAA200B o EAA201E",
    "m": 1,
    "eq": [
     "EAA2091"
    ]
   },
   {
    "s": "EAA2091",
    "n": "Fundamentos de la Teoría y Práctica de la Innovación",
    "c": 10,
    "r": "EAA208E o (EAA2410 y EAA2310) o (EAA2410 y EAA230A) o (EAA200B y EAA2310) o (EAA200B y EAA230A)",
    "m": 1,
    "eq": [
     "EAA209D"
    ]
   },
   {
    "s": "EAA209L",
    "n": "Design Thinking para los Negocios",
    "c": 10,
    "r": "EAA200A o EAA201E o EAA2410",
    "m": 1
   },
   {
    "s": "EAA371A",
    "n": "Impacto social y modelos de creación de valor para el Futuro de América Latina",
    "c": 12,
    "r": "EAA230A o EAA201E o EAA2310",
    "m": 1
   },
   {
    "s": "EAA200E",
    "n": "Decisiones Difíciles",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAA203E",
    "n": "Habilidades Comunicativas en la Empresa",
    "c": 10,
    "r": ""
   },
   {
    "s": "EAA207C",
    "n": "Estrategia de la Innovación",
    "c": 10,
    "r": "EAA200B o EAA2420 o EAE2130"
   },
   {
    "s": "EAA209C",
    "n": "Estrategias de Negociación",
    "c": 10,
    "r": "EAA2410 o EAA200B o (EAA201E y EAA210E)"
   },
   {
    "s": "EAA284A",
    "n": "Derecho de la Empresa",
    "c": 10,
    "r": "EAA218A o EAA210E o EAA2230"
   },
   {
    "s": "EAA2071",
    "n": "Ecosistemas de Innovación y Emprendimiento",
    "c": 5,
    "r": "EAA208E o (EAA2310 y EAA2410)",
    "eq": [
     "EAA2080"
    ]
   },
   {
    "s": "EAA2080",
    "n": "Innovación Sistémica y Ecosistemas de Emprendimiento",
    "c": 10,
    "r": "EAA208E o (EAA2410 o EAA200B) y (EAA2310 o EAA230A)",
    "eq": [
     "EAA2071"
    ]
   },
   {
    "s": "EAA2072",
    "n": "Innovación y Tecnologías Emergentes",
    "c": 5,
    "r": "EAA208E o (EAA2310 y EAA2410)"
   },
   {
    "s": "EAA2075",
    "n": "Financiamiento de Startups",
    "c": 5,
    "r": "EAA2210 o EAA220B"
   },
   {
    "s": "EAA2079",
    "n": "Metodologías Ágiles para la Innovación Organizacional",
    "c": 5,
    "r": "(EAA2410 y EAA2310) o (EAA2410 y EAA230A) o (EAA200B y EAA2310) o (EAA200B y EAA230A)"
   },
   {
    "s": "EAA2081",
    "n": "Gestión de la Innovación",
    "c": 5,
    "r": "EAA208E o (EAA2410 y EAA2310)"
   },
   {
    "s": "EAA2092",
    "n": "Innovación y Cambio Climático",
    "c": 5,
    "r": "EAA2210 y (EAA2310 o EAA230A)"
   },
   {
    "s": "EAA2095",
    "n": "Prototyping and Testing Business Ideas",
    "c": 5,
    "r": "(EAA2410 o EAA200B) y (EAA2310 o EAA230A)"
   },
   {
    "s": "EAA2234",
    "n": "Fintech: Aplicaciones Financieras",
    "c": 10,
    "r": "EAA2210"
   },
   {
    "s": "EAA2402",
    "n": "Sostenibilidad Empresarial",
    "c": 10,
    "r": "EAA2410 o EAA200B o EAA200A"
   },
   {
    "s": "EAA2841",
    "n": "Sociedad Civil y Filantropía",
    "c": 10,
    "r": "EAA2230 o EAA2410 o EAA218A o EAA200B"
   },
   {
    "s": "EAE2113",
    "n": "Economía del Comportamiento",
    "c": 10,
    "r": "(EAE1220 o EAE130A) y (EAE2510(c) o EAE250A(c))"
   },
   {
    "s": "EAE2216",
    "n": "Desarrollo Sustentable y Capital Natural",
    "c": 10,
    "r": "EAE2110 y EAE2210"
   },
   {
    "s": "EAE253B",
    "n": "Economía y Ciencia de los Datos",
    "c": 10,
    "r": "(EAE250A y EAE210B) o (EAE2510 y EAE210B) o (EAE250A y EAE2110) o (EAE2510 y EAE2110)"
   },
   {
    "s": "EAA2831",
    "n": "Creación y Dirección Estratégica de ONGs",
    "c": 10,
    "r": "(EAA2110 y EAA2240(c)) o (EAA2110 y EAA223A(c)) o (EAA240A y EAA2240(c)) o (EAA240A y EAA223A(c)) o (EAA213A o EAA1220)"
   },
   {
    "s": "EAA2018",
    "n": "Estrategias Competitivas en Plataformas Digitales",
    "c": 10,
    "r": "EAA2410 y EAE2510 y EAF2010"
   },
   {
    "s": "EAE2731",
    "n": "Inteligencia Artificial, Libre Competencia y Organizaciones",
    "c": 10,
    "r": "EAE2120 o EAE211B"
   }
  ]
 },
 "MAF": {
  "nombre": "Minor en Macroeconomía y Finanzas",
  "codigo": "N380",
  "descripcion": "Complementa conceptos analíticos y empíricos de Macroeconomía y Finanzas con un enfoque aplicado.",
  "regla": "10 créditos de cursos mínimos + al menos 40 créditos de la lista.",
  "cursos": [
   {
    "s": "EAE2228",
    "n": "Tópicos Macrofinancieros En Los Mercados Globales",
    "c": 10,
    "r": "EAE2110 y EAE2210 y EAA2210",
    "m": 1
   },
   {
    "s": "EAA2225",
    "n": "Finanzas Internacionales",
    "c": 10,
    "r": "EAA2210",
    "m": 1
   },
   {
    "s": "EAE3210",
    "n": "Macroeconomía Internacional",
    "c": 10,
    "r": "(EAE2120 y EAE2220) o (EAE211B y EAE2220) o (EAE2120 y EAE221B) o (EAE211B y EAE221B)",
    "m": 1,
    "nota": "Si sigues la mención Economía, no lo uses para el minor (es obligatorio en la mención)."
   },
   {
    "s": "EAA222F",
    "n": "Mercado de Capitales",
    "c": 10,
    "r": "EAA213A o EAA1220"
   },
   {
    "s": "EAA224A",
    "n": "Seminario de Finanzas",
    "c": 10,
    "r": "(EAA1220 y EAE2210) o (EAA213A y EAE2210) o (EAA1220 y EAE220D) o (EAA213A y EAE220D)"
   },
   {
    "s": "EAA2234",
    "n": "Fintech: Aplicaciones Financieras",
    "c": 10,
    "r": "EAA2210"
   },
   {
    "s": "EAA2235",
    "n": "Tópicos en Finanzas Corporativas",
    "c": 10,
    "r": "EAA2210"
   },
   {
    "s": "EAA2245",
    "n": "Inversiones de Renta Fija",
    "c": 10,
    "r": "(EAA220B o EAA220A) o EAA2210"
   },
   {
    "s": "EAA2260",
    "n": "Valoración Financiera de Empresas",
    "c": 10,
    "r": "EAA2210 o (EAA220B o EAA220A)"
   },
   {
    "s": "EAE203C",
    "n": "Políticas de Productividad: Análisis Económico e Impacto para las Empresas",
    "c": 10,
    "r": "(EAE250A y EAE210B) o (EAE2510 y EAE210B) o (EAE250A y EAE2110) o (EAE2510 y EAE2110)",
    "eq": [
     "EAE2031"
    ]
   },
   {
    "s": "EAE2031",
    "n": "Productividad: Políticas Públicas y su Impacto en las Empresas",
    "c": 10,
    "r": "(EAE2510 o EAE250A) y (EAE2110 o EAE210B)",
    "eq": [
     "EAE203C"
    ]
   },
   {
    "s": "EAE207A",
    "n": "Economía Chilena: La Economía Chilena en el Siglo XXI",
    "c": 10,
    "r": "EAE130A o EAE1220",
    "eq": [
     "EAE2605"
    ]
   },
   {
    "s": "EAE2605",
    "n": "Desafíos para el Desarrollo Económico de Chile",
    "c": 10,
    "r": "(EAE210B o EAE2110) y (EAE220D o EAE2210)",
    "eq": [
     "EAE207A"
    ]
   },
   {
    "s": "EAE223A",
    "n": "Politicas Macroeconomicas",
    "c": 10,
    "r": "EAE221B o EAE2220"
   },
   {
    "s": "EAE224A",
    "n": "Topicos en Regulación Financiera",
    "c": 10,
    "r": "EAE210B o EAE2110"
   },
   {
    "s": "EAE241C",
    "n": "Crisis Financiera",
    "c": 10,
    "r": "EAE221B o EAE2220"
   },
   {
    "s": "EAE253B",
    "n": "Economía y Ciencia de los Datos",
    "c": 10,
    "r": "(EAE250A y EAE210B) o (EAE2510 y EAE210B) o (EAE250A y EAE2110) o (EAE2510 y EAE2110)"
   },
   {
    "s": "EAE285A",
    "n": "Historia del Pensamiento Economico",
    "c": 10,
    "r": "EAE2110 o EAE210B",
    "eq": [
     "EAE282B"
    ]
   },
   {
    "s": "EAE282B",
    "n": "Historia Económica de Chile",
    "c": 10,
    "r": "EAE2110 o EAE210B",
    "eq": [
     "EAE285A"
    ]
   },
   {
    "s": "EAE283A",
    "n": "Desarrollo Economico en America Latina",
    "c": 10,
    "r": "EAE221B(c) o EAE2220(c)",
    "eq": [
     "EAE2215"
    ]
   },
   {
    "s": "EAE2215",
    "n": "Desarrollo Económico y Sustentable en América Latina",
    "c": 10,
    "r": "EAE221B(c) o EAE2220(c)",
    "eq": [
     "EAE283A"
    ]
   },
   {
    "s": "EAE2111",
    "n": "Pensiones y Políticas Públicas",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAE2211",
    "n": "Desafíos Macroeconómicos en Países Emergentes",
    "c": 10,
    "r": "(EAE2510 o EAE250A) y (EAE2210 o EAE220D)"
   },
   {
    "s": "EAE2216",
    "n": "Desarrollo Sustentable y Capital Natural",
    "c": 10,
    "r": "EAE2110 y EAE2210"
   },
   {
    "s": "EAE2221",
    "n": "Tópicos de Crecimiento Económico",
    "c": 10,
    "r": "(EAE220D y EAE250A) o (EAE2210 y EAE2510) o (EAE220D y EAE2510) o (EAE2210 y EAE250A) o (EAE220B y EAE250A) o (EAE220B y EAE2510)"
   },
   {
    "s": "EAE2235",
    "n": "La Economía Contemporánea de Asia",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2210 o EAE220D)"
   },
   {
    "s": "EAE2275",
    "n": "Economía Política",
    "c": 10,
    "r": "EAE2210 o EAE220D"
   },
   {
    "s": "EAE2305",
    "n": "Políticas Públicas para el Desarrollo",
    "c": 10,
    "r": "EAA1520 y EAE2110"
   },
   {
    "s": "EAE2421",
    "n": "Comercio Internacional: Teoría y Política Económica",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAE286A",
    "n": "Experiencias Economicas Comparadas: Europa, America Latina y Asia",
    "c": 10,
    "r": "EAE130A o EAE1220"
   },
   {
    "s": "EAE2415",
    "n": "International Trade in a Global Economy",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2731",
    "n": "Inteligencia Artificial, Libre Competencia y Organizaciones",
    "c": 10,
    "r": "EAE2120 o EAE211B"
   }
  ]
 },
 "PYS": {
  "nombre": "Minor en Persona y Sociedad",
  "codigo": "N186",
  "descripcion": "Explora el rol de las empresas y el mercado en la sociedad y su relación con gobiernos, personas y comunidades.",
  "regla": "10 créditos de cursos mínimos + 40 créditos de la lista.",
  "cursos": [
   {
    "s": "EAA200E",
    "n": "Decisiones Difíciles",
    "c": 10,
    "r": "EAE2110 o EAE210B",
    "m": 1
   },
   {
    "s": "EAE2311",
    "n": "Economía y Filosofía: Diálogo para Dilemas Sociales",
    "c": 10,
    "r": "EAE210B o EAE2110",
    "m": 1
   },
   {
    "s": "EAA2841",
    "n": "Sociedad Civil y Filantropía",
    "c": 10,
    "r": "EAA2230 o EAA2410 o EAA218A o EAA200B"
   },
   {
    "s": "EAE2113",
    "n": "Economía del Comportamiento",
    "c": 10,
    "r": "(EAE1220 o EAE130A) y (EAE2510(c) o EAE250A(c))"
   },
   {
    "s": "EAE2275",
    "n": "Economía Política",
    "c": 10,
    "r": "EAE2210 o EAE220D"
   },
   {
    "s": "EAE239A",
    "n": "Economía de las Artes y Política Cultural",
    "c": 10,
    "r": "(EAE250A o EAE2510) y (EAE2110 o EAE210B)"
   },
   {
    "s": "EAE262B",
    "n": "Economía y Evaluación de las Políticas Sociales",
    "c": 10,
    "r": "(EAE210B y EAS201A) o (EAE210B y EAA1520) o (EAE2110 y EAS201A) o (EAE2110 y EAA1520)"
   },
   {
    "s": "EAE282B",
    "n": "Historia Económica de Chile",
    "c": 10,
    "r": "EAE2110 o EAE210B",
    "eq": [
     "EAE285A"
    ]
   },
   {
    "s": "EAE285A",
    "n": "Historia del Pensamiento Economico",
    "c": 10,
    "r": "EAE2110 o EAE210B",
    "eq": [
     "EAE282B"
    ]
   },
   {
    "s": "EAE286A",
    "n": "Experiencias Economicas Comparadas: Europa, America Latina y Asia",
    "c": 10,
    "r": "EAE130A o EAE1220"
   },
   {
    "s": "EAE273A",
    "n": "Protección de la Libre Competencia: Aspectos Económicos y Jurídicos",
    "c": 10,
    "r": "EAE210B o EAE2110"
   },
   {
    "s": "EAA2831",
    "n": "Creación y Dirección Estratégica de ONGs",
    "c": 10,
    "r": "(EAA2110 y EAA2240(c)) o (EAA2110 y EAA223A(c)) o (EAA240A y EAA2240(c)) o (EAA240A y EAA223A(c)) o (EAA213A o EAA1220)"
   },
   {
    "s": "EAA2461",
    "n": "Principios de la Seguridad Publica: Teoria y Practica",
    "c": 10,
    "r": "EAA2410 o EAA200A o EAA200B"
   },
   {
    "s": "EAA2462",
    "n": "Prevencion del Delito Basada en Evidencia: Herramientas y Aplicaciones",
    "c": 10,
    "r": "EAA2410 o EAA200A o EAA200B"
   },
   {
    "s": "EAE2731",
    "n": "Inteligencia Artificial, Libre Competencia y Organizaciones",
    "c": 10,
    "r": "EAE2120 o EAE211B"
   }
  ]
 },
 "PP": {
  "nombre": "Minor en Políticas Públicas",
  "codigo": "N124",
  "descripcion": "Amplía conocimientos teóricos y prácticos de políticas públicas integrando la Economía con otras ciencias sociales.",
  "regla": "10 créditos de cursos mínimos + 40 créditos de la lista.",
  "cursos": [
   {
    "s": "EAE262B",
    "n": "Economía y Evaluación de las Políticas Sociales",
    "c": 10,
    "r": "(EAE210B y EAS201A) o (EAE210B y EAA1520) o (EAE2110 y EAS201A) o (EAE2110 y EAA1520)",
    "m": 1
   },
   {
    "s": "EAE2305",
    "n": "Políticas Públicas para el Desarrollo",
    "c": 10,
    "r": "EAA1520 y EAE2110",
    "m": 1
   },
   {
    "s": "EAE203C",
    "n": "Políticas de Productividad: Análisis Económico e Impacto para las Empresas",
    "c": 10,
    "r": "(EAE250A y EAE210B) o (EAE2510 y EAE210B) o (EAE250A y EAE2110) o (EAE2510 y EAE2110)",
    "eq": [
     "EAE2031"
    ]
   },
   {
    "s": "EAE2031",
    "n": "Productividad: Políticas Públicas y su Impacto en las Empresas",
    "c": 10,
    "r": "(EAE2510 o EAE250A) y (EAE2110 o EAE210B)",
    "eq": [
     "EAE203C"
    ]
   },
   {
    "s": "EAE207A",
    "n": "Economía Chilena: La Economía Chilena en el Siglo XXI",
    "c": 10,
    "r": "EAE130A o EAE1220",
    "eq": [
     "EAE2605"
    ]
   },
   {
    "s": "EAE2605",
    "n": "Desafíos para el Desarrollo Económico de Chile",
    "c": 10,
    "r": "(EAE210B o EAE2110) y (EAE220D o EAE2210)",
    "eq": [
     "EAE207A"
    ]
   },
   {
    "s": "EAE224A",
    "n": "Topicos en Regulación Financiera",
    "c": 10,
    "r": "EAE210B o EAE2110"
   },
   {
    "s": "EAE235B",
    "n": "Economia de la Salud",
    "c": 10,
    "r": "(EAE250A y EAE210B) o (EAE2510 y EAE210B) o (EAE250A y EAE2110) o (EAE2510 y EAE2110)"
   },
   {
    "s": "EAE235A",
    "n": "Economia Laboral",
    "c": 10,
    "r": "(EAE210B y EAE250A) o (EAE210B y EAE2510) o (EAE2110 y EAE250A) o (EAE2110 y EAE2510)",
    "eq": [
     "EAE2306"
    ]
   },
   {
    "s": "EAE2306",
    "n": "Mercado Laboral, Participación y Equidad",
    "c": 10,
    "r": "(EAE210B y EAE250A) o (EAE210B y EAE2510) o (EAE2110 y EAE250A) o (EAE2110 y EAE2510)",
    "eq": [
     "EAE235A"
    ]
   },
   {
    "s": "EAE239A",
    "n": "Economía de las Artes y Política Cultural",
    "c": 10,
    "r": "(EAE250A o EAE2510) y (EAE2110 o EAE210B)"
   },
   {
    "s": "EAE273A",
    "n": "Protección de la Libre Competencia: Aspectos Económicos y Jurídicos",
    "c": 10,
    "r": "EAE210B o EAE2110"
   },
   {
    "s": "EAE276A",
    "n": "Economía Política",
    "c": 10,
    "r": "(EAS200A y EAE120A) o (EAA1510 y EAE120A) o (EAS200A y EAE1210) o (EAA1510 y EAE1210)",
    "eq": [
     "EAE2275"
    ]
   },
   {
    "s": "EAE2275",
    "n": "Economía Política",
    "c": 10,
    "r": "EAE2210 o EAE220D",
    "eq": [
     "EAE276A"
    ]
   },
   {
    "s": "EAE283A",
    "n": "Desarrollo Economico en America Latina",
    "c": 10,
    "r": "EAE221B(c) o EAE2220(c)",
    "eq": [
     "EAE2215"
    ]
   },
   {
    "s": "EAE2215",
    "n": "Desarrollo Económico y Sustentable en América Latina",
    "c": 10,
    "r": "EAE221B(c) o EAE2220(c)",
    "eq": [
     "EAE283A"
    ]
   },
   {
    "s": "EAE285A",
    "n": "Historia del Pensamiento Economico",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAE286A",
    "n": "Experiencias Economicas Comparadas: Europa, America Latina y Asia",
    "c": 10,
    "r": "EAE130A o EAE1220"
   },
   {
    "s": "EAE295C",
    "n": "Medio Ambiente y Economia de Recursos Naturales",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2111",
    "n": "Pensiones y Políticas Públicas",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAE2113",
    "n": "Economía del Comportamiento",
    "c": 10,
    "r": "(EAE1220 o EAE130A) y (EAE2510(c) o EAE250A(c))"
   },
   {
    "s": "EAE2211",
    "n": "Desafíos Macroeconómicos en Países Emergentes",
    "c": 10,
    "r": "(EAE2510 o EAE250A) y (EAE2210 o EAE220D)"
   },
   {
    "s": "EAE2216",
    "n": "Desarrollo Sustentable y Capital Natural",
    "c": 10,
    "r": "EAE2110 y EAE2210"
   },
   {
    "s": "EAE2221",
    "n": "Tópicos de Crecimiento Económico",
    "c": 10,
    "r": "(EAE220D y EAE250A) o (EAE2210 y EAE2510) o (EAE220D y EAE2510) o (EAE2210 y EAE250A) o (EAE220B y EAE250A) o (EAE220B y EAE2510)"
   },
   {
    "s": "EAE2223",
    "n": "Sustentabilidad: ¿Cómo Alcanzar un Desarrollo Económico, Social y Sostenible?",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2210 o EAE220D) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2235",
    "n": "La Economía Contemporánea de Asia",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2210 o EAE220D)"
   },
   {
    "s": "EAE2301",
    "n": "Regulación Económica en Chile: ¿Cómo, cuándo y por qué?",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAE2421",
    "n": "Comercio Internacional: Teoría y Política Económica",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAE2615",
    "n": "Política Pública y acción contra la Pobreza",
    "c": 10,
    "r": "(EAE2210 o EAE220D) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2411",
    "n": "Economics of Global Competition",
    "c": 10,
    "r": "(EAE2120 o EAE211B) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2415",
    "n": "International Trade in a Global Economy",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2412",
    "n": "Work in a Global Economy: Labor Markets and The Future of Work",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2731",
    "n": "Inteligencia Artificial, Libre Competencia y Organizaciones",
    "c": 10,
    "r": "EAE2120 o EAE211B"
   },
   {
    "s": "GOB2001",
    "n": "Instituciones Políticas: Democracia y Desarrollo",
    "c": 10,
    "r": ""
   },
   {
    "s": "GOB2004",
    "n": "Segregación y Desigualdad en la Ciudad",
    "c": 10,
    "r": ""
   },
   {
    "s": "GOB2005",
    "n": "Desigualdad",
    "c": 10,
    "r": ""
   },
   {
    "s": "EAE231A",
    "n": "Economía y Filosofía",
    "c": 10,
    "r": "(EAE210B y EAE250A(c)) o (EAE210B y EAE2510(c)) o (EAE2110 y EAE250A(c)) o (EAE2110 y EAE2510(c))",
    "eq": [
     "EAE2311"
    ]
   },
   {
    "s": "EAE2311",
    "n": "Economía y Filosofía: Diálogo para Dilemas Sociales",
    "c": 10,
    "r": "EAE210B o EAE2110",
    "eq": [
     "EAE231A"
    ]
   },
   {
    "s": "EAE260B",
    "n": "Economia y Pobreza",
    "c": 10,
    "r": ""
   }
  ]
 },
 "SUS": {
  "nombre": "Minor en Sustentabilidad para la Empresa y la Economía",
  "codigo": "N166",
  "descripcion": "Profundiza en sustentabilidad (ESG, ODS) aplicada a empresas privadas y organizaciones públicas.",
  "regla": "10 créditos de cursos mínimos + 40 créditos de la lista.",
  "cursos": [
   {
    "s": "EAE2223",
    "n": "Sustentabilidad: ¿Cómo Alcanzar un Desarrollo Económico, Social y Sostenible?",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2210 o EAE220D) y (EAE2510 o EAE250A)",
    "m": 1
   },
   {
    "s": "EAA2402",
    "n": "Sostenibilidad Empresarial",
    "c": 10,
    "r": "EAA2410 o EAA200B o EAA200A",
    "m": 1
   },
   {
    "s": "EAA2105",
    "n": "Inclusión Laboral",
    "c": 5,
    "r": "EAA2410 o EAA200A o EAA200B"
   },
   {
    "s": "EAA2811",
    "n": "Gestión de Empresas sin Fines de Lucro",
    "c": 10,
    "r": "(EAA2110 y EAA2240(c)) o (EAA2110 y EAA223A(c)) o (EAA240A y EAA2240(c)) o (EAA240A y EAA223A(c)) o EAA213A",
    "eq": [
     "EAA2821"
    ]
   },
   {
    "s": "EAA2821",
    "n": "Gestión Estratégica de Fundaciones",
    "c": 10,
    "r": "(EAA2110 y EAA2240(c)) o (EAA2110 y EAA223A(c)) o (EAA240A y EAA2240C(c)) o (EAA240A y EAA223A(c)) o EAA213A",
    "eq": [
     "EAA2811",
     "EAA2831"
    ]
   },
   {
    "s": "EAA2831",
    "n": "Creación y Dirección Estratégica de ONGs",
    "c": 10,
    "r": "(EAA2110 y EAA2240(c)) o (EAA2110 y EAA223A(c)) o (EAA240A y EAA2240(c)) o (EAA240A y EAA223A(c)) o (EAA213A o EAA1220)",
    "eq": [
     "EAA2821"
    ]
   },
   {
    "s": "EAA2841",
    "n": "Sociedad Civil y Filantropía",
    "c": 10,
    "r": "EAA2230 o EAA2410 o EAA218A o EAA200B"
   },
   {
    "s": "EAE2111",
    "n": "Pensiones y Políticas Públicas",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAE2211",
    "n": "Desafíos Macroeconómicos en Países Emergentes",
    "c": 10,
    "r": "(EAE2510 o EAE250A) y (EAE2210 o EAE220D)"
   },
   {
    "s": "EAE2215",
    "n": "Desarrollo Económico y Sustentable en América Latina",
    "c": 10,
    "r": "EAE221B(c) o EAE2220(c)"
   },
   {
    "s": "EAE2221",
    "n": "Tópicos de Crecimiento Económico",
    "c": 10,
    "r": "(EAE220D y EAE250A) o (EAE2210 y EAE2510) o (EAE220D y EAE2510) o (EAE2210 y EAE250A) o (EAE220B y EAE250A) o (EAE220B y EAE2510)"
   },
   {
    "s": "EAE2305",
    "n": "Políticas Públicas para el Desarrollo",
    "c": 10,
    "r": "EAA1520 y EAE2110"
   },
   {
    "s": "EAE2306",
    "n": "Mercado Laboral, Participación y Equidad",
    "c": 10,
    "r": "(EAE210B y EAE250A) o (EAE210B y EAE2510) o (EAE2110 y EAE250A) o (EAE2110 y EAE2510)"
   },
   {
    "s": "EAE2421",
    "n": "Comercio Internacional: Teoría y Política Económica",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAE2605",
    "n": "Desafíos para el Desarrollo Económico de Chile",
    "c": 10,
    "r": "(EAE210B o EAE2110) y (EAE220D o EAE2210)"
   },
   {
    "s": "EAE2615",
    "n": "Política Pública y acción contra la Pobreza",
    "c": 10,
    "r": "(EAE2210 o EAE220D) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE262B",
    "n": "Economía y Evaluación de las Políticas Sociales",
    "c": 10,
    "r": "(EAE210B y EAS201A) o (EAE210B y EAA1520) o (EAE2110 y EAS201A) o (EAE2110 y EAA1520)"
   },
   {
    "s": "EAA2461",
    "n": "Principios de la Seguridad Publica: Teoria y Practica",
    "c": 10,
    "r": "EAA2410 o EAA200A o EAA200B"
   },
   {
    "s": "EAE2216",
    "n": "Desarrollo Sustentable y Capital Natural",
    "c": 10,
    "r": "EAE2110 y EAE2210"
   },
   {
    "s": "EAA2462",
    "n": "Prevencion del Delito Basada en Evidencia: Herramientas y Aplicaciones",
    "c": 10,
    "r": "EAA2410 o EAA200A o EAA200B"
   },
   {
    "s": "EAE2412",
    "n": "Work in a Global Economy: Labor Markets and The Future of Work",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2731",
    "n": "Inteligencia Artificial, Libre Competencia y Organizaciones",
    "c": 10,
    "r": "EAE2120 o EAE211B"
   }
  ]
 },
 "IBE": {
  "nombre": "Minor en International Business and Economics",
  "codigo": "N422",
  "descripcion": "Economía, estrategia, marketing y finanzas para entender y gestionar empresas en contextos globales.",
  "regla": "10 créditos de cursos mínimos + 40 créditos de la lista. Solo cuentan los cursos dictados en inglés. Confirma el listado en la intranet.",
  "cursos": [
   {
    "s": "EAA2710",
    "n": "International Business for a Global World",
    "c": 10,
    "r": "EAA2410 o EAA200A o EAA200B",
    "m": 1
   },
   {
    "s": "EAE2415",
    "n": "International Trade in a Global Economy",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2510 o EAE250A)",
    "m": 1
   },
   {
    "s": "EAA2225",
    "n": "Finanzas Internacionales",
    "c": 10,
    "r": "EAA2210",
    "nota": "Tiene que ser la sección en inglés."
   },
   {
    "s": "EAA2350",
    "n": "International Marketing",
    "c": 10,
    "r": ""
   },
   {
    "s": "EAE2411",
    "n": "Economics of Global Competition",
    "c": 10,
    "r": "(EAE2120 o EAE211B) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2412",
    "n": "Work in a Global Economy: Labor Markets and The Future of Work",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2510 o EAE250A)"
   }
  ]
 },
 "LIB": {
  "nombre": "Optativos de Profundización (sin minor)",
  "codigo": "",
  "descripcion": "En vez de un minor, puedes tomar cursos del listado de optativos de profundización para la Licenciatura.",
  "regla": "Al menos 5 cursos y 50 créditos del listado.",
  "cursos": [
   {
    "s": "EAA200E",
    "n": "Decisiones Difíciles",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAA205B",
    "n": "Tópicos en Toma de Decisiones y Racionalidad",
    "c": 10,
    "r": "EAS200A o PSI2301 o EYP2212 o EYP2214 o EYP2216 o PSB410A o EYP2310 o EAA1510"
   },
   {
    "s": "EAA206F",
    "n": "Inversión y Gestión Inmobiliaria",
    "c": 10,
    "r": "EAA213A o EAA1220"
   },
   {
    "s": "EAA207C",
    "n": "Estrategia de la Innovación",
    "c": 10,
    "r": "EAA200B o EAA2420 o EAE2130"
   },
   {
    "s": "EAA209C",
    "n": "Estrategias de Negociación",
    "c": 10,
    "r": "EAA2410 o EAA200B o (EAA201E y EAA210E)"
   },
   {
    "s": "EAA209D",
    "n": "Fundamentos del Emprendimiento y la Innovación",
    "c": 10,
    "r": "EAA2410 o EAA200B o EAA201E",
    "eq": [
     "EAA2091"
    ]
   },
   {
    "s": "EAA2091",
    "n": "Fundamentos de la Teoría y Práctica de la Innovación",
    "c": 10,
    "r": "EAA208E o (EAA2410 y EAA2310) o (EAA2410 y EAA230A) o (EAA200B y EAA2310) o (EAA200B y EAA230A)",
    "eq": [
     "EAA209D"
    ]
   },
   {
    "s": "EAA209L",
    "n": "Design Thinking para los Negocios",
    "c": 10,
    "r": "EAA200A o EAA201E o EAA2410"
   },
   {
    "s": "EAA2071",
    "n": "Ecosistemas de Innovación y Emprendimiento",
    "c": 5,
    "r": "EAA208E o (EAA2310 y EAA2410)",
    "eq": [
     "EAA2080"
    ]
   },
   {
    "s": "EAA2080",
    "n": "Innovación Sistémica y Ecosistemas de Emprendimiento",
    "c": 10,
    "r": "EAA208E o (EAA2410 o EAA200B) y (EAA2310 o EAA230A)",
    "eq": [
     "EAA2071"
    ]
   },
   {
    "s": "EAA2075",
    "n": "Financiamiento de Startups",
    "c": 5,
    "r": "EAA2210 o EAA220B"
   },
   {
    "s": "EAA2079",
    "n": "Metodologías Ágiles para la Innovación Organizacional",
    "c": 5,
    "r": "(EAA2410 y EAA2310) o (EAA2410 y EAA230A) o (EAA200B y EAA2310) o (EAA200B y EAA230A)"
   },
   {
    "s": "EAA2081",
    "n": "Gestión de la Innovación",
    "c": 5,
    "r": "EAA208E o (EAA2410 y EAA2310)"
   },
   {
    "s": "EAA2092",
    "n": "Innovación y Cambio Climático",
    "c": 5,
    "r": "EAA2210 y (EAA2310 o EAA230A)"
   },
   {
    "s": "EAA2095",
    "n": "Prototyping and Testing Business Ideas",
    "c": 5,
    "r": "(EAA2410 o EAA200B) y (EAA2310 o EAA230A)"
   },
   {
    "s": "EAA222F",
    "n": "Mercado de Capitales",
    "c": 10,
    "r": "EAA213A o EAA1220"
   },
   {
    "s": "EAA224A",
    "n": "Seminario de Finanzas",
    "c": 10,
    "r": "(EAA1220 y EAE2210) o (EAA213A y EAE2210) o (EAA1220 y EAE220D) o (EAA213A y EAE220D)"
   },
   {
    "s": "EAA2105",
    "n": "Inclusión Laboral",
    "c": 5,
    "r": "EAA2410 o EAA200A o EAA200B"
   },
   {
    "s": "EAA2225",
    "n": "Finanzas Internacionales",
    "c": 10,
    "r": "EAA2210"
   },
   {
    "s": "EAA2234",
    "n": "Fintech: Aplicaciones Financieras",
    "c": 10,
    "r": "EAA2210"
   },
   {
    "s": "EAA2235",
    "n": "Tópicos en Finanzas Corporativas",
    "c": 10,
    "r": "EAA2210"
   },
   {
    "s": "EAA2245",
    "n": "Inversiones de Renta Fija",
    "c": 10,
    "r": "(EAA220B o EAA220A) o EAA2210"
   },
   {
    "s": "EAA2260",
    "n": "Valoración Financiera de Empresas",
    "c": 10,
    "r": "EAA2210 o (EAA220B o EAA220A)"
   },
   {
    "s": "EAA2402",
    "n": "Sostenibilidad Empresarial",
    "c": 10,
    "r": "EAA2410 o EAA200B o EAA200A"
   },
   {
    "s": "EAA2420",
    "n": "Estrategia Competitiva",
    "c": 10,
    "r": "(EAA2410 y EAE2120) o (EAA2410 y EAE211B)"
   },
   {
    "s": "EAA2811",
    "n": "Gestión de Empresas sin Fines de Lucro",
    "c": 10,
    "r": "(EAA2110 y EAA2240(c)) o (EAA2110 y EAA223A(c)) o (EAA240A y EAA2240(c)) o (EAA240A y EAA223A(c)) o EAA213A",
    "eq": [
     "EAA2821"
    ]
   },
   {
    "s": "EAA2821",
    "n": "Gestión Estratégica de Fundaciones",
    "c": 10,
    "r": "(EAA2110 y EAA2240(c)) o (EAA2110 y EAA223A(c)) o (EAA240A y EAA2240C(c)) o (EAA240A y EAA223A(c)) o EAA213A",
    "eq": [
     "EAA2811",
     "EAA2831"
    ]
   },
   {
    "s": "EAA2831",
    "n": "Creación y Dirección Estratégica de ONGs",
    "c": 10,
    "r": "(EAA2110 y EAA2240(c)) o (EAA2110 y EAA223A(c)) o (EAA240A y EAA2240(c)) o (EAA240A y EAA223A(c)) o (EAA213A o EAA1220)",
    "eq": [
     "EAA2821"
    ]
   },
   {
    "s": "EAA2841",
    "n": "Sociedad Civil y Filantropía",
    "c": 10,
    "r": "EAA2230 o EAA2410 o EAA218A o EAA200B"
   },
   {
    "s": "EAA284A",
    "n": "Derecho de la Empresa",
    "c": 10,
    "r": "EAA218A o EAA210E o EAA2230"
   },
   {
    "s": "EAE207A",
    "n": "Economía Chilena: La Economía Chilena en el Siglo XXI",
    "c": 10,
    "r": "EAE130A o EAE1220",
    "eq": [
     "EAE2605"
    ]
   },
   {
    "s": "EAE2605",
    "n": "Desafíos para el Desarrollo Económico de Chile",
    "c": 10,
    "r": "(EAE210B o EAE2110) y (EAE220D o EAE2210)",
    "eq": [
     "EAE207A"
    ]
   },
   {
    "s": "EAE2130",
    "n": "Competencia y Mercado",
    "c": 10,
    "r": "EAE2120 o EAE211B"
   },
   {
    "s": "EAE223A",
    "n": "Politicas Macroeconomicas",
    "c": 10,
    "r": "EAE221B o EAE2220"
   },
   {
    "s": "EAE2216",
    "n": "Desarrollo Sustentable y Capital Natural",
    "c": 10,
    "r": "EAE2110 y EAE2210"
   },
   {
    "s": "EAE2228",
    "n": "Tópicos Macrofinancieros En Los Mercados Globales",
    "c": 10,
    "r": "EAE2110 y EAE2210 y EAA2210"
   },
   {
    "s": "EAE2235",
    "n": "La Economía Contemporánea de Asia",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2210 o EAE220D)"
   },
   {
    "s": "EAE276A",
    "n": "Economía Política",
    "c": 10,
    "r": "(EAS200A y EAE120A) o (EAA1510 y EAE120A) o (EAS200A y EAE1210) o (EAA1510 y EAE1210)",
    "eq": [
     "EAE2275"
    ]
   },
   {
    "s": "EAE2275",
    "n": "Economía Política",
    "c": 10,
    "r": "EAE2210 o EAE220D",
    "eq": [
     "EAE276A"
    ]
   },
   {
    "s": "EAE2301",
    "n": "Regulación Económica en Chile: ¿Cómo, cuándo y por qué?",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAE224A",
    "n": "Topicos en Regulación Financiera",
    "c": 10,
    "r": "EAE210B o EAE2110"
   },
   {
    "s": "EAE226A",
    "n": "Topicos en Microeconomia Aplicada",
    "c": 10,
    "r": "EAE210B o EAE2110"
   },
   {
    "s": "EAE231A",
    "n": "Economía y Filosofía",
    "c": 10,
    "r": "(EAE210B y EAE250A(c)) o (EAE210B y EAE2510(c)) o (EAE2110 y EAE250A(c)) o (EAE2110 y EAE2510(c))",
    "eq": [
     "EAE2311"
    ]
   },
   {
    "s": "EAE2311",
    "n": "Economía y Filosofía: Diálogo para Dilemas Sociales",
    "c": 10,
    "r": "EAE210B o EAE2110",
    "eq": [
     "EAE231A"
    ]
   },
   {
    "s": "EAE235A",
    "n": "Economia Laboral",
    "c": 10,
    "r": "(EAE210B y EAE250A) o (EAE210B y EAE2510) o (EAE2110 y EAE250A) o (EAE2110 y EAE2510)",
    "eq": [
     "EAE2306"
    ]
   },
   {
    "s": "EAE2306",
    "n": "Mercado Laboral, Participación y Equidad",
    "c": 10,
    "r": "(EAE210B y EAE250A) o (EAE210B y EAE2510) o (EAE2110 y EAE250A) o (EAE2110 y EAE2510)",
    "eq": [
     "EAE235A"
    ]
   },
   {
    "s": "EAE235B",
    "n": "Economia de la Salud",
    "c": 10,
    "r": "(EAE250A y EAE210B) o (EAE2510 y EAE210B) o (EAE250A y EAE2110) o (EAE2510 y EAE2110)"
   },
   {
    "s": "EAE239A",
    "n": "Economía de las Artes y Política Cultural",
    "c": 10,
    "r": "(EAE250A o EAE2510) y (EAE2110 o EAE210B)"
   },
   {
    "s": "EAE253B",
    "n": "Economía y Ciencia de los Datos",
    "c": 10,
    "r": "(EAE250A y EAE210B) o (EAE2510 y EAE210B) o (EAE250A y EAE2110) o (EAE2510 y EAE2110)"
   },
   {
    "s": "EAE262B",
    "n": "Economía y Evaluación de las Políticas Sociales",
    "c": 10,
    "r": "(EAE210B y EAS201A) o (EAE210B y EAA1520) o (EAE2110 y EAS201A) o (EAE2110 y EAA1520)"
   },
   {
    "s": "EAE241C",
    "n": "Crisis Financiera",
    "c": 10,
    "r": "EAE221B o EAE2220"
   },
   {
    "s": "EAE271C",
    "n": "Economia Publica",
    "c": 10,
    "r": "EAE211B o EAE2120"
   },
   {
    "s": "EAE283A",
    "n": "Desarrollo Economico en America Latina",
    "c": 10,
    "r": "EAE221B(c) o EAE2220(c)",
    "eq": [
     "EAE2215"
    ]
   },
   {
    "s": "EAE2215",
    "n": "Desarrollo Económico y Sustentable en América Latina",
    "c": 10,
    "r": "EAE221B(c) o EAE2220(c)",
    "eq": [
     "EAE283A"
    ]
   },
   {
    "s": "EAE285A",
    "n": "Historia del Pensamiento Economico",
    "c": 10,
    "r": "EAE2110 o EAE210B",
    "eq": [
     "EAE282B"
    ]
   },
   {
    "s": "EAE286A",
    "n": "Experiencias Economicas Comparadas: Europa, America Latina y Asia",
    "c": 10,
    "r": "EAE130A o EAE1220"
   },
   {
    "s": "EAE295C",
    "n": "Medio Ambiente y Economia de Recursos Naturales",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE299A",
    "n": "Economia 200",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2210 o EAE220D) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2111",
    "n": "Pensiones y Políticas Públicas",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAE2113",
    "n": "Economía del Comportamiento",
    "c": 10,
    "r": "(EAE1220 o EAE130A) y (EAE2510(c) o EAE250A(c))"
   },
   {
    "s": "EAE2131",
    "n": "Tópicos en Energía y Medioambiente",
    "c": 10,
    "r": "(EAE210B y EAE250A) o (EAE2110 y EAE2510) o (EAE210B y EAE2510) o (EAE2110 y EAE250A)"
   },
   {
    "s": "EAE2211",
    "n": "Desafíos Macroeconómicos en Países Emergentes",
    "c": 10,
    "r": "(EAE2510 o EAE250A) y (EAE2210 o EAE220D)"
   },
   {
    "s": "EAE2221",
    "n": "Tópicos de Crecimiento Económico",
    "c": 10,
    "r": "(EAE220D y EAE250A) o (EAE2210 y EAE2510) o (EAE220D y EAE2510) o (EAE2210 y EAE250A) o (EAE220B y EAE250A) o (EAE220B y EAE2510)"
   },
   {
    "s": "EAE2222",
    "n": "Tópicos de Política Económica",
    "c": 10,
    "r": "EAE220D o EAE2210 o EAE220B o EAE2220 o EAE221B"
   },
   {
    "s": "EAE2305",
    "n": "Políticas Públicas para el Desarrollo",
    "c": 10,
    "r": "EAA1520 y EAE2110"
   },
   {
    "s": "EAE2421",
    "n": "Comercio Internacional: Teoría y Política Económica",
    "c": 10,
    "r": "EAE2110 o EAE210B"
   },
   {
    "s": "EAE2521",
    "n": "Economía de los Sistemas Blockchain",
    "c": 10,
    "r": "EAE210B o EAE2110"
   },
   {
    "s": "EAE2615",
    "n": "Política Pública y acción contra la Pobreza",
    "c": 10,
    "r": "(EAE2210 o EAE220D) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE3210",
    "n": "Macroeconomía Internacional",
    "c": 10,
    "r": "(EAE2120 y EAE2220) o (EAE211B y EAE2220) o (EAE2120 y EAE221B) o (EAE211B y EAE221B)"
   },
   {
    "s": "EAA2461",
    "n": "Principios de la Seguridad Publica: Teoria y Practica",
    "c": 10,
    "r": "EAA2410 o EAA200A o EAA200B"
   },
   {
    "s": "EAA2018",
    "n": "Estrategias Competitivas en Plataformas Digitales",
    "c": 10,
    "r": "EAA2410 y EAE2510 y EAF2010"
   },
   {
    "s": "EAA2710",
    "n": "International Business for a Global World",
    "c": 10,
    "r": "EAA2410 o EAA200A o EAA200B"
   },
   {
    "s": "EAE2411",
    "n": "Economics of Global Competition",
    "c": 10,
    "r": "(EAE2120 o EAE211B) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2415",
    "n": "International Trade in a Global Economy",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAA2462",
    "n": "Prevencion del Delito Basada en Evidencia: Herramientas y Aplicaciones",
    "c": 10,
    "r": "EAA2410 o EAA200A o EAA200B"
   },
   {
    "s": "EAE2412",
    "n": "Work in a Global Economy: Labor Markets and The Future of Work",
    "c": 10,
    "r": "(EAE2110 o EAE210B) y (EAE2510 o EAE250A)"
   },
   {
    "s": "EAE2731",
    "n": "Inteligencia Artificial, Libre Competencia y Organizaciones",
    "c": 10,
    "r": "EAE2120 o EAE211B"
   },
   {
    "s": "EAE203C",
    "n": "Políticas de Productividad: Análisis Económico e Impacto para las Empresas",
    "c": 10,
    "r": "(EAE250A y EAE210B) o (EAE2510 y EAE210B) o (EAE250A y EAE2110) o (EAE2510 y EAE2110)",
    "eq": [
     "EAE2031"
    ]
   },
   {
    "s": "EAE2031",
    "n": "Productividad: Políticas Públicas y su Impacto en las Empresas",
    "c": 10,
    "r": "(EAE2510 o EAE250A) y (EAE2110 o EAE210B)",
    "eq": [
     "EAE203C"
    ]
   },
   {
    "s": "EAE260B",
    "n": "Economia y Pobreza",
    "c": 10,
    "r": ""
   },
   {
    "s": "EAE273A",
    "n": "Protección de la Libre Competencia: Aspectos Económicos y Jurídicos",
    "c": 10,
    "r": "EAE210B o EAE2110"
   },
   {
    "s": "EAE282B",
    "n": "Historia Económica de Chile",
    "c": 10,
    "r": "EAE2110 o EAE210B",
    "eq": [
     "EAE285A"
    ]
   },
   {
    "s": "EAA2072",
    "n": "Innovación y Tecnologías Emergentes",
    "c": 5,
    "r": "EAA208E o (EAA2310 y EAA2410)"
   }
  ]
 }
};
