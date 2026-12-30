/**
 * Textos de la zona de socios: primeros pasos, grupo de WhatsApp y
 * condiciones del alquiler de juegos (solo visibles con sesión de socio).
 */
export interface RentalRules {
  weekday: string;
  cooldownWeeks: number;
  monthlyQuota: number;
  blockIfOverdue: boolean;
}

export interface TermsSection {
  title: string;
  paragraphs: string[];
}

export const memberAreaDict = {
  es: {
    whatsapp: "Grupo de WhatsApp",
    whatsappAria: "Abrir el grupo de WhatsApp de socios (se abre en otra pestaña)",
    guideButton: "Primeros pasos",
    guide: {
      title: "Primeros pasos en KLEFF",
      stepOf: (n: number, total: number) => `Paso ${n} de ${total}`,
      skip: "Saltar",
      back: "Atrás",
      next: "Siguiente",
      finish: "Empezar",
      steps: [
        {
          title: "Tu carnet digital",
          text: "En «Mi carnet» tienes tu carnet de socio con tu número. Enséñalo desde el móvil en las noches de juegos y en los eventos.",
        },
        {
          title: "Alquiler y ludoteca",
          text: "En «Alquiler» puedes ver el catálogo y pedir un juego para llevártelo a casa. Antes de tu primera solicitud tendrás que leer y aceptar las condiciones.",
        },
        {
          title: "Eventos, votaciones e insignias",
          text: "En el inicio verás el calendario de eventos y las votaciones abiertas. Participando irás desbloqueando insignias.",
        },
        {
          title: "Tu perfil de kleffer",
          text: "Completa tu perfil para que otros socios te conozcan y cambia el idioma cuando quieras con el selector de arriba.",
        },
      ],
      whatsappTitle: "Únete al grupo de WhatsApp",
      whatsappText: "Es el chat privado para conectar con otros y otras kleffers.",
    },
    terms: {
      tab: "Condiciones",
      title: "Condiciones del alquiler de juegos",
      intro:
        "El alquiler de juegos es un servicio exclusivo para socios y socias de KLEFF. Al aceptar estas condiciones confirmas que has leído cómo funciona y que te comprometes a cumplirlas.",
      checkbox: "He leído y acepto las condiciones del alquiler de juegos",
      accept: "Aceptar condiciones",
      accepting: "Guardando…",
      acceptedOn: (date: string) => `Aceptaste estas condiciones el ${date}.`,
      acceptedToast: "Condiciones aceptadas. Ya puedes solicitar juegos.",
      goCatalog: "Ir al catálogo",
      error: "No se pudieron guardar. Inténtalo de nuevo.",
      bannerTitle: "Antes de alquilar, acepta las condiciones",
      bannerText: "Solo tienes que hacerlo una vez. Explican cómo se recogen, se devuelven y se cuidan los juegos.",
      bannerCta: "Leer y aceptar",
      cardCta: "Acepta las condiciones para alquilar",
      sections: (r: RentalRules): TermsSection[] => [
        {
          title: "1. Quién puede alquilar",
          paragraphs: [
            "Solo socios y socias de KLEFF con cuenta activa. El alquiler es personal: quien lo solicita es responsable del juego hasta que lo devuelve.",
            "El alquiler es gratuito para socios y socias: está incluido en la cuota.",
          ],
        },
        {
          title: "2. Cómo se solicita",
          paragraphs: [
            "Eliges un juego del catálogo y la noche de juegos en la que quieres recogerlo.",
            "El equipo revisa cada solicitud: el alquiler no está confirmado hasta que la aprobamos. Mientras esté pendiente puedes cancelarla.",
          ],
        },
        {
          title: "3. Recogida y devolución",
          paragraphs: [
            `Recoges el juego en la noche de juegos elegida (${r.weekday}) y lo devuelves en la siguiente noche de juegos, una semana después.`,
          ],
        },
        {
          title: "4. Límites",
          paragraphs: [
            ...(r.monthlyQuota > 0
              ? [`Puedes hacer como máximo ${r.monthlyQuota} ${r.monthlyQuota === 1 ? "solicitud" : "solicitudes"} al mes.`]
              : []),
            ...(r.cooldownWeeks > 0
              ? [
                  `No puedes volver a pedir el mismo juego hasta que pasen ${r.cooldownWeeks} ${r.cooldownWeeks === 1 ? "semana" : "semanas"}.`,
                ]
              : []),
            ...(r.blockIfOverdue
              ? ["Si tienes una devolución atrasada no podrás pedir otro juego hasta devolverlo."]
              : []),
          ],
        },
        {
          title: "5. Lista de espera",
          paragraphs: [
            "Si no quedan copias libres para la fecha elegida, puedes apuntarte a la lista de espera de ese juego.",
          ],
        },
        {
          title: "6. Cuidado del juego",
          paragraphs: [
            "Devuelve el juego completo, ordenado y en el mismo estado en que lo recibiste. Revisa los componentes antes de devolverlo.",
          ],
        },
        {
          title: "7. Pérdidas y daños",
          paragraphs: [
            "Si falta alguna pieza, el juego se daña o se pierde, avisa al equipo cuanto antes. Quien lo alquiló debe reponer el juego o abonar su valor.",
          ],
        },
        {
          title: "8. Cambios en estas condiciones",
          paragraphs: [
            "Si actualizamos estas condiciones te pediremos que las aceptes de nuevo antes de tu siguiente solicitud.",
          ],
        },
      ],
    },
  },
  ca: {
    whatsapp: "Grup de WhatsApp",
    whatsappAria: "Obrir el grup de WhatsApp de socis (s'obre en una altra pestanya)",
    guideButton: "Primers passos",
    guide: {
      title: "Primers passos a KLEFF",
      stepOf: (n: number, total: number) => `Pas ${n} de ${total}`,
      skip: "Omet",
      back: "Enrere",
      next: "Següent",
      finish: "Començar",
      steps: [
        {
          title: "El teu carnet digital",
          text: "A «El meu carnet» tens el teu carnet de soci amb el teu número. Ensenya'l des del mòbil a les nits de jocs i als esdeveniments.",
        },
        {
          title: "Lloguer i ludoteca",
          text: "A «Lloguer» pots veure el catàleg i demanar un joc per emportar-te'l a casa. Abans de la primera sol·licitud hauràs de llegir i acceptar les condicions.",
        },
        {
          title: "Esdeveniments, votacions i insígnies",
          text: "A l'inici veuràs el calendari d'esdeveniments i les votacions obertes. Participant aniràs desbloquejant insígnies.",
        },
        {
          title: "El teu perfil de kleffer",
          text: "Completa el teu perfil perquè altres socis et coneguin i canvia l'idioma quan vulguis amb el selector de dalt.",
        },
      ],
      whatsappTitle: "Uneix-te al grup de WhatsApp",
      whatsappText: "És el xat privat per connectar amb altres kleffers.",
    },
    terms: {
      tab: "Condicions",
      title: "Condicions del lloguer de jocs",
      intro:
        "El lloguer de jocs és un servei exclusiu per a socis i sòcies de KLEFF. En acceptar aquestes condicions confirmes que has llegit com funciona i que et compromets a complir-les.",
      checkbox: "He llegit i accepto les condicions del lloguer de jocs",
      accept: "Acceptar condicions",
      accepting: "Desant…",
      acceptedOn: (date: string) => `Vas acceptar aquestes condicions el ${date}.`,
      acceptedToast: "Condicions acceptades. Ja pots demanar jocs.",
      goCatalog: "Anar al catàleg",
      error: "No s'han pogut desar. Torna-ho a provar.",
      bannerTitle: "Abans de llogar, accepta les condicions",
      bannerText: "Només ho has de fer una vegada. Expliquen com es recullen, es tornen i es cuiden els jocs.",
      bannerCta: "Llegir i acceptar",
      cardCta: "Accepta les condicions per llogar",
      sections: (r: RentalRules): TermsSection[] => [
        {
          title: "1. Qui pot llogar",
          paragraphs: [
            "Només socis i sòcies de KLEFF amb compte actiu. El lloguer és personal: qui el sol·licita és responsable del joc fins que el torna.",
            "El lloguer és gratuït per a socis i sòcies: està inclòs a la quota.",
          ],
        },
        {
          title: "2. Com se sol·licita",
          paragraphs: [
            "Tries un joc del catàleg i la nit de jocs en què el vols recollir.",
            "L'equip revisa cada sol·licitud: el lloguer no està confirmat fins que l'aprovem. Mentre estigui pendent la pots cancel·lar.",
          ],
        },
        {
          title: "3. Recollida i devolució",
          paragraphs: [
            `Reculls el joc la nit de jocs triada (${r.weekday}) i el tornes la nit de jocs següent, una setmana després.`,
          ],
        },
        {
          title: "4. Límits",
          paragraphs: [
            ...(r.monthlyQuota > 0
              ? [`Pots fer com a màxim ${r.monthlyQuota} ${r.monthlyQuota === 1 ? "sol·licitud" : "sol·licituds"} al mes.`]
              : []),
            ...(r.cooldownWeeks > 0
              ? [
                  `No pots tornar a demanar el mateix joc fins que passin ${r.cooldownWeeks} ${r.cooldownWeeks === 1 ? "setmana" : "setmanes"}.`,
                ]
              : []),
            ...(r.blockIfOverdue
              ? ["Si tens una devolució endarrerida no podràs demanar un altre joc fins que el tornis."]
              : []),
          ],
        },
        {
          title: "5. Llista d'espera",
          paragraphs: [
            "Si no queden còpies lliures per a la data triada, pots apuntar-te a la llista d'espera d'aquell joc.",
          ],
        },
        {
          title: "6. Cura del joc",
          paragraphs: [
            "Torna el joc complet, endreçat i en el mateix estat en què el vas rebre. Revisa els components abans de tornar-lo.",
          ],
        },
        {
          title: "7. Pèrdues i danys",
          paragraphs: [
            "Si falta alguna peça, el joc es fa malbé o es perd, avisa l'equip com més aviat millor. Qui el va llogar ha de reposar el joc o abonar-ne el valor.",
          ],
        },
        {
          title: "8. Canvis en aquestes condicions",
          paragraphs: [
            "Si actualitzem aquestes condicions et demanarem que les acceptis de nou abans de la teva propera sol·licitud.",
          ],
        },
      ],
    },
  },
  en: {
    whatsapp: "WhatsApp group",
    whatsappAria: "Open the members' WhatsApp group (opens in a new tab)",
    guideButton: "First steps",
    guide: {
      title: "First steps at KLEFF",
      stepOf: (n: number, total: number) => `Step ${n} of ${total}`,
      skip: "Skip",
      back: "Back",
      next: "Next",
      finish: "Get started",
      steps: [
        {
          title: "Your digital card",
          text: "Under “My card” you'll find your membership card with your number. Show it on your phone at game nights and events.",
        },
        {
          title: "Rentals and game library",
          text: "Under “Rentals” you can browse the catalogue and request a game to take home. Before your first request you'll need to read and accept the terms.",
        },
        {
          title: "Events, polls and badges",
          text: "On the home screen you'll see the events calendar and open polls. Taking part unlocks badges.",
        },
        {
          title: "Your kleffer profile",
          text: "Fill in your profile so other members get to know you, and switch language any time with the selector at the top.",
        },
      ],
      whatsappTitle: "Join the WhatsApp group",
      whatsappText: "It's the private chat to connect with other kleffers.",
    },
    terms: {
      tab: "Terms",
      title: "Game rental terms",
      intro:
        "Game rental is a service for KLEFF members only. By accepting these terms you confirm that you've read how it works and agree to follow them.",
      checkbox: "I have read and accept the game rental terms",
      accept: "Accept terms",
      accepting: "Saving…",
      acceptedOn: (date: string) => `You accepted these terms on ${date}.`,
      acceptedToast: "Terms accepted. You can now request games.",
      goCatalog: "Go to the catalogue",
      error: "Couldn't save. Please try again.",
      bannerTitle: "Accept the terms before renting",
      bannerText: "You only need to do it once. They explain how games are picked up, returned and looked after.",
      bannerCta: "Read and accept",
      cardCta: "Accept the terms to rent",
      sections: (r: RentalRules): TermsSection[] => [
        {
          title: "1. Who can rent",
          paragraphs: [
            "Only KLEFF members with an active account. Rentals are personal: whoever requests the game is responsible for it until it's returned.",
            "Rentals are free for members: they're included in the membership fee.",
          ],
        },
        {
          title: "2. How to request",
          paragraphs: [
            "Pick a game from the catalogue and the game night when you want to collect it.",
            "The team reviews every request: the rental isn't confirmed until we approve it. You can cancel it while it's pending.",
          ],
        },
        {
          title: "3. Pick-up and return",
          paragraphs: [
            `You collect the game on the game night you chose (${r.weekday}) and return it on the next game night, one week later.`,
          ],
        },
        {
          title: "4. Limits",
          paragraphs: [
            ...(r.monthlyQuota > 0
              ? [`You can make up to ${r.monthlyQuota} ${r.monthlyQuota === 1 ? "request" : "requests"} per month.`]
              : []),
            ...(r.cooldownWeeks > 0
              ? [
                  `You can't request the same game again until ${r.cooldownWeeks} ${r.cooldownWeeks === 1 ? "week has" : "weeks have"} passed.`,
                ]
              : []),
            ...(r.blockIfOverdue
              ? ["If you have an overdue return you can't request another game until you bring it back."]
              : []),
          ],
        },
        {
          title: "5. Waiting list",
          paragraphs: [
            "If there are no free copies for the date you chose, you can join the waiting list for that game.",
          ],
        },
        {
          title: "6. Looking after the game",
          paragraphs: [
            "Return the game complete, tidy and in the same condition you received it. Check the components before returning it.",
          ],
        },
        {
          title: "7. Loss and damage",
          paragraphs: [
            "If a piece is missing, or the game is damaged or lost, tell the team as soon as possible. Whoever rented it must replace the game or pay its value.",
          ],
        },
        {
          title: "8. Changes to these terms",
          paragraphs: [
            "If we update these terms we'll ask you to accept them again before your next request.",
          ],
        },
      ],
    },
  },
} as const;
