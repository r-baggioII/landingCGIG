/* Contenido de la web CGIC.
   Los textos entre [corchetes] son datos pendientes: ver sección 13 del documento descriptivo. */
const COLOR = { prevenir: "#FFFF66", gestionar: "#FFC4A6", recuperar: "#CECEAA", micelio: "#FF4A4A" };

/* Personas por proyecto. Sin foto se muestran las iniciales.
   Para sumar una foto: guardarla en assets/equipo/ como nombre-apellido.jpg (cuadrada, de 480 px o más, con la cara al centro)
   y agregar foto: "nombre-apellido" a la persona.
   zoom (opcional, 1.12 si no se indica): acerca la foto en Quiénes somos, si la cara queda chica o se ve un borde. */
const EQUIPO = {
  bajar: [
    { nombre: "Sofía Gómez", rol: "Coordinadora de innovación psicosocial y resiliencia", foto: "sofia-gomez" },
    { nombre: "Abril Morcos", rol: "Especialista en investigación aplicada", foto: "abril-morcos", zoom: 1.25 },
    { nombre: "Pilar Sarmiento", rol: "Técnica en psicología" },
    { nombre: "Victoria", rol: "Técnica en psicología" },
    { nombre: "Belén Pereira", rol: "Técnica en sociología" }
  ],
  armar: [
    { nombre: "Carolina Mattioli", rol: "Especialista en diseño y hábitat", foto: "carolina-mattioli" },
    { nombre: "Florencia Arenas", rol: "Especialista en diseño e impacto social", foto: "florencia-arenas" },
    { nombre: "Máximo Krochik", rol: "Coordinación de desarrollo tecnológico y producto", foto: "maximo-krochik" },
    { nombre: "Rocío Espósito", rol: "Técnica en desarrollo industrial" }
  ],
  arteria: [
    { nombre: "Tadeo Inmerso", rol: "Coordinador de tecnología" },
    { nombre: "Gabriel Mangione", rol: "Especialista en desarrollo digital", foto: "gabriel-mangione" },
    { nombre: "Sofía Mosquera", rol: "Técnica en programación" }
  ],
  cinco: [
    { nombre: "Agustín Vega", rol: "Técnico ambiental y social" },
    { nombre: "Martina Meneguelli", rol: "Coordinadora de investigación aplicada y prospectiva", foto: "martina-meneguelli" },
    { nombre: "Nazareno", rol: "Técnico en geografía" }
  ],
  tt: [
    { nombre: "Carla Cuccia", rol: "Coordinadora de inteligencia geoespacial y análisis territorial", foto: "carla-cuccia" },
    { nombre: "Martina Blanco", rol: "Coordinación de investigación aplicada y análisis territorial", foto: "martina-blanco" },
    { nombre: "Germán Morales", rol: "Técnico en geografía" },
    { nombre: "Milagros Llopis Césares", rol: "Técnica en comunicación social" }
  ],
  /* Dirección: aparece en Quiénes somos, en la página CGIC y como equipo de Micelio. */
  micelio: [
    { nombre: "Ana Giménez Pozzoli", rol: "Cofundadora y directora ejecutiva", foto: "ana-gimenez-pozzoli" },
    { nombre: "Julieta Bascuñán Guevara", rol: "Cofundadora y directora de operaciones", foto: "julieta-bascunan-guevara" }
  ]
};

const TARJETAS_EQUIPO = [
  { id: "bajar", titulo: "Bajar la guardia" },
  { id: "armar", titulo: "Armar hogar" },
  { id: "arteria", titulo: "AR.terrIA" },
  { id: "cinco", titulo: "Cinco Plazas" },
  { id: "tt", titulo: "Termómetro territorial" }
];

/* El orden es el del slider. Los colores van intercalados, también entre el último y el primero. slug: dirección de la ficha (#proyectos/slug). */
const PROYECTOS = [
  { id: "glocal", slug: "mirada-glocal", nombre: "Mirada Glocal", etapa: "Prevenir", color: COLOR.prevenir,
    que: "Iniciativa de investigación y comunicación que conecta problemáticas globales con realidades territoriales para visibilizar desafíos e impulsar transformaciones.",
    alcance: "Es el espacio de comunicación y visibilización de los demás proyectos de CGIC y de temas de relevancia, para generar espacios de democratización de conocimientos y saberes. Por eso se conecta con todos los proyectos.",
    orgs: ["[A completar]"] },
  { id: "arteria", slug: "arterria", nombre: "AR.terrIA", etapa: "Gestionar", color: COLOR.gestionar,
    que: "Herramienta digital de inteligencia territorial que releva las necesidades en el territorio y digitaliza procesos y aportes.",
    alcance: "Visibiliza y agiliza la información que generan los demás proyectos. Con los índices de priorización de Termómetro Territorial identifica cómo eficientizar la gestión y la administración de recursos. Incluye una aplicación web para cargar y ver mapas y un formulario móvil para relevar en territorio, con estudiantes de dos escuelas secundarias.",
    orgs: ["Municipalidad de Godoy Cruz, a través del fondo Activá por el Clima (postulación)", "Dos escuelas secundarias"] },
  { id: "micelio", slug: "micelio", nombre: "Micelio", etapa: "Programa transversal", color: COLOR.micelio,
    que: "Programa transversal que fortalece y acompaña a gestores y organizaciones territoriales para facilitarles su gestión.",
    alcance: "Se conecta con todos los proyectos en la búsqueda de fortalecer a otras instituciones mapeadas. Con los Bomberos Voluntarios de la Ciudad de Mendoza, por ejemplo, hace un proceso de acompañamiento, identificación de necesidades y fortalecimiento institucional: no trabajamos con los bomberos para hacer cosas, sino para facilitar su trabajo diario.",
    orgs: ["Bomberos Voluntarios de la Ciudad de Mendoza"] },
  { id: "bajar", slug: "bajar-la-guardia", nombre: "Bajar la guardia", etapa: "Prevenir", color: COLOR.prevenir,
    que: "Metodología de inter-cuidado que fortalece las capacidades individuales y colectivas para construir entornos de cuidado y bienestar.",
    alcance: "Forma parte del programa Contención 360°. Acompaña con herramientas a los gestores territoriales y a las primeras líneas de la gestión de la emergencia, para facilitarles el trabajo. Se postuló al Fondo Juvenil de Acción Climática de la Ciudad de Mendoza.",
    orgs: ["Asociación Civil Valos, institución vinculante"] },
  { id: "tt", slug: "termometro-territorial", nombre: "Termómetro Territorial", etapa: "Gestionar", color: COLOR.gestionar,
    que: "Herramienta de inteligencia territorial que releva, sistematiza y georreferencia necesidades para orientar la toma de decisiones y priorizar respuestas.",
    alcance: "A través del Índice de Prioridad Territorial (IPT) permite identificar y jerarquizar territorios según sus necesidades y niveles de vulnerabilidad, facilitando una asignación más estratégica y eficiente de los recursos.",
    orgs: ["[A completar]"] },
  { id: "armar", slug: "armar-hogar-equipa", nombre: "Armar Hogar · EQUIPA", etapa: "Recuperar", color: COLOR.recuperar,
    que: "Programa de innovación circular que diseña y desarrolla mobiliario modular y equipamiento a partir de plástico reciclado.",
    alcance: "A través de su laboratorio de innovación aplicada EQUIPA da respuesta a necesidades habitacionales y comunitarias y acompaña procesos de recuperación territorial. Provee el equipamiento que otros proyectos ponen a disposición.",
    orgs: ["Asociación OIKOS Red Ambiental"] },
  { id: "cinco", slug: "cinco-plazas", nombre: "Cinco Plazas", etapa: "Micelio, transversal", color: COLOR.prevenir,
    que: "Plan participativo de gestión del riesgo sísmico para la Ciudad de Mendoza.",
    alcance: "Cadenas de impacto según la fórmula de riesgo del IPCC, mapeo participativo de zonas de mayor riesgo y rutas seguras, y una primera propuesta de plan presentada en un evento final. Es un espacio participativo de relevamiento para conocer cómo funciona una ciudad; entrega a AR.terrIA las rutas de evacuación y de gestión de donaciones y necesidades.",
    orgs: ["Asociación OIKOS Red Ambiental, institución vinculante", "Fondo Juvenil de Acción Climática (Bloomberg Philanthropies), al que se postuló"] },
  { id: "accion", slug: "accion-del-sur", nombre: "Acción del Sur", etapa: "Gestionar", color: COLOR.gestionar,
    que: "Gestión de donaciones masivas: plataforma de gestión y trazabilidad de donaciones que conecta aportantes con necesidades reales.",
    alcance: "Promueve una distribución más eficiente, transparente y territorializada de los recursos. Gestiona campañas de donaciones masivas en lugares externos al de la emergencia, a partir de las necesidades relevadas. Es una plataforma blockchain sobre la red Stellar.",
    orgs: ["Emprende U, que impulsa el proyecto"] }
];

/* [proyecto A, proyecto B, etiqueta corta (red), texto largo (por ahora no se muestra), principal]
   Las principales (true) van en rojo en el grafo de cada proyecto. */
const CONEXIONES = [
  ["glocal", "bajar", "Difunde herramientas de inter-cuidado", "Comunica y visibiliza el inter-cuidado y democratiza ese conocimiento."],
  ["glocal", "cinco", "Visibiliza el trabajo participativo", "Comunica y visibiliza el trabajo participativo sobre el riesgo sísmico."],
  ["glocal", "tt", "Comunica la priorización territorial", "Comunica y visibiliza cómo se prioriza el territorio."],
  ["glocal", "arteria", "Visibiliza información territorial", "Comunica y visibiliza lo que releva la herramienta."],
  ["glocal", "armar", "Difunde soluciones de hábitat", "Comunica y visibiliza las soluciones de mobiliario y hábitat."],
  ["glocal", "accion", "Visibiliza campañas de donaciones", "Comunica y visibiliza las campañas de donaciones."],
  ["bajar", "tt", "Comparte relevamientos y encuestas", "Comparten la entrevista y el encuestamiento, y buscan facilitar la gestión a las primeras líneas de la respuesta a la emergencia.", true],
  ["bajar", "cinco", "Reconoce necesidades de cada territorio", "Ambos tienen en cuenta los equipamientos y las necesidades específicas de cada territorio."],
  ["bajar", "arteria", "Digitaliza y hace visible información", "AR.terrIA es la herramienta que visibiliza y agiliza esa información."],
  ["cinco", "arteria", "Aporta rutas y procesos territoriales", "AR.terrIA digitaliza los procesos y los aportes de Cinco Plazas, que le entrega las rutas de evacuación y de gestión de donaciones y necesidades.", true],
  ["tt", "arteria", "Transfiere índices de priorización", "Termómetro Territorial le da a AR.terrIA los saberes y los índices de priorización territorial para eficientizar la gestión y la administración de recursos.", true],
  ["armar", "tt", "Define qué equipamiento distribuir y dónde", "Armar Hogar pone a disposición un producto específico y Termómetro Territorial define cómo se distribuye, a quién y con qué urgencia.", true],
  ["armar", "arteria", "Asigna equipamiento y recursos", "AR.terrIA hace la asignación de los recursos que provee Armar Hogar."],
  ["accion", "arteria", "Conecta necesidades con donaciones", "AR.terrIA releva la necesidad en el territorio y Acción del Sur gestiona campañas de donaciones con esas necesidades.", true],
  ["accion", "tt", "Prioriza necesidades para las campañas", "Termómetro Territorial prioriza las necesidades sobre las que se organizan las campañas."],
  ["accion", "armar", "Canaliza equipamiento modular", "Armar Hogar provee el equipamiento modular que las campañas pueden poner a disposición.", true],
  ["micelio", "glocal", "Visibiliza el acompañamiento", "Mirada Glocal comunica y visibiliza el trabajo de Micelio con las instituciones que acompaña."],
  ["micelio", "bajar", "Herramientas de inter-cuidado", "Bajar la guardia aporta herramientas de inter-cuidado a los equipos de las instituciones que Micelio fortalece."],
  ["micelio", "cinco", "Programa Micelio", "Cinco Plazas es parte del programa Micelio: su trabajo participativo con el territorio es una forma de fortalecer a las instituciones mapeadas.", true],
  ["micelio", "tt", "Información para el mapeo", "Termómetro Territorial aporta información y priorización territorial para acompañar a las instituciones mapeadas."],
  ["micelio", "arteria", "Digitaliza necesidades", "AR.terrIA digitaliza el mapeo y las necesidades de las instituciones que Micelio acompaña."],
  ["micelio", "accion", "Recursos para instituciones", "Acción del Sur canaliza donaciones hacia las necesidades de las instituciones mapeadas."],
  ["micelio", "armar", "Equipamiento para instituciones", "Armar Hogar provee equipamiento modular a las instituciones que Micelio fortalece."]
];

/* Línea del tiempo (ver trayecto.js).
   fotos: [archivo .webp en assets/fotos/ (sin extensión, 800 px de ancho), texto alternativo, encuadre dentro del círculo (opcional, "50% 50%" si no se indica)].
   La primera foto va en el círculo grande y las demás, hasta dos, en los chicos: de esas va también una copia de 280 px en assets/fotos/chicas/.
   Un hito sin fotos muestra su fecha dentro de un círculo amarillo. figura: "planes" dibuja el isotipo; va en el último. */
const HITOS = [
  { fecha: "2020–2025", titulo: "Primeras subvenciones y trabajo territorial", texto: "Dos subvenciones para el desarrollo de proyectos. Para sostener la estructura, talleres y cine-debates.",
    fotos: [["hito-cinedebate-1", "Equipo organizador del cine-debate"], ["hito-cinedebate-2", "Participantes del cine-debate al aire libre"], ["hito-taller-hub", "Mesa de trabajo en un taller"]] },
  { fecha: "2025", titulo: "Refugio Bioclimático e índice de vulnerabilidad", texto: "El Hub de Innovación Climática y Hábitat co-diseña el Refugio Bioclimático Comunitario, y se desarrolla el Índice de Vulnerabilidad de Riesgos ante Desastres en el marco del fondo juvenil de Luján de Cuyo.",
    fotos: [["hito-refugio-2", "Render del refugio bioclimático, vista exterior con invernadero"], ["hito-refugio-5", "Render del interior del refugio bioclimático"], ["hito-refugio-6", "Render del refugio bioclimático frente a la cordillera"]] },
  { fecha: "Antecedente", titulo: "Diagnóstico de incendios en Luján de Cuyo", texto: "Concluyó que el municipio tiene buenas herramientas de alerta temprana pero faltan estrategias preventivas con la comunidad. Derivó en un ciclo de formación para que la ciudadanía lea su territorio y sepa actuar.",
    fotos: [["hito-incendios-1", "Equipo de CGIC en una mesa de trabajo"], ["hito-incendios-2", "Equipo del proyecto con el certificado del fondo de acción climática"]] },
  { fecha: "Mayo 2026", titulo: "Smart City Expo Santiago del Estero", texto: "CGIC presenta su trabajo en resiliencia territorial y soluciones basadas en la naturaleza." },
  { fecha: "Ago–sep 2026", titulo: "Convocatorias de financiamiento", texto: "Postulaciones al Fondo Juvenil de Acción Climática en Ciudad de Mendoza, Godoy Cruz y Luján de Cuyo, y al concurso Banco Tu Futuro." },
  { fecha: "Nov 2026", titulo: "Los proyectos se ordenan en tres planes", texto: "Prevenir, Gestionar y Recuperar, más el programa transversal Micelio.", figura: "planes" }
];

/* Documentos y logros tomados de la versión anterior de la web (proyectos.html y trayectoria.html).
   portada: imagen .webp en assets/portadas/ (sin extensión, 640 px de ancho). */
const DRIVE = "https://drive.google.com/open?id=";
const DOCUMENTOS = {
  informes: [
    { titulo: "Informe de proceso Hub de Innovación Climática y Hábitat", meta: "2025 · Informe ↗", url: DRIVE + "1mg2Pq_5mp_yQeGZxinz9XCMI5caOKqeS", portada: "hub-informe" },
    { titulo: "Diagnóstico socio-territorial Hub de Innovación Climática y Hábitat", meta: "2025 · Informe ↗", url: DRIVE + "1b-5_ijsp32P83ZQMIgjTaWEY3N1is_WL", portada: "hub-diagnostico" },
    { titulo: "Diagnóstico · Gestión preventiva de incendios", meta: "Informe ↗", url: DRIVE + "112KN6r0oNo0UTwaFg4WyktAxcYsJJXRB", portada: "incendios-diagnostico" },
    { titulo: "Entrevistas a referentes · Gestión preventiva de incendios", meta: "Informe ↗", url: DRIVE + "1faOhihP7wCrr1a4Wo1969zd0AkSvMxGO", portada: "incendios-entrevistas" },
    { titulo: "Análisis de antecedentes · Gestión preventiva de incendios", meta: "Informe ↗", url: DRIVE + "1Ti65o1loj9esi162LUQdPcqqz80RH9AJ", portada: "incendios-analisis" }
  ],
  logros: [
    { titulo: "Tercer puesto en Vendimia Tech con Acción del Sur Blockchain", meta: "2026 · Premio", portada: "vendimia-tech" },
    { titulo: "Semifinalistas de Emprende U, edición XII", meta: "2025 · Selección nacional", portada: "emprende-u" },
    { titulo: "Mención al Compromiso Ambiental, Universidad de Congreso", meta: "2025 · Reconocimiento", portada: "mencion-ambiental" }
  ],
  recursos: [
    { titulo: "Guía de prevención de incendios", meta: "Guía ↗", url: DRIVE + "1ID1fsO3_wPtVtKTcLK0EKupXCBdhre1q", portada: "incendios-guia" },
    { titulo: "Fichas socio-territoriales", meta: "Fichas ↗", url: DRIVE + "1DLcmWNdQ87eDgjvz642YPvo1grMIZ6UQ", portada: "fichas" }
  ]
};

/* La sección Noticias está oculta. Para volver a mostrarla (menú, pie y página), cambiar false por true. */
const MOSTRAR_NOTICIAS = false;
const COLOR_NOTICIA = { Prevenir: COLOR.prevenir, Gestionar: COLOR.gestionar, Recuperar: COLOR.recuperar, Institucional: COLOR.micelio };
/* Tarjetas de ejemplo. Para una noticia real: { categoria, fecha, titulo, resumen, imagen, url } */
const NOTICIAS = ["Prevenir", "Gestionar", "Recuperar", "Institucional", "Prevenir", "Gestionar"].map((categoria) => ({
  categoria, fecha: "[Fecha]", titulo: "[Título de la noticia]", resumen: "[Bajada o resumen de la noticia en dos líneas.]"
}));
