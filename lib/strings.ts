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
  loading: "Cargando…",
  practice: "Práctica",
  continue: "Continuar",
  startPractice: "Empezar la práctica",
  restart: "Volver a empezar",
  error: (msg: string) => `Algo ha fallado: ${msg}`,
};
