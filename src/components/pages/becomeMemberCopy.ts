import type { Locale } from "@/i18n/config";

interface SpendItem {
  title: string;
  description: string;
}

export interface BecomeMemberCopy {
  title: string;
  subtitle: string;
  /** Mientras el alquiler está en standby. */
  subtitleSoon: string;
  heroCta: string;
  heroImageAlt: string;
  benefitsHeading: string;
  groups: {
    savings: {
      title: string;
      partnersTitle: string;
      partnersDesc: string;
      partnersEmpty: string;
      partnersSoon: string;
      estacioTitle: string;
      estacioDesc: string;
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
    emailLabel: string;
    emailPlaceholder: string;
    consentBefore: string;
    privacyLink: string;
    consentBetween: string;
    termsLink: string;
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
  spend: {
    headingBefore: string;
    headingMark: string;
    items: [SpendItem, SpendItem, SpendItem];
  };
  faq: {
    heading: string;
    items: { question: string; answer: string }[];
  };
  footerLink: string;
}

export const becomeMemberCopy: Record<Locale, BecomeMemberCopy> = {
  es: {
    title: "Hazte kleffer por solo 25\u00a0€ al\u00a0año",
    subtitle: "Ahorra, llévate juegos a casa y decide qué se juega en KLEFF. Sin renovación automática.",
    subtitleSoon: "Ahorra, llévate juegos a casa (próximamente) y decide qué se juega en KLEFF. Sin renovación automática.",
    heroCta: "Solicitar alta",
    heroImageAlt: "Tablero de juego con fichas, cartas, un dado y meeples",
    benefitsHeading: "Beneficios",
    groups: {
      savings: {
        title: "Ahorro y descuentos",
        partnersTitle: "Descuento en tiendas colaboradoras",
        partnersDesc: "Presenta tu carnet digital de kleffer y ahorra en tus compras de juegos en nuestras tiendas aliadas.",
        partnersEmpty: "Mathom y Espai de Joc.",
        partnersSoon: "Próximamente, más tiendas.",
        estacioTitle: "1 € de descuento en L'Estació y torneos",
        estacioDesc: "Paga 5 € en vez de 6 € en la consumición de acceso a las actividades en L'Estació, y disfruta de descuento en torneos.",
      },
      games: {
        title: "Ludoteca y juegos",
        rentalsTitle: "Alquiler de juegos",
        rentalsDesc: "Accede al catálogo de préstamo desde tu zona de socio y llévate juegos de nuestra ludoteca a casa.",
        rafflesTitle: "Sorteo de juegos periódico",
        rafflesDesc: "Participa en sorteos periódicos de juegos de mesa, exclusivos para socios y socias del club.",
      },
      community: {
        title: "Comunidad y actividades",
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
      heading: "Solicita tu alta como socio o socia",
      intro: "Deja tu correo y te enviamos la invitación. El pago se hace por transferencia una vez te demos de alta.",
      emailLabel: "Correo electrónico *",
      emailPlaceholder: "tu@correo.com",
      consentBefore: "He leído la ",
      privacyLink: "política de privacidad",
      consentBetween: " y acepto los ",
      termsLink: "términos y condiciones",
      submit: "Solicitar alta",
      submitting: "Enviando solicitud…",
      submittedTitle: "¡Solicitud recibida!",
      submittedDesc: "Gracias por querer formar parte de KLEFF. En cuanto revisemos tu solicitud recibirás el correo de invitación con el enlace para activar tu cuenta de socio.",
      pendingTitle: "Ya tenemos una solicitud pendiente con este correo",
      pendingDesc: "No hace falta que la envíes de nuevo: te avisaremos por correo en cuanto la aprobemos.",
      alreadyMemberTitle: "Este correo ya corresponde a una cuenta de socio",
      alreadyMemberDesc: "Puedes entrar directamente a tu zona de socio con tu correo y contraseña.",
      loginLink: "Ir a acceso de socios",
      errRequired: "Indica un correo electrónico válido.",
      errPrivacy: "Debes aceptar la política de privacidad y los términos y condiciones.",
      errGeneric: "No se pudo enviar la solicitud. Inténtalo de nuevo.",
    },
    spend: {
      headingBefore: "A qué se destina ",
      headingMark: "la cuota",
      items: [
        {
          title: "Mantener y actualizar la ludoteca",
          description: "Añadir títulos a la ludoteca, tanto novedades como reposiciones, y mejorar su almacenamiento.",
        },
        {
          title: "Materiales",
          description: "Materiales para las actividades (pegatinas, rotuladores o similares), fotocopias, etcétera.",
        },
        {
          title: "Gastos operativos",
          description: "Mantenimiento de la página web, seguro de responsabilidad civil, gastos bancarios, etcétera.",
        },
      ],
    },
    faq: {
      heading: "Preguntas frecuentes",
      items: [
        {
          question: "¿Tengo que ser socio para participar en un evento de KLEFF?",
          answer: "No. Las actividades recurrentes son abiertas a cualquier persona, sea socia o no. Formar parte de KLEFF como socio o socia añade las ventajas descritas en esta página.",
        },
        {
          question: "¿La cuota se renueva automáticamente?",
          answer: "No. Dura un año desde tu alta y no hay renovación automática.",
        },
        {
          question: "¿Cómo y cuándo se paga?",
          answer: "Por transferencia bancaria, una vez te demos de alta como socio o socia.",
        },
        {
          question: "¿Cuánto tarda la invitación?",
          answer: "Las invitaciones se revisan por un humano que forma parte de la organización de KLEFF. Generalmente se aprueban en un máximo de 48 horas.",
        },
      ],
    },
    footerLink: "Hazte socio",
  },
  ca: {
    title: "Fes-te kleffer per només 25\u00a0€ l'any",
    subtitle: "Estalvia, emporta't jocs a casa i decideix a què es juga a KLEFF. Sense renovació automàtica.",
    subtitleSoon: "Estalvia, emporta't jocs a casa (properament) i decideix a què es juga a KLEFF. Sense renovació automàtica.",
    heroCta: "Sol·licitar l'alta",
    heroImageAlt: "Tauler de joc amb fitxes, cartes, un dau i meeples",
    benefitsHeading: "Avantatges",
    groups: {
      savings: {
        title: "Estalvi i descomptes",
        partnersTitle: "Descompte en botigues col·laboradores",
        partnersDesc: "Presenta el teu carnet digital de kleffer i estalvia en les teves compres de jocs a les botigues aliades.",
        partnersEmpty: "Mathom i Espai de Joc.",
        partnersSoon: "Aviat, més botigues.",
        estacioTitle: "1 € de descompte a L'Estació i tornejos",
        estacioDesc: "Paga 5 € en lloc de 6 € en la consumició d'accés a les activitats a L'Estació, i gaudeix de descompte en tornejos.",
      },
      games: {
        title: "Ludoteca i jocs",
        rentalsTitle: "Lloguer de jocs",
        rentalsDesc: "Accedeix al catàleg de préstec des de la teva zona de soci i emporta't jocs de la ludoteca a casa.",
        rafflesTitle: "Sorteig de jocs periòdic",
        rafflesDesc: "Participa en sortejos periòdics de jocs de taula, exclusius per a socis i sòcies del club.",
      },
      community: {
        title: "Comunitat i activitats",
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
      heading: "Sol·licita l'alta com a soci o sòcia",
      intro: "Deixa el teu correu i t'enviarem la invitació. El pagament es fa per transferència un cop et donem d'alta.",
      emailLabel: "Correu electrònic *",
      emailPlaceholder: "tu@correu.cat",
      consentBefore: "He llegit la ",
      privacyLink: "política de privacitat",
      consentBetween: " i accepto els ",
      termsLink: "termes i condicions",
      submit: "Sol·licitar fer-me soci/a",
      submitting: "Enviant sol·licitud…",
      submittedTitle: "Sol·licitud rebuda!",
      submittedDesc: "Gràcies per voler formar part de KLEFF. Tan bon punt revisem la sol·licitud rebràs el correu d'invitació amb l'enllaç per activar el compte.",
      pendingTitle: "Ja tenim una sol·licitud pendent amb aquest correu",
      pendingDesc: "No cal tornar-la a enviar: t'avisarem per correu quan l'aprovem.",
      alreadyMemberTitle: "Aquest correu ja correspon a un compte de soci/a",
      alreadyMemberDesc: "Pots accedir directament a la teva zona de soci amb el teu correu i contrasenya.",
      loginLink: "Anar a l'accés de socis",
      errRequired: "Indica un correu electrònic vàlid.",
      errPrivacy: "Has d'acceptar la política de privacitat i els termes i condicions.",
      errGeneric: "No s'ha pogut enviar la sol·licitud. Torna-ho a provar.",
    },
    spend: {
      headingBefore: "A què es destina ",
      headingMark: "la quota",
      items: [
        {
          title: "Mantenir i actualitzar la ludoteca",
          description: "Afegir títols a la ludoteca, tant novetats com reposicions, i millorar-ne l'emmagatzematge.",
        },
        {
          title: "Materials",
          description: "Materials per a les activitats (adhesius, retoladors o similars), fotocòpies, etcètera.",
        },
        {
          title: "Despeses operatives",
          description: "Manteniment del web, assegurança de responsabilitat civil, despeses bancàries, etcètera.",
        },
      ],
    },
    faq: {
      heading: "Preguntes freqüents",
      items: [
        {
          question: "He de ser soci per participar en un esdeveniment de KLEFF?",
          answer: "No. Les activitats recurrents són obertes a qualsevol persona, sigui sòcia o no. Formar part de KLEFF com a soci o sòcia hi afegeix els avantatges descrits en aquesta pàgina.",
        },
        {
          question: "La quota es renova automàticament?",
          answer: "No. Dura un any des de la teva alta i no hi ha renovació automàtica.",
        },
        {
          question: "Com i quan es paga?",
          answer: "Per transferència bancària, un cop et donem d'alta com a soci o sòcia.",
        },
        {
          question: "Quant triga la invitació?",
          answer: "Les invitacions les revisa una persona de l'organització de KLEFF. Generalment s'aproven en un màxim de 48 hores.",
        },
      ],
    },
    footerLink: "Fes-te soci/a",
  },
  en: {
    title: "Become a kleffer for just €25 a\u00a0year",
    subtitle: "Save money, take games home and decide what gets played at KLEFF. No automatic renewal.",
    subtitleSoon: "Save money, take games home (coming soon) and decide what gets played at KLEFF. No automatic renewal.",
    heroCta: "Apply to join",
    heroImageAlt: "Game board with pawns, cards, a die and meeples",
    benefitsHeading: "Benefits",
    groups: {
      savings: {
        title: "Savings & discounts",
        partnersTitle: "Partner store discounts",
        partnersDesc: "Show your digital kleffer member card and save on board games at our partner stores.",
        partnersEmpty: "Mathom and Espai de Joc.",
        partnersSoon: "More shops coming soon.",
        estacioTitle: "€1 off at L'Estació & tournaments",
        estacioDesc: "Pay €5 instead of €6 on the entry drink for L'Estació activities, plus discounts on club tournaments.",
      },
      games: {
        title: "Library & games",
        rentalsTitle: "Board game rentals",
        rentalsDesc: "Browse the lending catalogue in your member area and borrow games from the club library to play at home.",
        rafflesTitle: "Regular member-only raffles",
        rafflesDesc: "Take part in periodic board game raffles exclusively for KLEFF members.",
      },
      community: {
        title: "Community & activities",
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
      intro: "Leave your email and we'll send you the invitation. You pay by bank transfer once we've signed you up.",
      emailLabel: "Email address *",
      emailPlaceholder: "you@email.com",
      consentBefore: "I have read the ",
      privacyLink: "privacy policy",
      consentBetween: " and I accept the ",
      termsLink: "terms and conditions",
      submit: "Apply for membership",
      submitting: "Sending application…",
      submittedTitle: "Application received!",
      submittedDesc: "Thanks for applying to join KLEFF. As soon as our team reviews your request, you'll receive the invitation email with the link to activate your membership.",
      pendingTitle: "We already have a pending application for this email",
      pendingDesc: "No need to submit again — we'll email you as soon as it's approved.",
      alreadyMemberTitle: "This email already belongs to a member account",
      alreadyMemberDesc: "You can sign in directly to your member area using your email and password.",
      loginLink: "Go to member login",
      errRequired: "Please enter a valid email address.",
      errPrivacy: "You need to accept the privacy policy and the terms and conditions.",
      errGeneric: "Could not send your application. Please try again.",
    },
    spend: {
      headingBefore: "Where the ",
      headingMark: "fee goes",
      items: [
        {
          title: "Looking after and updating the library",
          description: "Adding titles to the library, both new releases and replacements, and improving how it is stored.",
        },
        {
          title: "Supplies",
          description: "Materials for activities (stickers, markers and the like), photocopies and so on.",
        },
        {
          title: "Running costs",
          description: "Website maintenance, public liability insurance, bank charges and so on.",
        },
      ],
    },
    faq: {
      heading: "Frequently asked questions",
      items: [
        {
          question: "Do I have to be a member to take part in a KLEFF event?",
          answer: "No. Recurring activities are open to everyone, member or not. Joining KLEFF as a member adds the benefits described on this page.",
        },
        {
          question: "Does the fee renew automatically?",
          answer: "No. It lasts one year from the day you join, with no automatic renewal.",
        },
        {
          question: "How and when do I pay?",
          answer: "By bank transfer, once we've signed you up as a member.",
        },
        {
          question: "How long does the invitation take?",
          answer: "A person on the KLEFF team reviews each request. They're usually approved within 48 hours.",
        },
      ],
    },
    footerLink: "Become a member",
  },
};