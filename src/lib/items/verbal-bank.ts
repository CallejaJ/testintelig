/**
 * Banco verbal en español (borrador v0).
 * Pendiente de revisión independiente por 2 personas antes de la fase 1 de calibración.
 * La primera opción de cada ítem es la correcta; el orden se baraja al presentarlo.
 */
export type VerbalType = "analogia" | "intruso" | "silogismo" | "relacion";

export interface VerbalSource {
  id: string;
  type: VerbalType;
  level: 1 | 2 | 3 | 4 | 5;
  stem: string;
  options: [string, string, string, string, string];
}

export const VERBAL_INSTRUCTIONS: Record<VerbalType, string> = {
  analogia: "Elige la palabra que completa la analogía.",
  intruso: "¿Qué palabra no pertenece al grupo?",
  silogismo: "Si las premisas son ciertas, ¿qué conclusión se sigue necesariamente?",
  relacion: "Elige la palabra que mejor completa la frase.",
};

export const VERBAL_BANK: VerbalSource[] = [
  // Nivel 1
  { id: "v01", type: "analogia", level: 1, stem: "Pájaro es a nido como abeja es a…", options: ["colmena", "miel", "flor", "aguijón", "enjambre"] },
  { id: "v02", type: "intruso", level: 1, stem: "manzana · pera · zanahoria · ciruela · melocotón", options: ["zanahoria", "manzana", "pera", "ciruela", "melocotón"] },
  { id: "v03", type: "analogia", level: 1, stem: "Frío es a calor como noche es a…", options: ["día", "luna", "oscuro", "sueño", "tarde"] },
  { id: "v04", type: "relacion", level: 1, stem: "El cirujano opera; el juez…", options: ["sentencia", "defiende", "acusa", "detiene", "legisla"] },
  { id: "v05", type: "intruso", level: 1, stem: "violín · guitarra · arpa · trompeta · violonchelo", options: ["trompeta", "violín", "guitarra", "arpa", "violonchelo"] },
  { id: "v06", type: "silogismo", level: 1, stem: "Todos los gatos son mamíferos. Misi es un gato.", options: ["Misi es un mamífero.", "Todos los mamíferos son gatos.", "Misi no es un mamífero.", "Algunos gatos no son mamíferos.", "No se puede concluir nada."] },
  // Nivel 2
  { id: "v07", type: "analogia", level: 2, stem: "Libro es a capítulo como edificio es a…", options: ["planta", "ladrillo", "arquitecto", "calle", "ciudad"] },
  { id: "v08", type: "intruso", level: 2, stem: "alegría · tristeza · ira · miedo · silla", options: ["silla", "alegría", "tristeza", "ira", "miedo"] },
  { id: "v09", type: "analogia", level: 2, stem: "Termómetro es a temperatura como balanza es a…", options: ["peso", "longitud", "tiempo", "volumen", "presión"] },
  { id: "v10", type: "relacion", level: 2, stem: "Lo contrario de «efímero» es…", options: ["duradero", "breve", "fugaz", "rápido", "frágil"] },
  { id: "v11", type: "intruso", level: 2, stem: "Madrid · Lisboa · Roma · Barcelona · París", options: ["Barcelona", "Madrid", "Lisboa", "Roma", "París"] },
  { id: "v12", type: "silogismo", level: 2, stem: "Ningún pez respira aire con pulmones. El salmón es un pez.", options: ["El salmón no respira aire con pulmones.", "El salmón respira aire con pulmones.", "Algunos peces respiran con pulmones.", "Todo lo que no tiene pulmones es pez.", "No se puede concluir nada."] },
  { id: "v13", type: "analogia", level: 2, stem: "Pintor es a pincel como escritor es a…", options: ["pluma", "libro", "papel", "lector", "novela"] },
  // Nivel 3
  { id: "v14", type: "analogia", level: 3, stem: "Semilla es a árbol como oruga es a…", options: ["mariposa", "hoja", "capullo", "insecto", "gusano"] },
  { id: "v15", type: "intruso", level: 3, stem: "sincero · honesto · franco · leal · hipócrita", options: ["hipócrita", "sincero", "honesto", "franco", "leal"] },
  { id: "v16", type: "relacion", level: 3, stem: "Un sinónimo de «perspicaz» es…", options: ["sagaz", "terco", "lento", "tímido", "descuidado"] },
  { id: "v17", type: "silogismo", level: 3, stem: "Algunos músicos son zurdos. Todos los zurdos usan tijeras especiales.", options: ["Algunos músicos usan tijeras especiales.", "Todos los músicos usan tijeras especiales.", "Ningún músico usa tijeras especiales.", "Todos los zurdos son músicos.", "Todos los que usan tijeras especiales son zurdos."] },
  { id: "v18", type: "analogia", level: 3, stem: "Sequía es a agua como hambre es a…", options: ["comida", "sed", "pobreza", "estómago", "cosecha"] },
  { id: "v19", type: "intruso", level: 3, stem: "kilómetro · metro · litro · centímetro · milímetro", options: ["litro", "kilómetro", "metro", "centímetro", "milímetro"] },
  { id: "v20", type: "relacion", level: 3, stem: "«Mitigar» un dolor significa…", options: ["aliviarlo", "provocarlo", "ignorarlo", "diagnosticarlo", "agravarlo"] },
  // Nivel 4
  { id: "v21", type: "analogia", level: 4, stem: "Prólogo es a epílogo como preludio es a…", options: ["desenlace", "obertura", "introducción", "melodía", "partitura"] },
  { id: "v22", type: "intruso", level: 4, stem: "metáfora · hipérbole · aliteración · sustantivo · personificación", options: ["sustantivo", "metáfora", "hipérbole", "aliteración", "personificación"] },
  { id: "v23", type: "silogismo", level: 4, stem: "Ningún reptil tiene plumas. Algunos animales con escamas son reptiles.", options: ["Algunos animales con escamas no tienen plumas.", "Ningún animal con escamas tiene plumas.", "Todos los animales con escamas son reptiles.", "Algunos reptiles tienen plumas.", "Todos los animales sin plumas son reptiles."] },
  { id: "v24", type: "analogia", level: 4, stem: "Avaro es a generoso como cobarde es a…", options: ["valiente", "miedoso", "tacaño", "prudente", "temerario"] },
  { id: "v25", type: "relacion", level: 4, stem: "Una afirmación «inverosímil» es…", options: ["difícil de creer", "falsa con certeza", "muy antigua", "demostrada", "contradictoria"] },
  { id: "v26", type: "intruso", level: 4, stem: "erudito · docto · instruido · sabio · ingenuo", options: ["ingenuo", "erudito", "docto", "instruido", "sabio"] },
  { id: "v27", type: "analogia", level: 4, stem: "Hielo es a agua como agua es a…", options: ["vapor", "mar", "lluvia", "frío", "nube"] },
  // Nivel 5
  { id: "v28", type: "silogismo", level: 5, stem: "Todos los A son B. Ningún C es B.", options: ["Ningún A es C.", "Algunos C son A.", "Todos los B son A.", "Algunos A son C.", "Todos los C son A."] },
  { id: "v29", type: "analogia", level: 5, stem: "Panacea es a remedio como utopía es a…", options: ["sociedad", "mentira", "sueño", "isla", "gobierno"] },
  { id: "v30", type: "relacion", level: 5, stem: "Una persona «pusilánime» es…", options: ["falta de ánimo y valor", "muy generosa", "de pocas palabras", "excesivamente orgullosa", "de salud frágil"] },
  { id: "v31", type: "silogismo", level: 5, stem: "Si llueve, el suelo se moja. El suelo no está mojado.", options: ["No ha llovido.", "Ha llovido.", "El suelo nunca se moja.", "Lloverá pronto.", "No se puede concluir nada."] },
  { id: "v32", type: "intruso", level: 5, stem: "efímero · fugaz · pasajero · perenne · transitorio", options: ["perenne", "efímero", "fugaz", "pasajero", "transitorio"] },
  { id: "v33", type: "analogia", level: 5, stem: "Arquitecto es a plano como compositor es a…", options: ["partitura", "orquesta", "sinfonía", "piano", "concierto"] },
  { id: "v34", type: "silogismo", level: 5, stem: "Si estudia, aprueba. Ha aprobado.", options: ["No se puede concluir que haya estudiado.", "Ha estudiado.", "No ha estudiado.", "Siempre aprueba.", "Aprobar implica estudiar."] },
];
