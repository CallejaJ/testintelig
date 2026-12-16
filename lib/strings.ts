// Interface strings. The test is Spanish-only (docs/decisions/0003-spanish-only-ui.md).
// Kept free of React so server code (metadata, structured data) can import it.

export const t = {
  legend:
    "Test de razonamiento gratuito y sin ánimo de lucro: 40 preguntas en unos 25 minutos, puntuadas con Teoría de Respuesta al Ítem y con su margen de error.",
  methodLink: "Método y licencias",
  footerBeta: "Versión beta",
  themeLight: "Activar modo claro",
  themeDark: "Activar modo oscuro",
  disclaimer:
    "Este test ofrece una estimación de tu capacidad de razonamiento con fines informativos. No es una evaluación clínica ni sustituye a una prueba administrada por un psicólogo colegiado (como WAIS o Stanford-Binet). No debe usarse para diagnósticos, decisiones educativas, laborales o legales.",
  marsAttribution:
    "Las matrices proceden del Matrix Reasoning Item Bank (MaRs-IB) de Chierchia, Fuhrmann, Knoll, Pi-Sunyer, Sakhardande y Blakemore (2019), Royal Society Open Science 6(10):190232, con licencia CC BY-NC. Parámetros TRI de Zorowitz, Chierchia, Blakemore y Daw (2023).",
  start: "Empezar el test",
  home: {
    eyebrow: "Gratis · sin registro · sin anuncios",
    titleLead: "Un test de razonamiento",
    titleAccent: "honesto",
    lead: "Te damos un CI estimado con su margen de error, calculado con Teoría de Respuesta al Ítem a partir de un banco de matrices calibrado en investigación.",
    howLink: "Cómo se puntúa",
    statQuestions: "preguntas",
    statMinutes: "minutos",
    statBlocks: "bloques",
    blocksTitle: "Cuatro bloques, cuatro formas de pensar",
    perItem: (sec: number) => `${sec} s por pregunta`,
    questions: (n: number) => `${n} preguntas`,
    adaptive: "Adaptativo",
    puzzleLabel: "Animación: una matriz de figuras se completa eligiendo la pieza que falta",
    beforeYouStart: "Antes de empezar.",
  },
  loading: "Cargando…",
  practice: "Práctica",
  /** One-line question shown above each item, by item kind (verbal items carry their own). */
  ask: {
    matrix: "¿Qué pieza completa la matriz?",
    series: "¿Qué número continúa la serie?",
    rotation: "¿Cuál es la misma figura, solo que girada?",
  },
  hud: {
    blocks: "Bloques del test",
    questionLabel: "Pregunta",
    short: { matrices: "Matrices", series: "Series", rotation: "Rotación", verbal: "Verbal" },
    question: (n: number, of: number) => `Pregunta ${n} de ${of}`,
    secondsLeft: (s: number) => `Quedan ${s} segundos`,
    soundOn: "Activar el sonido de la cuenta atrás",
    soundOff: "Silenciar la cuenta atrás",
  },
  continue: "Continuar",
  startPractice: "Empezar la práctica",
  restart: "Volver a empezar",
  error: (msg: string) => `Algo ha fallado: ${msg}`,
};
