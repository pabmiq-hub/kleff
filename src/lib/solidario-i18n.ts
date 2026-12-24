// Idiomas de Solidario: una sola edición, tres idiomas. El castellano es la base;
// las traducciones que falten se muestran en castellano (nunca un hueco en blanco).
import { euros, type TicketRules } from "./solidario";

export const SOL_LANGS = ["es", "ca", "en"] as const;
export type SolLang = (typeof SOL_LANGS)[number];
export const SOL_LANG_NAMES: Record<SolLang, string> = { es: "Castellano", ca: "Català", en: "English" };
export const solLang = (v: unknown): SolLang => (v === "ca" || v === "en" ? v : "es");

/** Textos del organizador que se pueden traducir. */
export const EVENT_TEXT_FIELDS = ["title", "location", "description", "payment_info", "legal_info", "prizes_intro", "closing_message"] as const;
export const PRIZE_TEXT_FIELDS = ["title", "description"] as const;
export type Translations = Partial<Record<"ca" | "en", Record<string, string>>>;

/** Devuelve la fila con sus textos en el idioma pedido; cada campo vacío cae al castellano. */
export function localize<T extends Record<string, unknown>>(row: T, i18n: unknown, lang: SolLang, fields: readonly string[]): T {
  if (lang === "es" || !i18n || typeof i18n !== "object") return row;
  const tr = (i18n as Translations)[lang];
  if (!tr || typeof tr !== "object") return row;
  const out: Record<string, unknown> = { ...row };
  for (const f of fields) {
    const v = tr[f];
    if (typeof v === "string" && v.trim()) out[f] = v;
  }
  return out as T;
}

/** Limpia las traducciones antes de guardarlas: solo idiomas y campos conocidos, sin vacíos. */
export function cleanTranslations(input: unknown, fields: readonly string[], max = 6000): Translations {
  const out: Translations = {};
  if (!input || typeof input !== "object") return out;
  for (const lang of ["ca", "en"] as const) {
    const src = (input as Record<string, unknown>)[lang];
    if (!src || typeof src !== "object") continue;
    const clean: Record<string, string> = {};
    for (const f of fields) {
      const v = (src as Record<string, unknown>)[f];
      if (typeof v === "string" && v.trim()) clean[f] = v.trim().slice(0, max);
    }
    if (Object.keys(clean).length) out[lang] = clean;
  }
  return out;
}

export const solPath = (lang: SolLang, slug: string, prizes = false) =>
  `${lang === "es" ? "" : `/${lang}`}/solidario/${slug}${prizes ? "/premios" : ""}`;
export const solLookupPath = (lang: SolLang, slug: string) => `${solPath(lang, slug)}/consulta`;

const DATE_LOCALE: Record<SolLang, string> = { es: "es-ES", ca: "ca-ES", en: "en-GB" };
export const solDate = (d: string, lang: SolLang) =>
  new Date(d).toLocaleString(DATE_LOCALE[lang], { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Madrid" });

/** Día y hora por separado, para destacarlos en la cabecera del evento. */
export const solDay = (d: string, lang: SolLang) => {
  const day = new Date(d).toLocaleDateString(DATE_LOCALE[lang], { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" });
  return day.charAt(0).toUpperCase() + day.slice(1);
};
export const solTime = (d: string, lang: SolLang) =>
  new Date(d).toLocaleTimeString(DATE_LOCALE[lang], { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Madrid" });

const nums = (n: number, lang: SolLang) =>
  lang === "en" ? (n === 1 ? "number" : "numbers") : lang === "ca" ? (n === 1 ? "número" : "números") : n === 1 ? "número" : "números";

export function describeRulesIn(r: TicketRules, lang: SolLang): string {
  if (lang === "en") return `1 number for every ${euros(r.euros_per_ticket)}` + (r.bonus_enabled ? ` · +${r.bonus_tickets} extra for every ${euros(r.bonus_every)}` : "");
  if (lang === "ca") return `1 número per cada ${euros(r.euros_per_ticket)}` + (r.bonus_enabled ? ` · +${r.bonus_tickets} extra per cada ${euros(r.bonus_every)}` : "");
  return `1 número por cada ${euros(r.euros_per_ticket)}` + (r.bonus_enabled ? ` · +${r.bonus_tickets} extra por cada ${euros(r.bonus_every)}` : "");
}

const es = {
  badge: "Evento solidario",
  when: "Cuándo",
  where: "Dónde",
  atTime: (h: string) => `a las ${h} h`,
  metaSuffix: "Rifa solidaria de KLEFF",
  metaFallback: "Haz tu aportación y consigue números para la rifa solidaria de KLEFF.",
  notFoundTitle: "Este evento solidario no existe",
  notFoundText: "Puede que el enlace haya cambiado o que aún no esté publicado.",
  pageNotFound: "Esta página no existe",
  language: "Idioma",
  thanks: (n: string) => `¡Gracias, ${n}!`,
  thanksText: (amount: string) => [`Hemos anotado tu aportación de `, amount, `. Solo falta el abono: cuando lo validemos te enviaremos por correo tus números para la rifa.`] as [string, string, string],
  mailed: "Te hemos enviado estas mismas instrucciones por correo.",
  seePrizes: "Ver los premios",
  another: "Hacer otra aportación",
  raffle: "Rifa solidaria",
  prizesBtn: (n: number, more = false) => (n > 1 ? `Ver los ${n} premios` : n ? "Ver el premio" : "Premios") + (more ? " (y más en camino)" : ""),
  winningNumbers: "Números premiados",
  closed: "Las aportaciones para este evento están cerradas.",
  closedThanks: "¡Gracias a todas las personas que habéis participado!",
  formTitle: "Haz tu aportación",
  nickname: "Pseudónimo",
  nicknamePh: "Como quieres aparecer en la rifa",
  email: "Correo electrónico",
  emailPh: "Aquí recibirás tus números",
  amount: "Importe (€)",
  willGet: (amount: string, n: number) => [`Con ${amount} recibirás `, `${n} ${nums(n, "es")}`] as [string, string],
  plusPrevious: " (más lo que sume con tus aportaciones anteriores)",
  repeat: "Ya he hecho antes una aportación para este evento",
  repeatHint: "Usa el mismo correo que la otra vez y tus nuevos números se sumarán a los que ya tienes.",
  howToPay: "Cómo hacer el abono",
  payFallback: "Por Bizum o transferencia.",
  payConcept: "Indica tu pseudónimo en el concepto, igual que en el formulario",
  method: "¿Cómo harás el abono?",
  methods: { transfer: "Transferencia", bizum: "Bizum", cash: "Efectivo", paypal: "PayPal", other: "Otros" },
  payCash: "Entrega el importe en efectivo a la organización el día del evento y di tu pseudónimo",
  errMethod: "Elige cómo harás el abono.",
  mailMethod: "Forma de abono elegida:",
  legal: "Información legal",
  consent: "He leído y acepto la información legal.",
  sending: "Enviando…",
  submit: "Enviar mi aportación",
  errAmount: "Escribe un importe en euros.",
  errNickname: "Escribe un pseudónimo.",
  errEmail: "Revisa el correo electrónico.",
  errConsent: "Debes aceptar la información legal.",
  errData: "Revisa los datos.",
  errClosed: "Las aportaciones para este evento están cerradas.",
  errTooMany: "Ya tienes varias aportaciones pendientes de abono con este correo. Escríbenos a hola@kleff.es si necesitas ayuda.",
  prizesBadge: "Premios de la rifa",
  prizesMeta: (t: string) => `Premios de ${t} · KLEFF`,
  prizesMetaFallback: (t: string) => `Juegos y regalos donados para la rifa solidaria ${t}.`,
  join: "Quiero participar",
  donatedBy: "Donado por",
  prizesSoon: "Muy pronto publicaremos aquí los premios.",
  units: (n: number) => `${n} unidades`,
  moreTitle: "¡Y muchos más por llegar!",
  moreText: "Seguimos recibiendo juegos y regalos. Vuelve pronto para ver las novedades.",
  sponsors: "Entidades que han donado",
  sponsorsThanks: "Gracias a quienes hacen posible esta rifa.",
  // Correos
  mailFooter: "¿Dudas? Responde a este correo y te contestamos.",
  mailHello: (n: string) => `Hola, <strong>${n}</strong>:`,
  mailPendingTitle: "Tu aportación sigue pendiente",
  mailReceivedTitle: "¡Gracias por sumarte!",
  mailPendingText: (t: string, a: string) => `Te apuntaste a <strong>${t}</strong> con una aportación de <strong>${a}</strong>, pero todavía no nos consta el abono.`,
  mailReceivedText: (t: string, a: string) => `Hemos recibido tu inscripción a <strong>${t}</strong> con una aportación de <strong>${a}</strong>.`,
  mailConcept: "Indica tu pseudónimo en el concepto:",
  mailAfterPay: (rules: string) => `En cuanto validemos el pago te enviaremos tus números para la rifa (${rules}).`,
  mailPendingHelp: "Si ya lo has abonado o al final no puedes participar, responde a este correo y lo arreglamos.",
  mailPendingSubject: (t: string) => `Recordatorio: tu aportación a ${t}`,
  mailReceivedSubject: (t: string) => `Tu aportación a ${t}`,
  mailPendingPreview: (a: string) => `Aportación de ${a} pendiente de abono`,
  mailTicketsTitle: "¡Ya tienes tus números!",
  mailNoTicketsTitle: "Aportación recibida",
  mailValidated: (t: string, a: string) => `Hemos validado tu aportación a <strong>${t}</strong>. Llevas aportados <strong>${a}</strong>. ¡Mil gracias!`,
  mailTopUp: (n: number, list: string) => `Has sumado <strong>${n}</strong> ${n === 1 ? "número nuevo" : "números nuevos"}: ${list}.`,
  mailYourNumbers: "Tus números para la rifa",
  mailCount: (n: number) => `${n} ${nums(n, "es")}`,
  mailNotEnough: (rules: string) => `Con este importe todavía no llegas a un número para la rifa (${rules}). Si haces otra aportación con este mismo correo, se sumará a la anterior.`,
  mailKeep: "Guarda este correo: si te toca algún premio te avisaremos aquí.",
  mailTicketsSubject: (n: number, t: string) => `Tus ${n} ${nums(n, "es")} para ${t}`,
  mailNoTicketsSubject: (t: string) => `Aportación recibida · ${t}`,
  mailTicketsPreview: (list: string) => `Tus números: ${list}`,
  mailWinTitle: (n: string) => `¡Enhorabuena, ${n}!`,
  mailWinText: (t: string, n: number) => `En la rifa de <strong>${t}</strong> ${n === 1 ? "ha salido uno de tus números" : `han salido ${n} de tus números`}:`,
  mailWinCollect: (n: number) => `Responde a este correo y te contamos cómo recoger ${n === 1 ? "tu premio" : "tus premios"}. ¡Gracias por tu aportación!`,
  mailWinSubject: (t: string) => `¡Te ha tocado un premio en ${t}!`,
  mailWinPreview: "Uno de tus números ha sido premiado",
  lookupBadge: "Consulta privada",
  lookupTitle: "Tus números y premios",
  lookupIntro: "Escribe el correo o el pseudónimo con el que hiciste tu aportación. Solo verás tus números.",
  lookupLabel: "Correo o pseudónimo",
  lookupBtn: "Consultar",
  lookupBusy: "Consultando…",
  lookupNone: "No encontramos ninguna aportación con ese correo o pseudónimo. Revisa cómo lo escribiste o pregunta en la mesa de la organización.",
  lookupAmbiguous: "Hay más de una persona con ese pseudónimo. Escribe tu correo para ver tus números.",
  lookupError: "No se pudo consultar. Inténtalo de nuevo.",
  lookupPending: "Tienes una aportación pendiente de validar. Pasa por la mesa de la organización para recibir tus números.",
  lookupNoNumbers: "Todavía no tienes números.",
  lookupOf: (n: string) => `Números de ${n}`,
  lookupSummary: (n: number, w: number) => `${n} ${nums(n, "es")} · ${w} ${w === 1 ? "premiado" : "premiados"}`,
  lookupWon: "Premiado",
  lookupPrizeNo: (n: number) => `Premio n.º ${n}`,
  lookupNoPrize: "Sin premio por ahora",
  lookupCollect: "Enseña esta pantalla en la mesa de la organización para recoger tu premio.",
  lookupAgain: "Hacer otra consulta",
  lookupMeta: (t: string) => `Consulta tus números · ${t}`,
  boxLabel: (n: number) => `Caja ${n}`,
  // Correo de cierre
  mailClosingSubject: (t: string) => `Gracias por tu aportación a ${t} ⭐`,
  mailClosingTitle: "¡Gracias por tu aportación!",
  mailClosingThanks: (t: string) => `Gracias por tu aportación a la rifa solidaria <strong>${t}</strong>.`,
  mailClosingDefault: "Nos vemos muy pronto.",
  mailClosingReview: "Nos ayudaría muchísimo a mantener las actividades de la Associació Lúdica que nos valoraras con <strong>5 ⭐ en Google</strong>. Solo te llevará un minuto.",
  mailClosingCta: "⭐ Dejar una reseña en Google",
  mailClosingPreview: "Gracias por participar. ¿Nos dejas una reseña en Google?",
};
export type SolCopy = typeof es;

const ca: SolCopy = {
  badge: "Esdeveniment solidari",
  when: "Quan",
  where: "On",
  atTime: (h: string) => `a les ${h} h`,
  metaSuffix: "Rifa solidària de KLEFF",
  metaFallback: "Fes la teva aportació i aconsegueix números per a la rifa solidària de KLEFF.",
  notFoundTitle: "Aquest esdeveniment solidari no existeix",
  notFoundText: "Pot ser que l'enllaç hagi canviat o que encara no estigui publicat.",
  pageNotFound: "Aquesta pàgina no existeix",
  language: "Idioma",
  thanks: (n) => `Gràcies, ${n}!`,
  thanksText: (amount) => [`Hem anotat la teva aportació de `, amount, `. Només falta l'abonament: quan el validem t'enviarem per correu els teus números per a la rifa.`] as [string, string, string],
  mailed: "T'hem enviat aquestes mateixes instruccions per correu.",
  seePrizes: "Veure els premis",
  another: "Fer una altra aportació",
  raffle: "Rifa solidària",
  prizesBtn: (n, more = false) => (n > 1 ? `Veure els ${n} premis` : n ? "Veure el premi" : "Premis") + (more ? " (i més en camí)" : ""),
  winningNumbers: "Números premiats",
  closed: "Les aportacions per a aquest esdeveniment estan tancades.",
  closedThanks: "Gràcies a totes les persones que hi heu participat!",
  formTitle: "Fes la teva aportació",
  nickname: "Pseudònim",
  nicknamePh: "Com vols aparèixer a la rifa",
  email: "Correu electrònic",
  emailPh: "Aquí rebràs els teus números",
  amount: "Import (€)",
  willGet: (amount, n) => [`Amb ${amount} rebràs `, `${n} ${nums(n, "ca")}`] as [string, string],
  plusPrevious: " (més el que sumi amb les teves aportacions anteriors)",
  repeat: "Ja he fet abans una aportació per a aquest esdeveniment",
  repeatHint: "Fes servir el mateix correu que l'altra vegada i els teus números nous se sumaran als que ja tens.",
  howToPay: "Com fer l'abonament",
  payFallback: "Per Bizum o transferència.",
  payConcept: "Indica el teu pseudònim al concepte, igual que al formulari",
  method: "Com faràs l'abonament?",
  methods: { transfer: "Transferència", bizum: "Bizum", cash: "Efectiu", paypal: "PayPal", other: "Altres" },
  payCash: "Lliura l'import en efectiu a l'organització el dia de l'esdeveniment i digues el teu pseudònim",
  errMethod: "Tria com faràs l'abonament.",
  mailMethod: "Forma d'abonament triada:",
  legal: "Informació legal",
  consent: "He llegit i accepto la informació legal.",
  sending: "Enviant…",
  submit: "Enviar la meva aportació",
  errAmount: "Escriu un import en euros.",
  errNickname: "Escriu un pseudònim.",
  errEmail: "Revisa el correu electrònic.",
  errConsent: "Has d'acceptar la informació legal.",
  errData: "Revisa les dades.",
  errClosed: "Les aportacions per a aquest esdeveniment estan tancades.",
  errTooMany: "Ja tens diverses aportacions pendents d'abonament amb aquest correu. Escriu-nos a hola@kleff.es si necessites ajuda.",
  prizesBadge: "Premis de la rifa",
  prizesMeta: (t) => `Premis de ${t} · KLEFF`,
  prizesMetaFallback: (t) => `Jocs i regals donats per a la rifa solidària ${t}.`,
  join: "Vull participar-hi",
  donatedBy: "Donat per",
  prizesSoon: "Ben aviat publicarem aquí els premis.",
  units: (n) => `${n} unitats`,
  moreTitle: "I molts més per arribar!",
  moreText: "Continuem rebent jocs i regals. Torna aviat per veure les novetats.",
  sponsors: "Entitats que han donat",
  sponsorsThanks: "Gràcies a qui fa possible aquesta rifa.",
  mailFooter: "Dubtes? Respon a aquest correu i et contestem.",
  mailHello: (n) => `Hola, <strong>${n}</strong>:`,
  mailPendingTitle: "La teva aportació continua pendent",
  mailReceivedTitle: "Gràcies per sumar-t'hi!",
  mailPendingText: (t, a) => `Et vas apuntar a <strong>${t}</strong> amb una aportació de <strong>${a}</strong>, però encara no ens consta l'abonament.`,
  mailReceivedText: (t, a) => `Hem rebut la teva inscripció a <strong>${t}</strong> amb una aportació de <strong>${a}</strong>.`,
  mailConcept: "Indica el teu pseudònim al concepte:",
  mailAfterPay: (rules) => `Tan bon punt validem el pagament t'enviarem els teus números per a la rifa (${rules}).`,
  mailPendingHelp: "Si ja l'has abonat o al final no hi pots participar, respon a aquest correu i ho arreglem.",
  mailPendingSubject: (t) => `Recordatori: la teva aportació a ${t}`,
  mailReceivedSubject: (t) => `La teva aportació a ${t}`,
  mailPendingPreview: (a) => `Aportació de ${a} pendent d'abonament`,
  mailTicketsTitle: "Ja tens els teus números!",
  mailNoTicketsTitle: "Aportació rebuda",
  mailValidated: (t, a) => `Hem validat la teva aportació a <strong>${t}</strong>. Portes aportats <strong>${a}</strong>. Moltes gràcies!`,
  mailTopUp: (n, list) => `Has sumat <strong>${n}</strong> ${n === 1 ? "número nou" : "números nous"}: ${list}.`,
  mailYourNumbers: "Els teus números per a la rifa",
  mailCount: (n) => `${n} ${nums(n, "ca")}`,
  mailNotEnough: (rules) => `Amb aquest import encara no arribes a un número per a la rifa (${rules}). Si fas una altra aportació amb aquest mateix correu, se sumarà a l'anterior.`,
  mailKeep: "Desa aquest correu: si et toca algun premi t'avisarem aquí.",
  mailTicketsSubject: (n, t) => `Els teus ${n} ${nums(n, "ca")} per a ${t}`,
  mailNoTicketsSubject: (t) => `Aportació rebuda · ${t}`,
  mailTicketsPreview: (list) => `Els teus números: ${list}`,
  mailWinTitle: (n) => `Enhorabona, ${n}!`,
  mailWinText: (t, n) => `A la rifa de <strong>${t}</strong> ${n === 1 ? "ha sortit un dels teus números" : `han sortit ${n} dels teus números`}:`,
  mailWinCollect: (n) => `Respon a aquest correu i t'expliquem com recollir ${n === 1 ? "el teu premi" : "els teus premis"}. Gràcies per la teva aportació!`,
  mailWinSubject: (t) => `T'ha tocat un premi a ${t}!`,
  mailWinPreview: "Un dels teus números ha estat premiat",
  lookupBadge: "Consulta privada",
  lookupTitle: "Els teus números i premis",
  lookupIntro: "Escriu el correu o el pseudònim amb què vas fer la teva aportació. Només veuràs els teus números.",
  lookupLabel: "Correu o pseudònim",
  lookupBtn: "Consultar",
  lookupBusy: "Consultant…",
  lookupNone: "No trobem cap aportació amb aquest correu o pseudònim. Revisa com l'has escrit o pregunta a la taula de l'organització.",
  lookupAmbiguous: "Hi ha més d'una persona amb aquest pseudònim. Escriu el teu correu per veure els teus números.",
  lookupError: "No s'ha pogut consultar. Torna-ho a provar.",
  lookupPending: "Tens una aportació pendent de validar. Passa per la taula de l'organització per rebre els teus números.",
  lookupNoNumbers: "Encara no tens números.",
  lookupOf: (n) => `Números de ${n}`,
  lookupSummary: (n, w) => `${n} ${nums(n, "ca")} · ${w} ${w === 1 ? "premiat" : "premiats"}`,
  lookupWon: "Premiat",
  lookupPrizeNo: (n) => `Premi núm. ${n}`,
  lookupNoPrize: "Sense premi de moment",
  lookupCollect: "Ensenya aquesta pantalla a la taula de l'organització per recollir el teu premi.",
  lookupAgain: "Fer una altra consulta",
  lookupMeta: (t) => `Consulta els teus números · ${t}`,
  boxLabel: (n) => `Caixa ${n}`,
  mailClosingSubject: (t) => `Gràcies per la teva aportació a ${t} ⭐`,
  mailClosingTitle: "Gràcies per la teva aportació!",
  mailClosingThanks: (t) => `Gràcies per la teva aportació a la rifa solidària <strong>${t}</strong>.`,
  mailClosingDefault: "Ens veiem molt aviat.",
  mailClosingReview: "Ens ajudaria moltíssim a mantenir les activitats de l'Associació Lúdica que ens valoressis amb <strong>5 ⭐ a Google</strong>. Només et portarà un minut.",
  mailClosingCta: "⭐ Deixar una ressenya a Google",
  mailClosingPreview: "Gràcies per participar. Ens deixes una ressenya a Google?",
};

const en: SolCopy = {
  badge: "Charity event",
  when: "When",
  where: "Where",
  atTime: (h: string) => `at ${h}`,
  metaSuffix: "KLEFF charity raffle",
  metaFallback: "Make your contribution and get numbers for the KLEFF charity raffle.",
  notFoundTitle: "This charity event doesn't exist",
  notFoundText: "The link may have changed or it may not be published yet.",
  pageNotFound: "This page doesn't exist",
  language: "Language",
  thanks: (n) => `Thank you, ${n}!`,
  thanksText: (amount) => [`We've noted your contribution of `, amount, `. Only the payment is left: once we confirm it, we'll email you your raffle numbers.`] as [string, string, string],
  mailed: "We've emailed you these same instructions.",
  seePrizes: "See the prizes",
  another: "Make another contribution",
  raffle: "Charity raffle",
  prizesBtn: (n, more = false) => (n > 1 ? `See the ${n} prizes` : n ? "See the prize" : "Prizes") + (more ? " (more on the way)" : ""),
  winningNumbers: "Winning numbers",
  closed: "Contributions for this event are closed.",
  closedThanks: "Thank you to everyone who took part!",
  formTitle: "Make your contribution",
  nickname: "Nickname",
  nicknamePh: "How you want to appear in the raffle",
  email: "Email",
  emailPh: "You'll receive your numbers here",
  amount: "Amount (€)",
  willGet: (amount, n) => [`With ${amount} you'll get `, `${n} ${nums(n, "en")}`] as [string, string],
  plusPrevious: " (plus whatever it adds up to with your previous contributions)",
  repeat: "I've already made a contribution to this event",
  repeatHint: "Use the same email as last time and your new numbers will be added to the ones you already have.",
  howToPay: "How to pay",
  payFallback: "By Bizum or bank transfer.",
  payConcept: "Put your nickname in the payment reference, exactly as in the form",
  method: "How will you pay?",
  methods: { transfer: "Bank transfer", bizum: "Bizum", cash: "Cash", paypal: "PayPal", other: "Other" },
  payCash: "Hand the amount in cash to the organisers on the day of the event and tell them your nickname",
  errMethod: "Choose how you will pay.",
  mailMethod: "Chosen payment method:",
  legal: "Legal information",
  consent: "I have read and accept the legal information.",
  sending: "Sending…",
  submit: "Send my contribution",
  errAmount: "Enter an amount in euros.",
  errNickname: "Enter a nickname.",
  errEmail: "Check the email address.",
  errConsent: "You must accept the legal information.",
  errData: "Check your details.",
  errClosed: "Contributions for this event are closed.",
  errTooMany: "You already have several unpaid contributions with this email. Write to hola@kleff.es if you need help.",
  prizesBadge: "Raffle prizes",
  prizesMeta: (t) => `Prizes for ${t} · KLEFF`,
  prizesMetaFallback: (t) => `Games and gifts donated for the ${t} charity raffle.`,
  join: "I want to take part",
  donatedBy: "Donated by",
  prizesSoon: "We'll publish the prizes here very soon.",
  units: (n) => `${n} units`,
  moreTitle: "And many more to come!",
  moreText: "We're still receiving games and gifts. Check back soon to see what's new.",
  sponsors: "Organisations that have donated",
  sponsorsThanks: "Thank you to everyone making this raffle possible.",
  mailFooter: "Questions? Reply to this email and we'll get back to you.",
  mailHello: (n) => `Hi <strong>${n}</strong>,`,
  mailPendingTitle: "Your contribution is still pending",
  mailReceivedTitle: "Thank you for joining in!",
  mailPendingText: (t, a) => `You signed up for <strong>${t}</strong> with a contribution of <strong>${a}</strong>, but we haven't received the payment yet.`,
  mailReceivedText: (t, a) => `We've received your sign-up for <strong>${t}</strong> with a contribution of <strong>${a}</strong>.`,
  mailConcept: "Put your nickname in the payment reference:",
  mailAfterPay: (rules) => `As soon as we confirm the payment we'll send you your raffle numbers (${rules}).`,
  mailPendingHelp: "If you've already paid or can't take part after all, reply to this email and we'll sort it out.",
  mailPendingSubject: (t) => `Reminder: your contribution to ${t}`,
  mailReceivedSubject: (t) => `Your contribution to ${t}`,
  mailPendingPreview: (a) => `Contribution of ${a} awaiting payment`,
  mailTicketsTitle: "You've got your numbers!",
  mailNoTicketsTitle: "Contribution received",
  mailValidated: (t, a) => `We've confirmed your contribution to <strong>${t}</strong>. You've contributed <strong>${a}</strong> so far. Thank you so much!`,
  mailTopUp: (n, list) => `You've added <strong>${n}</strong> new ${nums(n, "en")}: ${list}.`,
  mailYourNumbers: "Your raffle numbers",
  mailCount: (n) => `${n} ${nums(n, "en")}`,
  mailNotEnough: (rules) => `This amount isn't enough for a raffle number yet (${rules}). If you make another contribution with this same email, it will be added to this one.`,
  mailKeep: "Keep this email: if you win a prize we'll let you know here.",
  mailTicketsSubject: (n, t) => `Your ${n} ${nums(n, "en")} for ${t}`,
  mailNoTicketsSubject: (t) => `Contribution received · ${t}`,
  mailTicketsPreview: (list) => `Your numbers: ${list}`,
  mailWinTitle: (n) => `Congratulations, ${n}!`,
  mailWinText: (t, n) => `In the <strong>${t}</strong> raffle, ${n === 1 ? "one of your numbers has come up" : `${n} of your numbers have come up`}:`,
  mailWinCollect: (n) => `Reply to this email and we'll tell you how to collect your ${n === 1 ? "prize" : "prizes"}. Thank you for your contribution!`,
  mailWinSubject: (t) => `You've won a prize at ${t}!`,
  mailWinPreview: "One of your numbers has won a prize",
  lookupBadge: "Private check",
  lookupTitle: "Your numbers and prizes",
  lookupIntro: "Enter the email or nickname you used for your contribution. You will only see your own numbers.",
  lookupLabel: "Email or nickname",
  lookupBtn: "Check",
  lookupBusy: "Checking…",
  lookupNone: "We couldn't find a contribution with that email or nickname. Check the spelling or ask at the organisers' table.",
  lookupAmbiguous: "More than one person uses that nickname. Enter your email to see your numbers.",
  lookupError: "The check failed. Please try again.",
  lookupPending: "You have a contribution waiting to be validated. Go to the organisers' table to get your numbers.",
  lookupNoNumbers: "You don't have any numbers yet.",
  lookupOf: (n) => `${n}'s numbers`,
  lookupSummary: (n, w) => `${n} ${nums(n, "en")} · ${w} ${w === 1 ? "winner" : "winners"}`,
  lookupWon: "Winner",
  lookupPrizeNo: (n) => `Prize no. ${n}`,
  lookupNoPrize: "No prize so far",
  lookupCollect: "Show this screen at the organisers' table to collect your prize.",
  lookupAgain: "Check again",
  lookupMeta: (t) => `Check your numbers · ${t}`,
  boxLabel: (n) => `Box ${n}`,
  mailClosingSubject: (t) => `Thank you for your contribution to ${t} ⭐`,
  mailClosingTitle: "Thank you for your contribution!",
  mailClosingThanks: (t) => `Thank you for your contribution to the <strong>${t}</strong> charity raffle.`,
  mailClosingDefault: "See you very soon.",
  mailClosingReview: "It would help us a lot to keep the Associació Lúdica's activities going if you rated us <strong>5 ⭐ on Google</strong>. It only takes a minute.",
  mailClosingCta: "⭐ Leave a Google review",
  mailClosingPreview: "Thank you for taking part. Would you leave us a Google review?",
};

export const solCopy: Record<SolLang, SolCopy> = { es, ca, en };

/** Textos de pago y legal con los que nace una edición nueva, en los tres idiomas. */
export const DEFAULT_EVENT_TEXTS = {
  es: {
    payment_info: "Puedes hacer tu aportación por Bizum o por transferencia. Indica tu pseudónimo en el concepto.",
    legal_info: "Responsable: KLEFF. Finalidad: gestionar tu aportación y la rifa solidaria. Solo usaremos tu correo para enviarte tus números y avisarte si resultas premiado. Puedes pedir la eliminación de tus datos escribiendo a hola@kleff.es.",
  },
  ca: {
    payment_info: "Pots fer la teva aportació per Bizum o per transferència. Indica el teu pseudònim al concepte.",
    legal_info: "Responsable: KLEFF. Finalitat: gestionar la teva aportació i la rifa solidària. Només farem servir el teu correu per enviar-te els teus números i avisar-te si resultes premiat. Pots demanar l'eliminació de les teves dades escrivint a hola@kleff.es.",
  },
  en: {
    payment_info: "You can make your contribution by Bizum or bank transfer. Put your nickname in the payment reference.",
    legal_info: "Data controller: KLEFF. Purpose: to manage your contribution and the charity raffle. We will only use your email to send you your numbers and let you know if you win. You can ask us to delete your data by writing to hola@kleff.es.",
  },
};
