// Copy for the Slow Friending guide and the per-event games catalogue (ES/CA/EN).
import type { GuideLang } from "@/konektum/lib/eventGames";

export interface GuideStep {
  key: "before" | "arrival" | "rounds" | "selections" | "after";
  short: string;
  title: string;
  lead: string;
  points: string[];
  tip: string;
}

export interface GuidePower {
  key: "repeat" | "superlike" | "crush";
  name: string;
  tagline: string;
  what: string;
  then: string;
  privacy: string;
}

export interface GuideCopy {
  eyebrow: string;
  title: string;
  intro: string;
  readTime: string;
  stepLabel: (n: number, total: number) => string;
  prev: string;
  next: string;
  tipLabel: string;
  steps: GuideStep[];
  demo: {
    title: string;
    hint: string;
    people: string[];
    friend: string;
    date: string;
    dateNote: string;
    none: string;
    summary: (friends: number, dates: number) => string;
    secret: string;
    reset: string;
  };
  powers: {
    title: string;
    subtitle: string;
    tapHint: string;
    whatLabel: string;
    thenLabel: string;
    privacyLabel: string;
    availability: string;
    items: GuidePower[];
  };
  faq: { title: string; items: { q: string; a: string }[] };
  events: {
    title: string;
    subtitle: string;
    signUp: string;
    seeGames: string;
    empty: string;
    emptyCta: string;
  };
  gamesCta: { title: string; text: string; button: string };
  account: { text: string; button: string };
  games: {
    eyebrow: string;
    title: string;
    intro: string;
    forEvent: string;
    chooseEvent: string;
    noteLabel: string;
    players: string;
    minutes: string;
    weight: (w: number) => string;
    rules: string;
    count: (n: number) => string;
    emptyTitle: string;
    emptyText: string;
    missingTitle: string;
    missingText: string;
    fullLibrary: string;
    guideButton: string;
    otherEvents: string;
  };
  meta: { footerLink: string; accountLink: string; guideTitle: string; guideDescription: string; gamesTitle: string; gamesDescription: string };
}

const es: GuideCopy = {
  eyebrow: "Guía rápida",
  title: "Tu primer Slow Friending, paso a paso",
  intro:
    "Todo lo que necesitas saber antes de venir: qué pasa al llegar, cómo van las rondas y para qué sirve cada botón de tu panel.",
  readTime: "3 minutos",
  stepLabel: (n, total) => `Paso ${n} de ${total}`,
  prev: "Anterior",
  next: "Siguiente",
  tipLabel: "Consejo",
  steps: [
    {
      key: "before",
      short: "Antes",
      title: "Antes del evento",
      lead: "Al inscribirte recibes un correo de confirmación. Guárdalo: es tu entrada.",
      points: [
        "En el correo tienes tu código personal y el botón «Mi panel del evento».",
        "Añade la cita a tu calendario desde el mismo correo.",
        "Si al final no puedes venir, date de baja desde el enlace del correo para liberar tu plaza.",
      ],
      tip: "Ven con el móvil cargado: el panel se usa desde el navegador, sin instalar nada.",
    },
    {
      key: "arrival",
      short: "Llegada",
      title: "Llegada y check-in",
      lead: "Llega unos minutos antes de la hora. El equipo de KLEFF te recibe en la entrada.",
      points: [
        "Escanea el QR del evento o abre tu panel y confirma tu llegada con tu código.",
        "En cuanto haces check-in, tu panel te dice en qué mesa te sientas.",
        "Mientras llega todo el mundo puede haber una ronda de bienvenida para ir rompiendo el hielo.",
      ],
      tip: "¿Vienes sin conocer a nadie? Casi todo el mundo viene así. Está pensado para eso.",
    },
    {
      key: "rounds",
      short: "Rondas",
      title: "Las rondas",
      lead: "La tarde se divide en rondas. En cada una compartes mesa con un grupo pequeño y diferente.",
      points: [
        "Jugamos a juegos de mesa sencillos y dinámicas rompehielos: explicamos las reglas en la mesa.",
        "Al acabar cada ronda, la pestaña «Mesas» de tu panel te indica tu nueva mesa.",
        "No hace falta experiencia con juegos: lo importante es la conversación.",
      ],
      tip: "El temporizador del panel te avisa de cuánto queda de ronda.",
    },
    {
      key: "selections",
      short: "Selecciones",
      title: "Tus selecciones",
      lead: "Después de cada ronda, en la pestaña «Selecciones», marcas con quién te gustaría seguir en contacto.",
      points: [
        "Por cada persona de tu mesa eliges «Amistad», «Ligue» o nada.",
        "Nadie ve lo que marcas. Solo hay conexión si la otra persona marca lo mismo.",
        "Puedes cambiar tus selecciones hasta que se cierre el plazo, unas horas después del evento.",
      ],
      tip: "Marca sin miedo: si no es mutuo, nadie se entera.",
    },
    {
      key: "after",
      short: "Después",
      title: "El día después",
      lead: "Cuando se cierra el plazo, comparamos las selecciones de todo el mundo.",
      points: [
        "Recibes un correo con tus conexiones mutuas y sus datos de contacto.",
        "Si no has terminado tus selecciones, aún puedes hacerlo desde el panel antes del cierre.",
        "En «Mi cuenta» puedes consultar tus eventos y conexiones cuando quieras.",
      ],
      tip: "Escribe pronto a tus conexiones: proponer un plan concreto funciona mejor que un «hola».",
    },
  ],
  demo: {
    title: "Pruébalo aquí",
    hint: "Toca los botones como harías en tu panel. Es solo una demostración.",
    people: ["Marta", "Dani", "Lucía"],
    friend: "Amistad",
    date: "Ligue",
    dateNote: "«Ligue» solo aparece si los dos lo indicasteis al inscribiros.",
    none: "Todavía no has marcado a nadie.",
    summary: (f, d) => `Has marcado ${f} de amistad y ${d} de ligue.`,
    secret: "Solo se descubre si es mutuo.",
    reset: "Borrar",
  },
  powers: {
    title: "Las tres funciones especiales",
    subtitle: "Además de las selecciones, tu panel puede tener estos tres botones.",
    tapHint: "Toca cada una para ver qué ocurre",
    whatLabel: "Qué hace",
    thenLabel: "Qué pasa después",
    privacyLabel: "Quién lo ve",
    availability:
      "El organizador activa estas funciones en cada evento. Tu panel te indica cuántas te quedan disponibles.",
    items: [
      {
        key: "repeat",
        name: "Repetir",
        tagline: "Quiero seguir hablando contigo hoy",
        what: "Pides volver a sentarte con alguien en una ronda posterior del mismo evento.",
        then: "La otra persona recibe la petición y decide. Si acepta, intentamos sentaros juntos en una ronda siguiente.",
        privacy: "La otra persona ve tu nombre. Su respuesta es confidencial.",
      },
      {
        key: "superlike",
        name: "Super Like",
        tagline: "Mi conexión favorita de la noche",
        what: "Destacas a una persona por encima del resto de tus selecciones.",
        then: "Recibe un aviso al momento de que alguien le ha dado un Super Like, lo que le anima a elegirte también.",
        privacy: "Es anónimo: sabe que tiene un Super Like, pero no de quién.",
      },
      {
        key: "crush",
        name: "Flechazo",
        tagline: "No quiero esperar a mañana",
        what: "Le dices directamente a alguien que te gustaría conectar. Solo entre personas que eligieron «Ligue» y son compatibles.",
        then: "Recibe un correo con tu nombre para aceptar o rechazar. Si acepta, los dos recibís los datos de contacto del otro.",
        privacy: "No es anónimo: la otra persona sabe que has sido tú.",
      },
    ],
  },
  faq: {
    title: "Dudas frecuentes",
    items: [
      { q: "¿Tengo que instalar alguna aplicación?", a: "No. Todo funciona desde el navegador de tu móvil con el enlace del correo." },
      { q: "¿Y si no sé jugar a juegos de mesa?", a: "No pasa nada. Elegimos juegos fáciles y explicamos las reglas en cada mesa." },
      { q: "¿Alguien sabrá a quién he marcado?", a: "No. Tus selecciones son privadas y solo se revelan cuando la otra persona ha marcado lo mismo." },
      { q: "¿Qué pasa si no tengo ninguna conexión?", a: "Te lo decimos igualmente por correo. Puedes volver a intentarlo en el siguiente evento." },
      { q: "He perdido mi código", a: "Abre tu panel desde el correo de confirmación o pide uno nuevo en la pantalla de acceso con tu correo." },
    ],
  },
  events: {
    title: "Próximos eventos",
    subtitle: "Elige fecha y apúntate.",
    signUp: "Inscribirme",
    seeGames: "Ver juegos",
    empty: "Ahora mismo no hay inscripciones abiertas. Publicamos nuevas fechas cada mes.",
    emptyCta: "Ver Slow Friending",
  },
  gamesCta: {
    title: "¿A qué jugaremos?",
    text: "Consulta los juegos que llevaremos a tu evento.",
    button: "Ver los juegos",
  },
  account: { text: "¿Ya has venido antes?", button: "Entrar en Mi cuenta" },
  games: {
    eyebrow: "Juegos del evento",
    title: "Los juegos de tu Slow Friending",
    intro: "Estos son los juegos que tendremos en las mesas. No hace falta que los conozcas: los explicamos allí.",
    forEvent: "Juegos de",
    chooseEvent: "Elige tu evento",
    noteLabel: "Nota del organizador",
    players: "jugadores",
    minutes: "min",
    weight: (w) => (w < 2 ? "Muy fácil" : w < 2.7 ? "Fácil" : w < 3.4 ? "Dificultad media" : "Exigente"),
    rules: "Ver ficha",
    count: (n) => `${n} juego${n === 1 ? "" : "s"}`,
    emptyTitle: "Todavía no hay juegos publicados",
    emptyText: "Cuando elijamos los juegos de los próximos eventos aparecerán aquí.",
    missingTitle: "Este evento aún no tiene juegos publicados",
    missingText: "Vuelve a mirar unos días antes del evento.",
    fullLibrary: "Ver toda la ludoteca",
    guideButton: "Cómo funciona el evento",
    otherEvents: "Otros eventos con juegos",
  },
  meta: {
    footerLink: "Guía de Slow Friending",
    accountLink: "Mis eventos y conexiones",
    guideTitle: "Guía de Slow Friending — Cómo funciona el evento | KLEFF",
    guideDescription:
      "Guía paso a paso de Slow Friending: check-in, rondas, selecciones, Repetir, Super Like y Flechazo. Todo lo que necesitas saber antes de venir.",
    gamesTitle: "Juegos de Slow Friending — Qué jugaremos en tu evento | KLEFF",
    gamesDescription:
      "Consulta los juegos de mesa disponibles en cada evento de Slow Friending de KLEFF en Barcelona y apúntate a la próxima fecha.",
  },
};

const ca: GuideCopy = {
  eyebrow: "Guia ràpida",
  title: "El teu primer Slow Friending, pas a pas",
  intro:
    "Tot el que has de saber abans de venir: què passa en arribar, com van les rondes i per a què serveix cada botó del teu panell.",
  readTime: "3 minuts",
  stepLabel: (n, total) => `Pas ${n} de ${total}`,
  prev: "Anterior",
  next: "Següent",
  tipLabel: "Consell",
  steps: [
    {
      key: "before",
      short: "Abans",
      title: "Abans de l'esdeveniment",
      lead: "Quan t'inscrius reps un correu de confirmació. Desa'l: és la teva entrada.",
      points: [
        "Al correu hi tens el teu codi personal i el botó «El meu panell de l'esdeveniment».",
        "Afegeix la cita al calendari des del mateix correu.",
        "Si al final no pots venir, dona't de baixa des de l'enllaç del correu per alliberar la plaça.",
      ],
      tip: "Vine amb el mòbil carregat: el panell es fa servir des del navegador, sense instal·lar res.",
    },
    {
      key: "arrival",
      short: "Arribada",
      title: "Arribada i check-in",
      lead: "Arriba uns minuts abans de l'hora. L'equip de KLEFF et rep a l'entrada.",
      points: [
        "Escaneja el QR de l'esdeveniment o obre el teu panell i confirma l'arribada amb el teu codi.",
        "Tan bon punt fas check-in, el panell et diu a quina taula seus.",
        "Mentre arriba tothom hi pot haver una ronda de benvinguda per anar trencant el gel.",
      ],
      tip: "Vens sense conèixer ningú? Gairebé tothom ve així. Està pensat per a això.",
    },
    {
      key: "rounds",
      short: "Rondes",
      title: "Les rondes",
      lead: "La tarda es divideix en rondes. A cadascuna comparteixes taula amb un grup petit i diferent.",
      points: [
        "Juguem a jocs de taula senzills i dinàmiques per trencar el gel: expliquem les regles a la taula.",
        "En acabar cada ronda, la pestanya «Taules» del panell t'indica la teva nova taula.",
        "No cal experiència amb jocs: l'important és la conversa.",
      ],
      tip: "El temporitzador del panell t'avisa de quant queda de ronda.",
    },
    {
      key: "selections",
      short: "Seleccions",
      title: "Les teves seleccions",
      lead: "Després de cada ronda, a la pestanya «Seleccions», marques amb qui t'agradaria seguir en contacte.",
      points: [
        "Per cada persona de la teva taula tries «Amistat», «Lligar» o res.",
        "Ningú veu el que marques. Només hi ha connexió si l'altra persona marca el mateix.",
        "Pots canviar les seleccions fins que es tanqui el termini, unes hores després de l'esdeveniment.",
      ],
      tip: "Marca sense por: si no és mutu, ningú se n'assabenta.",
    },
    {
      key: "after",
      short: "Després",
      title: "L'endemà",
      lead: "Quan es tanca el termini, comparem les seleccions de tothom.",
      points: [
        "Reps un correu amb les teves connexions mútues i les seves dades de contacte.",
        "Si no has acabat les seleccions, encara ho pots fer des del panell abans del tancament.",
        "A «El meu compte» pots consultar els teus esdeveniments i connexions quan vulguis.",
      ],
      tip: "Escriu aviat a les teves connexions: proposar un pla concret funciona millor que un «hola».",
    },
  ],
  demo: {
    title: "Prova-ho aquí",
    hint: "Toca els botons com faries al teu panell. És només una demostració.",
    people: ["Marta", "Dani", "Lucía"],
    friend: "Amistat",
    date: "Lligar",
    dateNote: "«Lligar» només apareix si tots dos ho vau indicar en inscriure-us.",
    none: "Encara no has marcat ningú.",
    summary: (f, d) => `Has marcat ${f} d'amistat i ${d} de lligar.`,
    secret: "Només es descobreix si és mutu.",
    reset: "Esborrar",
  },
  powers: {
    title: "Les tres funcions especials",
    subtitle: "A més de les seleccions, el teu panell pot tenir aquests tres botons.",
    tapHint: "Toca cadascuna per veure què passa",
    whatLabel: "Què fa",
    thenLabel: "Què passa després",
    privacyLabel: "Qui ho veu",
    availability:
      "L'organitzador activa aquestes funcions a cada esdeveniment. El teu panell t'indica quantes te'n queden disponibles.",
    items: [
      {
        key: "repeat",
        name: "Repetir",
        tagline: "Vull seguir parlant amb tu avui",
        what: "Demanes tornar a seure amb algú en una ronda posterior del mateix esdeveniment.",
        then: "L'altra persona rep la petició i decideix. Si accepta, intentem asseure-us junts en una ronda següent.",
        privacy: "L'altra persona veu el teu nom. La seva resposta és confidencial.",
      },
      {
        key: "superlike",
        name: "Super Like",
        tagline: "La meva connexió preferida de la nit",
        what: "Destaques una persona per sobre de la resta de les teves seleccions.",
        then: "Rep un avís al moment que algú li ha fet un Super Like, cosa que l'anima a triar-te també.",
        privacy: "És anònim: sap que té un Super Like, però no de qui.",
      },
      {
        key: "crush",
        name: "Flechazo",
        tagline: "No vull esperar a demà",
        what: "Li dius directament a algú que t'agradaria connectar. Només entre persones que van triar «Lligar» i són compatibles.",
        then: "Rep un correu amb el teu nom per acceptar o rebutjar. Si accepta, tots dos rebeu les dades de contacte de l'altre.",
        privacy: "No és anònim: l'altra persona sap que has estat tu.",
      },
    ],
  },
  faq: {
    title: "Dubtes freqüents",
    items: [
      { q: "He d'instal·lar alguna aplicació?", a: "No. Tot funciona des del navegador del mòbil amb l'enllaç del correu." },
      { q: "I si no sé jugar a jocs de taula?", a: "No passa res. Triem jocs fàcils i expliquem les regles a cada taula." },
      { q: "Algú sabrà a qui he marcat?", a: "No. Les teves seleccions són privades i només es revelen quan l'altra persona ha marcat el mateix." },
      { q: "Què passa si no tinc cap connexió?", a: "T'ho diem igualment per correu. Pots tornar-ho a provar al pròxim esdeveniment." },
      { q: "He perdut el meu codi", a: "Obre el panell des del correu de confirmació o demana'n un de nou a la pantalla d'accés amb el teu correu." },
    ],
  },
  events: {
    title: "Pròxims esdeveniments",
    subtitle: "Tria data i apunta-t'hi.",
    signUp: "Inscriure'm",
    seeGames: "Veure jocs",
    empty: "Ara mateix no hi ha inscripcions obertes. Publiquem noves dates cada mes.",
    emptyCta: "Veure Slow Friending",
  },
  gamesCta: {
    title: "A què jugarem?",
    text: "Consulta els jocs que portarem al teu esdeveniment.",
    button: "Veure els jocs",
  },
  account: { text: "Ja has vingut abans?", button: "Entrar a El meu compte" },
  games: {
    eyebrow: "Jocs de l'esdeveniment",
    title: "Els jocs del teu Slow Friending",
    intro: "Aquests són els jocs que tindrem a les taules. No cal que els coneguis: els expliquem allà.",
    forEvent: "Jocs de",
    chooseEvent: "Tria el teu esdeveniment",
    noteLabel: "Nota de l'organitzador",
    players: "jugadors",
    minutes: "min",
    weight: (w) => (w < 2 ? "Molt fàcil" : w < 2.7 ? "Fàcil" : w < 3.4 ? "Dificultat mitjana" : "Exigent"),
    rules: "Veure fitxa",
    count: (n) => `${n} joc${n === 1 ? "" : "s"}`,
    emptyTitle: "Encara no hi ha jocs publicats",
    emptyText: "Quan triem els jocs dels pròxims esdeveniments apareixeran aquí.",
    missingTitle: "Aquest esdeveniment encara no té jocs publicats",
    missingText: "Torna a mirar-ho uns dies abans de l'esdeveniment.",
    fullLibrary: "Veure tota la ludoteca",
    guideButton: "Com funciona l'esdeveniment",
    otherEvents: "Altres esdeveniments amb jocs",
  },
  meta: {
    footerLink: "Guia de Slow Friending",
    accountLink: "Els meus esdeveniments i connexions",
    guideTitle: "Guia de Slow Friending — Com funciona l'esdeveniment | KLEFF",
    guideDescription:
      "Guia pas a pas de Slow Friending: check-in, rondes, seleccions, Repetir, Super Like i Flechazo. Tot el que has de saber abans de venir.",
    gamesTitle: "Jocs de Slow Friending — A què jugarem al teu esdeveniment | KLEFF",
    gamesDescription:
      "Consulta els jocs de taula disponibles a cada esdeveniment de Slow Friending de KLEFF a Barcelona i apunta't a la pròxima data.",
  },
};

const en: GuideCopy = {
  eyebrow: "Quick guide",
  title: "Your first Slow Friending, step by step",
  intro:
    "Everything you need to know before you come: what happens when you arrive, how rounds work and what each button in your panel does.",
  readTime: "3 minutes",
  stepLabel: (n, total) => `Step ${n} of ${total}`,
  prev: "Back",
  next: "Next",
  tipLabel: "Tip",
  steps: [
    {
      key: "before",
      short: "Before",
      title: "Before the event",
      lead: "When you sign up you get a confirmation email. Keep it: it is your ticket.",
      points: [
        "The email has your personal code and the “My event panel” button.",
        "Add the date to your calendar from the same email.",
        "If you can't make it after all, cancel from the link in the email to free your spot.",
      ],
      tip: "Bring a charged phone: the panel runs in your browser, nothing to install.",
    },
    {
      key: "arrival",
      short: "Arrival",
      title: "Arrival and check-in",
      lead: "Arrive a few minutes early. The KLEFF team welcomes you at the door.",
      points: [
        "Scan the event QR or open your panel and confirm your arrival with your code.",
        "As soon as you check in, your panel tells you which table is yours.",
        "While everyone arrives there may be a welcome round to break the ice.",
      ],
      tip: "Coming without knowing anyone? Almost everybody does. That is the point.",
    },
    {
      key: "rounds",
      short: "Rounds",
      title: "The rounds",
      lead: "The evening is split into rounds. In each one you share a table with a small, different group.",
      points: [
        "We play easy board games and icebreakers: rules are explained at the table.",
        "After each round, the “Tables” tab in your panel shows your new table.",
        "No gaming experience needed: the conversation is what matters.",
      ],
      tip: "The timer in your panel shows how long the round has left.",
    },
    {
      key: "selections",
      short: "Selections",
      title: "Your selections",
      lead: "After each round, in the “Selections” tab, you mark who you would like to stay in touch with.",
      points: [
        "For each person at your table you choose “Friendship”, “Dating” or nothing.",
        "Nobody sees what you mark. There is a connection only if the other person marks the same.",
        "You can change your selections until the deadline, a few hours after the event.",
      ],
      tip: "Mark freely: if it isn't mutual, nobody finds out.",
    },
    {
      key: "after",
      short: "After",
      title: "The day after",
      lead: "Once the deadline passes, we compare everyone's selections.",
      points: [
        "You get an email with your mutual connections and their contact details.",
        "If you haven't finished your selections, you can still do it from the panel before the deadline.",
        "In “My account” you can check your events and connections any time.",
      ],
      tip: "Message your connections soon: suggesting a concrete plan works better than “hi”.",
    },
  ],
  demo: {
    title: "Try it here",
    hint: "Tap the buttons as you would in your panel. This is only a demo.",
    people: ["Marta", "Dani", "Lucía"],
    friend: "Friendship",
    date: "Dating",
    dateNote: "“Dating” only shows if you both chose it when signing up.",
    none: "You haven't marked anyone yet.",
    summary: (f, d) => `You marked ${f} for friendship and ${d} for dating.`,
    secret: "Only revealed if it is mutual.",
    reset: "Clear",
  },
  powers: {
    title: "The three special features",
    subtitle: "Besides selections, your panel may have these three buttons.",
    tapHint: "Tap each one to see what happens",
    whatLabel: "What it does",
    thenLabel: "What happens next",
    privacyLabel: "Who sees it",
    availability:
      "The organizer turns these features on for each event. Your panel shows how many you have left.",
    items: [
      {
        key: "repeat",
        name: "Repeat",
        tagline: "I want to keep talking to you tonight",
        what: "You ask to sit with someone again in a later round of the same event.",
        then: "The other person gets the request and decides. If they accept, we try to seat you together in a following round.",
        privacy: "The other person sees your name. Their answer is confidential.",
      },
      {
        key: "superlike",
        name: "Super Like",
        tagline: "My favourite connection of the night",
        what: "You highlight one person above the rest of your selections.",
        then: "They are told right away that someone gave them a Super Like, which nudges them to choose you back.",
        privacy: "It is anonymous: they know they got a Super Like, but not from whom.",
      },
      {
        key: "crush",
        name: "Flechazo",
        tagline: "I don't want to wait until tomorrow",
        what: "You tell someone directly that you would like to connect. Only between people who chose “Dating” and are compatible.",
        then: "They get an email with your name to accept or decline. If they accept, you both receive each other's contact details.",
        privacy: "It is not anonymous: the other person knows it was you.",
      },
    ],
  },
  faq: {
    title: "Common questions",
    items: [
      { q: "Do I need to install an app?", a: "No. Everything runs in your phone's browser from the link in the email." },
      { q: "What if I don't know how to play board games?", a: "No problem. We pick easy games and explain the rules at every table." },
      { q: "Will anyone know who I marked?", a: "No. Your selections are private and only revealed when the other person marked the same." },
      { q: "What if I get no connections?", a: "We still let you know by email. You can try again at the next event." },
      { q: "I lost my code", a: "Open your panel from the confirmation email or request a new one on the access screen with your email." },
    ],
  },
  events: {
    title: "Upcoming events",
    subtitle: "Pick a date and sign up.",
    signUp: "Sign up",
    seeGames: "See games",
    empty: "There are no open sign-ups right now. We publish new dates every month.",
    emptyCta: "See Slow Friending",
  },
  gamesCta: {
    title: "What will we play?",
    text: "Check the games we are bringing to your event.",
    button: "See the games",
  },
  account: { text: "Been before?", button: "Go to My account" },
  games: {
    eyebrow: "Event games",
    title: "The games at your Slow Friending",
    intro: "These are the games we will have on the tables. You don't need to know them: we explain them there.",
    forEvent: "Games for",
    chooseEvent: "Choose your event",
    noteLabel: "Note from the organizer",
    players: "players",
    minutes: "min",
    weight: (w) => (w < 2 ? "Very easy" : w < 2.7 ? "Easy" : w < 3.4 ? "Medium" : "Challenging"),
    rules: "Game details",
    count: (n) => `${n} game${n === 1 ? "" : "s"}`,
    emptyTitle: "No games published yet",
    emptyText: "Once we choose the games for upcoming events they will show up here.",
    missingTitle: "This event has no games published yet",
    missingText: "Check again a few days before the event.",
    fullLibrary: "See the full game library",
    guideButton: "How the event works",
    otherEvents: "Other events with games",
  },
  meta: {
    footerLink: "Slow Friending guide",
    accountLink: "My events & connections",
    guideTitle: "Slow Friending guide — How the event works | KLEFF",
    guideDescription:
      "Step-by-step Slow Friending guide: check-in, rounds, selections, Repeat, Super Like and Flechazo. Everything you need to know before you come.",
    gamesTitle: "Slow Friending games — What we will play at your event | KLEFF",
    gamesDescription:
      "See the board games available at each KLEFF Slow Friending event in Barcelona and sign up for the next date.",
  },
};

export const guideCopy: Record<GuideLang, GuideCopy> = { es, ca, en };

const DATE_LOCALE: Record<GuideLang, string> = { es: "es-ES", ca: "ca-ES", en: "en-GB" };

/** "sábado, 20 de diciembre" from a YYYY-MM-DD day, without timezone shifts. */
export function formatEventDay(day: string, lang: GuideLang): string {
  const [y, m, d] = day.split("-").map(Number);
  if (!y || !m || !d) return day;
  return new Intl.DateTimeFormat(DATE_LOCALE[lang], { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, d)));
}
