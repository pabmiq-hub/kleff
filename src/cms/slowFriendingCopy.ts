// Slow Friending Lúdico copy. Source of the CMS defaults (Spanish) and of the
// hand-written CA/EN texts used to seed and to fall back on.
import type { SectionSchema } from "./schemas";

export type SlowLocale = "es" | "en" | "ca";

export type SlowCopy = {
  eyebrow: string;
  title: string;
  intro: string;
  ctaQuestion: string;
  bullets: string[];
  ctaYes: string;
  ctaJoin: string;
  howEyebrow: string;
  howTitle: string;
  howSubtitle: string;
  steps: { title: string; body: string }[];
  extrasEyebrow: string;
  extras: { title: string; body: string }[];
  formatsEyebrow: string;
  formatsTitle: string;
  formatsSubtitle: string;
  formats: { title: string; body: string; tag: string }[];
  venuesEyebrow: string;
  venuesTitle: string;
  venuesSubtitle: string;
  venues: { name: string; body: string; tag: string }[];
  finalTitle: string;
  finalBody: string;
};

export const slowCopy: Record<SlowLocale, SlowCopy> = {
  es: {
    eyebrow: "Slow Friending Lúdico",
    title: "Más que juegos, son conexiones",
    intro:
      "Conoce gente nueva en Barcelona jugando a juegos de mesa. Rotación de mesas, conversaciones reales y una plataforma propia (KONEKTUM) para que nada se pierda al terminar la noche.",
    ctaQuestion: "¿Acabas de llegar a Barcelona? ¿Quieres ampliar tu círculo de amistades o conocer a alguien especial? ¿Quieres probar juegos nuevos?",
    bullets: [
      "Mesas con personas de tu franja de edad",
      "Géneros mezclados, dinámica respetuosa",
      "Juegos fáciles, partidas cortas",
      "App propia para conexiones reales",
    ],
    ctaYes: "Si la respuesta es SÍ, esta actividad es para ti.",
    ctaJoin: "Apúntate al próximo evento",
    howEyebrow: "Cómo funciona",
    howTitle: "Cuatro pasos, una experiencia",
    howSubtitle: "Dinámica similar a un speed dating: rotación de mesas y participantes en cada ronda (≈ 35 min) y selección de afinidad con quien has coincidido.",
    steps: [
      {
        title: "Te inscribes en el evento",
        body: "Recibes tu código de acceso a KONEKTUM, nuestra plataforma para gestionar todo el proceso.",
      },
      {
        title: "Te asignamos una mesa",
        body: "Personas de tu misma franja de edad y distintos géneros, listas para jugar.",
      },
      {
        title: "Juegas, conectas y rotas",
        body: "Rondas de ~35 minutos. Cada ronda, nuevos compañeros de mesa y nuevos juegos.",
      },
      {
        title: "Entras en KONEKTUM",
        body: "Desde tu panel ves tus mesas, marcas afinidades (amistad o romance) y usas las funciones extra.",
      },
    ],
    extrasEyebrow: "Funcionalidades extra",
    extras: [
      {
        title: "Repetir",
        body: "Pide volver a coincidir con alguien en una mesa futura. Requiere aprobación de la otra persona.",
      },
      {
        title: "Super Like",
        body: "Hazle saber a alguien que ha habido un interés real en seguir conociéndoos.",
      },
      {
        title: "Flechazo",
        body: "Interés romántico: coincidid en la misma mesa en la próxima ronda y recibe sus datos de contacto.",
      },
    ],
    formatsEyebrow: "Formatos",
    formatsTitle: "Elige tu forma de conectar",
    formatsSubtitle: "Mismo espíritu, distintos sabores. Cada edición tiene un foco diferente.",
    formats: [
      {
        tag: "Lúdico",
        title: "Probar juegos",
        body: "Editoriales y autores muestran sus juegos. Los pruebas durante la rotación, en vivo.",
      },
      {
        tag: "Amistades",
        title: "Conocer gente",
        body: "Orientado a hacer nuevas amistades reales jugando, sin presión.",
      },
      {
        tag: "Romántico",
        title: "Conexiones románticas",
        body: "Conoce a alguien especial mientras juegas. Sin postureo, con propósito.",
      },
      {
        tag: "Retrogaming",
        title: "Conexión + retro",
        body: "Combinamos juegos de mesa con retrogaming. La nostalgia que rompe el hielo.",
      },
    ],
    venuesEyebrow: "Sedes",
    venuesTitle: "Dónde pasa",
    venuesSubtitle: "Tres espacios con personalidad propia en Barcelona.",
    venues: [
      {
        name: "L'Estació · Espai Gastronòmic",
        tag: "Dentro de la Noche de Juegos",
        body: "Dentro de la noche de juegos regular damos espacio a que se creen conexiones reales en un entorno único.",
      },
      {
        name: "Hugo's Diner",
        tag: "Sede gaming",
        body: "Sede gaming de Slow Friending Lúdico: amistades & lo que surja jugando a juegos de mesa y retrogaming.",
      },
      {
        name: "Time Out Market Barcelona",
        tag: "Sede social",
        body: "Aquí organizamos Slow Friending - Social Edition con juegos de mesa: la versión del evento orientada a conectar personas, con dinámicas rompehielos, juegos de mesa y la mejor gastronomía de Barcelona.",
      },
    ],
    finalTitle: "¿Te apuntas a la próxima edición?",
    finalBody: "Plazas limitadas. Encuentra la fecha que mejor te encaje en nuestro Meetup.",
  },
  en: {
    eyebrow: "Slow Friending Lúdico",
    title: "More than games — real connections",
    intro:
      "Meet new people in Barcelona while playing board games. Rotating tables, real conversations and our own platform (KONEKTUM) so nothing gets lost when the night ends.",
    ctaQuestion: "Just moved to Barcelona? Looking to grow your circle of friends or meet someone special? Want to try new board games?",
    bullets: [
      "Tables matched by age range",
      "Mixed genders, respectful dynamic",
      "Easy games, short rounds",
      "Our own app for real follow-ups",
    ],
    ctaYes: "If the answer is YES, this activity is for you.",
    ctaJoin: "Sign up for the next event",
    howEyebrow: "How it works",
    howTitle: "Four steps, one experience",
    howSubtitle: "Similar to speed dating: tables and players rotate each round (~35 min) and you mark affinity with the people you met.",
    steps: [
      {
        title: "You sign up",
        body: "You receive your access code to KONEKTUM, our platform that runs the whole experience.",
      },
      {
        title: "We assign you a table",
        body: "People in your same age range and mixed genders, ready to play.",
      },
      {
        title: "Play, connect, rotate",
        body: "~35-minute rounds. Each round, new tablemates and new games.",
      },
      {
        title: "Open KONEKTUM",
        body: "From your panel you see your tables, mark affinities (friendship or romance) and use the extra features.",
      },
    ],
    extrasEyebrow: "Extra features",
    extras: [
      {
        title: "Repeat",
        body: "Ask to share a table again in a future round. The other person needs to approve.",
      },
      {
        title: "Super Like",
        body: "Let someone know there was real interest in getting to know them more.",
      },
      {
        title: "Flechazo",
        body: "Romantic interest: share a table in the next round and receive their contact details.",
      },
    ],
    formatsEyebrow: "Formats",
    formatsTitle: "Pick your way to connect",
    formatsSubtitle: "Same spirit, different flavours. Each edition has a focus.",
    formats: [
      {
        tag: "Lúdico",
        title: "Try new games",
        body: "Publishers and designers showcase their games. You try them live during the rotation.",
      },
      {
        tag: "Friendship",
        title: "Meet people",
        body: "Focused on making real new friends while playing — zero pressure.",
      },
      {
        tag: "Romantic",
        title: "Romantic connections",
        body: "Meet someone special while playing. No posing, just purpose.",
      },
      {
        tag: "Retrogaming",
        title: "Connect + retro",
        body: "Board games meet retrogaming. The nostalgia that breaks the ice.",
      },
    ],
    venuesEyebrow: "Venues",
    venuesTitle: "Where it happens",
    venuesSubtitle: "Three spaces with their own personality in Barcelona.",
    venues: [
      {
        name: "L'Estació · Espai Gastronòmic",
        tag: "Inside Game Night",
        body: "Within the regular Game Night we make room for real connections in a one-of-a-kind venue.",
      },
      {
        name: "Hugo's Diner",
        tag: "Gaming venue",
        body: "Gaming venue for Slow Friending Lúdico: friendship & whatever comes up, playing board games and retrogaming.",
      },
      {
        name: "Time Out Market Barcelona",
        tag: "Social venue",
        body: "This is where we host Slow Friending - Social Edition with board games: the version of the event built to connect people, with icebreaker activities, board games and the best food in Barcelona.",
      },
    ],
    finalTitle: "Ready for the next edition?",
    finalBody: "Limited seats. Find the date that fits you best on our Meetup.",
  },
  ca: {
    eyebrow: "Slow Friending Lúdic",
    title: "Més que jocs, són connexions",
    intro:
      "Coneix gent nova a Barcelona jugant a jocs de taula. Rotació de taules, converses reals i una plataforma pròpia (KONEKTUM) perquè res no es perdi quan acabi la nit.",
    ctaQuestion: "Acabes d'arribar a Barcelona? Vols ampliar el teu cercle d'amistats o conèixer algú especial? Vols provar jocs nous?",
    bullets: [
      "Taules amb persones de la teva franja d'edat",
      "Gèneres barrejats, dinàmica respectuosa",
      "Jocs fàcils, partides curtes",
      "App pròpia per a connexions reals",
    ],
    ctaYes: "Si la resposta és SÍ, aquesta activitat és per a tu.",
    ctaJoin: "Apunta't al pròxim esdeveniment",
    howEyebrow: "Com funciona",
    howTitle: "Quatre passos, una experiència",
    howSubtitle: "Dinàmica similar a un speed dating: rotació de taules i participants a cada ronda (~35 min) i selecció d'afinitat amb qui has coincidit.",
    steps: [
      {
        title: "T'inscrius a l'esdeveniment",
        body: "Reps el teu codi d'accés a KONEKTUM, la nostra plataforma que ho gestiona tot.",
      },
      {
        title: "T'assignem una taula",
        body: "Persones de la teva mateixa franja d'edat i gèneres diferents, llestes per jugar.",
      },
      {
        title: "Jugues, connectes i rotes",
        body: "Rondes d'uns 35 minuts. A cada ronda, nous companys de taula i nous jocs.",
      },
      {
        title: "Entres a KONEKTUM",
        body: "Des del teu panell veus les taules, marques afinitats (amistat o romanç) i fas servir les funcions extra.",
      },
    ],
    extrasEyebrow: "Funcionalitats extra",
    extras: [
      {
        title: "Repetir",
        body: "Demana tornar a coincidir amb algú en una taula futura. Cal l'aprovació de l'altra persona.",
      },
      {
        title: "Super Like",
        body: "Fes saber a algú que hi ha hagut un interès real per continuar coneixent-vos.",
      },
      {
        title: "Flechazo",
        body: "Interès romàntic: coincidiu a la mateixa taula a la pròxima ronda i en reps les dades de contacte.",
      },
    ],
    formatsEyebrow: "Formats",
    formatsTitle: "Tria la teva manera de connectar",
    formatsSubtitle: "Mateix esperit, sabors diferents. Cada edició té un focus.",
    formats: [
      {
        tag: "Lúdic",
        title: "Provar jocs",
        body: "Editorials i autors mostren els seus jocs. Els proves en directe durant la rotació.",
      },
      {
        tag: "Amistats",
        title: "Conèixer gent",
        body: "Orientat a fer noves amistats reals jugant, sense pressió.",
      },
      {
        tag: "Romàntic",
        title: "Connexions romàntiques",
        body: "Coneix algú especial mentre jugues. Sense posats, amb propòsit.",
      },
      {
        tag: "Retrogaming",
        title: "Connexió + retro",
        body: "Combinem jocs de taula amb retrogaming. La nostàlgia que trenca el gel.",
      },
    ],
    venuesEyebrow: "Seus",
    venuesTitle: "On passa",
    venuesSubtitle: "Tres espais amb personalitat pròpia a Barcelona.",
    venues: [
      {
        name: "L'Estació · Espai Gastronòmic",
        tag: "Dins la Nit de Jocs",
        body: "Dins la nit de jocs regular obrim espai perquè es creïn connexions reals en un entorn únic.",
      },
      {
        name: "Hugo's Diner",
        tag: "Seu gaming",
        body: "Seu gaming de Slow Friending Lúdic: amistats & el que surti jugant a jocs de taula i retrogaming.",
      },
      {
        name: "Time Out Market Barcelona",
        tag: "Seu social",
        body: "Aquí organitzem Slow Friending - Social Edition amb jocs de taula: la versió de l'esdeveniment pensada per connectar persones, amb dinàmiques per trencar el gel, jocs de taula i la millor gastronomia de Barcelona.",
      },
    ],
    finalTitle: "T'apuntes a la pròxima edició?",
    finalBody: "Places limitades. Troba la data que millor t'encaixi al nostre Meetup.",
  },
};

type Sections = Record<string, Record<string, unknown>>;

/** Splits the flat copy into the CMS sections of the `slowfriending` page. */
export function slowSectionsFromCopy(c: SlowCopy): Sections {
  return {
    "slowfriending.hero": {
      eyebrow: c.eyebrow,
      title: c.title,
      intro: c.intro,
      ctaQuestion: c.ctaQuestion,
      bullets: c.bullets.map((text) => ({ text })),
      ctaYes: c.ctaYes,
      ctaJoin: c.ctaJoin,
    },
    "slowfriending.how": {
      eyebrow: c.howEyebrow,
      title: c.howTitle,
      subtitle: c.howSubtitle,
      items: c.steps,
    },
    "slowfriending.extras": { eyebrow: c.extrasEyebrow, items: c.extras },
    "slowfriending.formats": {
      eyebrow: c.formatsEyebrow,
      title: c.formatsTitle,
      subtitle: c.formatsSubtitle,
      items: c.formats,
    },
    "slowfriending.venues": {
      eyebrow: c.venuesEyebrow,
      title: c.venuesTitle,
      subtitle: c.venuesSubtitle,
      items: c.venues,
    },
    "slowfriending.final": { title: c.finalTitle, body: c.finalBody },
  };
}

const str = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v : fallback);

/** Keeps list rows that have every required text; an empty list falls back. */
function rows<T extends Record<string, string>>(v: unknown, keys: (keyof T)[], fallback: T[]): T[] {
  if (!Array.isArray(v)) return fallback;
  const out = v
    .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
    .map((r) => Object.fromEntries(keys.map((k) => [k, str(r[k as string], "")])) as T)
    .filter((r) => keys.some((k) => r[k]));
  return out.length ? out : fallback;
}

/** Rebuilds the page copy from stored sections; anything missing uses `fallback`. */
export function slowCopyFromSections(
  s: Record<"hero" | "how" | "extras" | "formats" | "venues" | "final", Record<string, unknown>>,
  fallback: SlowCopy,
): SlowCopy {
  const bullets = rows<{ text: string }>(s.hero.bullets, ["text"], []).map((b) => b.text);
  return {
    eyebrow: str(s.hero.eyebrow, fallback.eyebrow),
    title: str(s.hero.title, fallback.title),
    intro: str(s.hero.intro, fallback.intro),
    ctaQuestion: str(s.hero.ctaQuestion, fallback.ctaQuestion),
    bullets: bullets.length ? bullets : fallback.bullets,
    ctaYes: str(s.hero.ctaYes, fallback.ctaYes),
    ctaJoin: str(s.hero.ctaJoin, fallback.ctaJoin),
    howEyebrow: str(s.how.eyebrow, fallback.howEyebrow),
    howTitle: str(s.how.title, fallback.howTitle),
    howSubtitle: str(s.how.subtitle, fallback.howSubtitle),
    steps: rows(s.how.items, ["title", "body"], fallback.steps),
    extrasEyebrow: str(s.extras.eyebrow, fallback.extrasEyebrow),
    extras: rows(s.extras.items, ["title", "body"], fallback.extras),
    formatsEyebrow: str(s.formats.eyebrow, fallback.formatsEyebrow),
    formatsTitle: str(s.formats.title, fallback.formatsTitle),
    formatsSubtitle: str(s.formats.subtitle, fallback.formatsSubtitle),
    formats: rows(s.formats.items, ["title", "body", "tag"], fallback.formats),
    venuesEyebrow: str(s.venues.eyebrow, fallback.venuesEyebrow),
    venuesTitle: str(s.venues.title, fallback.venuesTitle),
    venuesSubtitle: str(s.venues.subtitle, fallback.venuesSubtitle),
    venues: rows(s.venues.items, ["name", "body", "tag"], fallback.venues),
    finalTitle: str(s.final.title, fallback.finalTitle),
    finalBody: str(s.final.body, fallback.finalBody),
  };
}

const text = (label: string) => ({ kind: "text" as const, label });
const area = (label: string, r = 3) => ({ kind: "textarea" as const, label, rows: r });
const D = slowSectionsFromCopy(slowCopy.es);
const d = (key: string) => D[key] ?? {};

export const slowFriendingSections: SectionSchema[] = [
  {
    key: "slowfriending.hero",
    label: "Cabecera",
    description: "Título, presentación, caja de preguntas y botón de inscripción.",
    fields: {
      eyebrow: text("Etiqueta superior"),
      title: text("Título"),
      intro: area("Presentación", 4),
      ctaQuestion: area("Preguntas de la caja"),
      bullets: { kind: "list", label: "Puntos destacados", itemLabel: "Punto", fields: { text: text("Texto") } },
      ctaYes: text("Frase de cierre de la caja"),
      ctaJoin: text("Texto del botón de inscripción"),
    },
    defaults: d("slowfriending.hero"),
  },
  {
    key: "slowfriending.how",
    label: "Cómo funciona (pasos)",
    fields: {
      eyebrow: text("Etiqueta superior"),
      title: text("Título"),
      subtitle: area("Subtítulo"),
      items: {
        kind: "list",
        label: "Pasos",
        itemLabel: "Paso",
        fields: { title: text("Título"), body: area("Descripción") },
      },
    },
    defaults: d("slowfriending.how"),
  },
  {
    key: "slowfriending.extras",
    label: "Funcionalidades extra",
    fields: {
      eyebrow: text("Etiqueta superior"),
      items: {
        kind: "list",
        label: "Funcionalidades",
        itemLabel: "Funcionalidad",
        fields: { title: text("Título"), body: area("Descripción") },
      },
    },
    defaults: d("slowfriending.extras"),
  },
  {
    key: "slowfriending.formats",
    label: "Formatos",
    fields: {
      eyebrow: text("Etiqueta superior"),
      title: text("Título"),
      subtitle: area("Subtítulo", 2),
      items: {
        kind: "list",
        label: "Formatos",
        itemLabel: "Formato",
        fields: { tag: text("Etiqueta"), title: text("Título"), body: area("Descripción") },
      },
    },
    defaults: d("slowfriending.formats"),
  },
  {
    key: "slowfriending.venues",
    label: "Sedes",
    description: "Cada sede usa su foto según el nombre (L'Estació, Hugo's Diner, Time Out Market); si no coincide, según su posición.",
    fields: {
      eyebrow: text("Etiqueta superior"),
      title: text("Título"),
      subtitle: area("Subtítulo", 2),
      items: {
        kind: "list",
        label: "Sedes",
        itemLabel: "Sede",
        fields: { name: text("Nombre"), tag: text("Etiqueta"), body: area("Descripción") },
      },
    },
    defaults: d("slowfriending.venues"),
  },
  {
    key: "slowfriending.final",
    label: "Llamada final",
    fields: { title: text("Título"), body: area("Texto", 2) },
    defaults: d("slowfriending.final"),
  },
];
