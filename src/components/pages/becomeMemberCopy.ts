import type { Locale } from "@/i18n/config";

export interface BecomeMemberCopy {
  eyebrow: string;
  title: string;
  subtitle: string;
  feeAmount: string;
  feePeriod: string;
  feeNote: string;
  heroCta: string;
  benefitsHeading: string;
  benefitsIntro: string;
  groups: {
    savings: {
      title: string;
      partnersTitle: string;
      partnersDesc: string;
      partnersEmpty: string;
      estacioTitle: string;
      estacioDesc: string;
      estacioBadge: string;
    };
    games: {
      title: string;
      rentalsTitle: string;
      rentalsDesc: string;
      rafflesTitle: string;
      rafflesDesc: string;
    };
    community: {
      title: string;
      whatsappTitle: string;
      whatsappDesc: string;
      priorityTitle: string;
      priorityDesc: string;
    };
    voice: {
      title: string;
      libraryTitle: string;
      libraryDesc: string;
      activitiesTitle: string;
      activitiesDesc: string;
    };
  };
  form: {
    heading: string;
    intro: string;
    steps: [string, string, string];
    fullNameLabel: string;
    fullNamePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    privacyBefore: string;
    privacyLink: string;
    submit: string;
    submitting: string;
    submittedTitle: string;
    submittedDesc: string;
    pendingTitle: string;
    pendingDesc: string;
    alreadyMemberTitle: string;
    alreadyMemberDesc: string;
    loginLink: string;
    errRequired: string;
    errPrivacy: string;
    errGeneric: string;
  };
  footerLink: string;
}

export const becomeMemberCopy: Record<Locale, BecomeMemberCopy> = {
  es: {
    eyebrow: "Comunidad de juegos de mesa en Barcelona",
    title: "Sé parte del club de juegos de mesa más grande de Barcelona. Conviértete en kleffer.",
    subtitle:
      "Disfruta de ventajas reales durante todo el año, ayúdanos a hacer crecer la ludoteca y forma parte activa de la comunidad.",
    feeAmount: "25 €",
    feePeriod: "/ año",
    feeNote: "De fecha a fecha, sin renovaciones automáticas",
    heroCta: "Solicitar hacerme socio",
    benefitsHeading: "Todo lo que incluye ser socio",
    benefitsIntro: "Agrupado por tipo de ventaja para que veas de un vistazo todo lo que te llevas al unirte.",
    groups: {
      savings: {
        title: "Ahorro y descuentos",
        partnersTitle: "Descuento en tiendas colaboradoras",
        partnersDesc: "Presenta tu carnet digital de kleffer y ahorra en tus compras de juegos en nuestras tiendas aliadas.",
        partnersEmpty: "Descuentos exclusivos activos en tiendas colaboradoras de Barcelona para todos los socios.",
        estacioTitle: "1 € de descuento en L'Estació y torneos",
        estacioDesc: "Paga 5 € en vez de 6 € en la consumición de acceso a las actividades en L'Estació, y disfruta de descuento en torneos.",
        estacioBadge: "5 € en vez de 6 €",
      },
      games: {
        title: "Juegos y ludoteca",
        rentalsTitle: "Alquiler de juegos",
        rentalsDesc: "Accede al catálogo de préstamo desde tu zona de socio y llévate juegos de nuestra ludoteca a casa.",
        rafflesTitle: "Sorteo de juegos periódico",
        rafflesDesc: "Participa en sorteos periódicos de juegos de mesa, exclusivos para socios y socias del club.",
      },
      community: {
        title: "Comunidad y acceso",
        whatsappTitle: "Chat privado de WhatsApp para conectar con otros y otras kleffers",
        whatsappDesc: "Un espacio cercano para organizar partidas, comentar novedades y mantener el contacto fuera de los eventos.",
        priorityTitle: "Acceso prioritario en actividades especiales",
        priorityDesc: "Reserva antes que nadie en sesiones con plazas limitadas, eventos temáticos y quedadas especiales.",
      },
      voice: {
        title: "Voz y voto en el club",
        libraryTitle: "Decide la ludoteca",
        libraryDesc: "Participación activa en decidir las entradas y salidas de juegos de la ludoteca del club.",
        activitiesTitle: "Crea nuevas actividades",
        activitiesDesc: "Participación activa en proponer y dar forma a nuevas actividades, ligas y formatos de KLEFF.",
      },
    },
    form: {
      heading: "Solicita tu alta de socio",
      intro: "Déjanos tus datos. Revisaremos tu solicitud y te enviaremos el correo oficial de invitación para completar tu alta y obtener tu carnet digital.",
      steps: [
        "Envías tu solicitud en menos de un minuto",
        "El equipo de KLEFF la aprueba y te manda tu invitación por correo",
        "Creas tu contraseña, eliges tu avatar y estrenas tu carnet digital",
      ],
      fullNameLabel: "Nombre y apellidos *",
      fullNamePlaceholder: "Ej. Laura García",
      emailLabel: "Correo electrónico *",
      emailPlaceholder: "tu@correo.com",
      phoneLabel: "Teléfono (opcional)",
      phonePlaceholder: "600 000 000",
      notesLabel: "¿Algo que quieras contarnos? (opcional)",
      notesPlaceholder: "Cómo nos conociste, qué juegos te gustan…",
      privacyBefore: "Acepto la ",
      privacyLink: "política de privacidad",
      submit: "Solicitar hacerme socio",
      submitting: "Enviando solicitud…",
      submittedTitle: "¡Solicitud recibida!",
      submittedDesc: "Gracias por querer formar parte de KLEFF. En cuanto revisemos tu solicitud recibirás el correo de invitación con el enlace para activar tu cuenta de socio.",
      pendingTitle: "Ya tenemos una solicitud pendiente con este correo",
      pendingDesc: "No hace falta que la envíes de nuevo: te avisaremos por correo en cuanto la aprobemos.",
      alreadyMemberTitle: "Este correo ya corresponde a una cuenta de socio",
      alreadyMemberDesc: "Puedes entrar directamente a tu zona de socio con tu correo y contraseña.",
      loginLink: "Ir a acceso de socios",
      errRequired: "Indica tu nombre y un correo electrónico válido.",
      errPrivacy: "Debes aceptar la política de privacidad para enviar la solicitud.",
      errGeneric: "No se pudo enviar la solicitud. Inténtalo de nuevo.",
    },
    footerLink: "Hazte socio",
  },
  ca: {
    eyebrow: "Comunitat de jocs de taula a Barcelona",
    title: "Forma part del club de jocs de taula més gran de Barcelona. Converteix-te en kleffer.",
    subtitle:
      "Gaudeix d'avantatges reals durant tot l'any, ajuda'ns a fer créixer la ludoteca i forma part activa de la comunitat.",
    feeAmount: "25 €",
    feePeriod: "/ any",
    feeNote: "De data a data, sense renovacions automàtiques",
    heroCta: "Sol·licitar fer-me soci/a",
    benefitsHeading: "Tot el que inclou ser soci o sòcia",
    benefitsIntro: "Agrupat per tipologia perquè vegis d'un cop d'ull tot el que t'emportes en unir-t'hi.",
    groups: {
      savings: {
        title: "Estalvi i descomptes",
        partnersTitle: "Descompte en botigues col·laboradores",
        partnersDesc: "Presenta el teu carnet digital de kleffer i estalvia en les teves compres de jocs a les botigues aliades.",
        partnersEmpty: "Descomptes exclusius actius en botigues col·laboradores de Barcelona per a tots els socis i sòcies.",
        estacioTitle: "1 € de descompte a L'Estació i tornejos",
        estacioDesc: "Paga 5 € en lloc de 6 € en la consumició d'accés a les activitats a L'Estació, i gaudeix de descompte en tornejos.",
        estacioBadge: "5 € en lloc de 6 €",
      },
      games: {
        title: "Jocs i ludoteca",
        rentalsTitle: "Lloguer de jocs",
        rentalsDesc: "Accedeix al catàleg de préstec des de la teva zona de soci i emporta't jocs de la ludoteca a casa.",
        rafflesTitle: "Sorteig de jocs periòdic",
        rafflesDesc: "Participa en sortejos periòdics de jocs de taula, exclusius per a socis i sòcies del club.",
      },
      community: {
        title: "Comunitat i accés",
        whatsappTitle: "Xat privat de WhatsApp per connectar amb altres kleffers",
        whatsappDesc: "Un espai proper per organitzar partides, comentar novetats i mantenir el contacte fora dels esdeveniments.",
        priorityTitle: "Accés prioritari en activitats especials",
        priorityDesc: "Reserva abans que ningú en sessions amb places limitades, esdeveniments temàtics i trobades especials.",
      },
      voice: {
        title: "Veu i vot al club",
        libraryTitle: "Decideix la ludoteca",
        libraryDesc: "Participació activa a l'hora de decidir entrades i sortides de jocs de la ludoteca del club.",
        activitiesTitle: "Crea noves activitats",
        activitiesDesc: "Participació activa en proposar i donar forma a noves activitats, lligues i formats de KLEFF.",
      },
    },
    form: {
      heading: "Sol·licita l'alta de soci/a",
      intro: "Deixa'ns les teves dades. Revisarem la sol·licitud i t'enviarem el correu oficial d'invitació per completar l'alta i obtenir el teu carnet digital.",
      steps: [
        "Envies la sol·licitud en menys d'un minut",
        "L'equip de KLEFF l'aprova i t'envia la invitació per correu",
        "Crees la contrasenya, tries avatar i estrenes el carnet digital",
      ],
      fullNameLabel: "Nom i cognoms *",
      fullNamePlaceholder: "Ex. Laura Garcia",
      emailLabel: "Correu electrònic *",
      emailPlaceholder: "tu@correu.cat",
      phoneLabel: "Telèfon (opcional)",
      phonePlaceholder: "600 000 000",
      notesLabel: "Ens vols explicar alguna cosa? (opcional)",
      notesPlaceholder: "Com ens vas conèixer, quins jocs t'agraden…",
      privacyBefore: "Accepto la ",
      privacyLink: "política de privacitat",
      submit: "Sol·licitar fer-me soci/a",
      submitting: "Enviant sol·licitud…",
      submittedTitle: "Sol·licitud rebuda!",
      submittedDesc: "Gràcies per voler formar part de KLEFF. Tan bon punt revisem la sol·licitud rebràs el correu d'invitació amb l'enllaç per activar el compte.",
      pendingTitle: "Ja tenim una sol·licitud pendent amb aquest correu",
      pendingDesc: "No cal tornar-la a enviar: t'avisarem per correu quan l'aprovem.",
      alreadyMemberTitle: "Aquest correu ja correspon a un compte de soci/a",
      alreadyMemberDesc: "Pots accedir directament a la teva zona de soci amb el teu correu i contrasenya.",
      loginLink: "Anar a l'accés de socis",
      errRequired: "Indica el teu nom i un correu electrònic vàlid.",
      errPrivacy: "Has d'acceptar la política de privacitat per enviar la sol·licitud.",
      errGeneric: "No s'ha pogut enviar la sol·licitud. Torna-ho a provar.",
    },
    footerLink: "Fes-te soci/a",
  },
  en: {
    eyebrow: "Barcelona board game community",
    title: "Be part of Barcelona's largest board game club. Become a kleffer.",
    subtitle:
      "Enjoy year-round perks, help grow our shared game library, and take an active role in the community.",
    feeAmount: "€25",
    feePeriod: "/ year",
    feeNote: "Year to year from your join date, no automatic renewals",
    heroCta: "Apply for membership",
    benefitsHeading: "Everything included with membership",
    benefitsIntro: "Grouped by category so you can see every perk at a glance.",
    groups: {
      savings: {
        title: "Savings & discounts",
        partnersTitle: "Partner store discounts",
        partnersDesc: "Show your digital kleffer member card and save on board games at our partner stores.",
        partnersEmpty: "Exclusive member discounts at Barcelona partner board game stores.",
        estacioTitle: "€1 off at L'Estació & tournaments",
        estacioDesc: "Pay €5 instead of €6 on the entry drink for L'Estació activities, plus discounts on club tournaments.",
        estacioBadge: "€5 instead of €6",
      },
      games: {
        title: "Games & library",
        rentalsTitle: "Board game rentals",
        rentalsDesc: "Browse the lending catalogue in your member area and borrow games from the club library to play at home.",
        rafflesTitle: "Regular member-only raffles",
        rafflesDesc: "Take part in periodic board game raffles exclusively for KLEFF members.",
      },
      community: {
        title: "Community & access",
        whatsappTitle: "Private WhatsApp chat to connect with other kleffers",
        whatsappDesc: "A friendly space to organise games, chat about new releases, and stay connected between meetups.",
        priorityTitle: "Priority access to special activities",
        priorityDesc: "Get early access to limited-seat sessions, themed nights, and special club events.",
      },
      voice: {
        title: "Your voice in the club",
        libraryTitle: "Shape the game library",
        libraryDesc: "Have an active say in which games enter and leave the KLEFF library.",
        activitiesTitle: "Co-create new activities",
        activitiesDesc: "Take an active part in proposing and shaping new activities, leagues, and club formats.",
      },
    },
    form: {
      heading: "Apply to become a member",
      intro: "Leave your details below. Once our team approves your request, you will receive the official invitation email to finish setting up your account and digital member card.",
      steps: [
        "Submit your application in under a minute",
        "The KLEFF team approves it and sends your official invitation email",
        "Set your password, pick your avatar, and get your digital member card",
      ],
      fullNameLabel: "Full name *",
      fullNamePlaceholder: "e.g. Alex Rivera",
      emailLabel: "Email address *",
      emailPlaceholder: "you@email.com",
      phoneLabel: "Phone (optional)",
      phonePlaceholder: "+34 600 000 000",
      notesLabel: "Anything you'd like to share? (optional)",
      notesPlaceholder: "How you found KLEFF, favourite games…",
      privacyBefore: "I accept the ",
      privacyLink: "privacy policy",
      submit: "Apply for membership",
      submitting: "Sending application…",
      submittedTitle: "Application received!",
      submittedDesc: "Thanks for applying to join KLEFF. As soon as our team reviews your request, you'll receive the invitation email with the link to activate your membership.",
      pendingTitle: "We already have a pending application for this email",
      pendingDesc: "No need to submit again — we'll email you as soon as it's approved.",
      alreadyMemberTitle: "This email already belongs to a member account",
      alreadyMemberDesc: "You can sign in directly to your member area using your email and password.",
      loginLink: "Go to member login",
      errRequired: "Please enter your name and a valid email address.",
      errPrivacy: "Please accept the privacy policy before submitting.",
      errGeneric: "Could not send your application. Please try again.",
    },
    footerLink: "Become a member",
  },
};