// Correos del alta de socios y del alquiler. El socio los recibe en su idioma
// (es/ca/en); los avisos al equipo salen siempre en castellano.
import { escape, layout } from "@/lib/email/templates.server";
import { memberNumberLabel, type MemberLocale } from "@/lib/member-area";
import type { duesPayment } from "@/lib/member-payment.server";
import { withSoon } from "@/i18n/rentals-soon";

const DATE_TAG: Record<MemberLocale, string> = { es: "es-ES", ca: "ca-ES", en: "en-GB" };
const H1 = 'style="font-family:Georgia,serif;font-size:26px;margin:0 0 12px;"';
const P = 'style="margin:0 0 12px;"';

function longDate(iso: string, locale: MemberLocale): string {
  return new Date(iso).toLocaleDateString(DATE_TAG[locale], {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Madrid",
  });
}

// ---------- Invitación / solicitud aceptada (al socio) ----------

const INVITE = {
  es: {
    subject: "Tu invitación a KLEFF",
    subjectApproved: "Tu solicitud ha sido aceptada · KLEFF",
    title: "Te invitamos a KLEFF",
    preview: "Tu invitación al club KLEFF está lista.",
    previewApproved: "Hemos aceptado tu solicitud para ser kleffer.",
    heading: "¡Te damos la bienvenida a KLEFF! 🎲",
    headingApproved: "¡Tu solicitud ha sido aceptada! 🎲",
    body: "Te hemos invitado a formar parte del club. Pulsa el botón para crear tu cuenta y acceder a tu carnet de socio/a.",
    bodyApproved:
      "Hemos revisado tu solicitud para ser kleffer y está aceptada. Solo falta un paso: pulsa el botón para crear tu cuenta y acceder a tu carnet de socio/a.",
    expires: (d: string) => `La invitación caduca el <strong>${d}</strong>.`,
    cta: "Crear mi cuenta",
  },
  ca: {
    subject: "La teva invitació a KLEFF",
    subjectApproved: "La teva sol·licitud ha estat acceptada · KLEFF",
    title: "Et convidem a KLEFF",
    preview: "La teva invitació al club KLEFF ja és a punt.",
    previewApproved: "Hem acceptat la teva sol·licitud per ser kleffer.",
    heading: "Et donem la benvinguda a KLEFF! 🎲",
    headingApproved: "La teva sol·licitud ha estat acceptada! 🎲",
    body: "T'hem convidat a formar part del club. Prem el botó per crear el teu compte i accedir al teu carnet de soci/a.",
    bodyApproved:
      "Hem revisat la teva sol·licitud per ser kleffer i està acceptada. Només falta un pas: prem el botó per crear el teu compte i accedir al teu carnet de soci/a.",
    expires: (d: string) => `La invitació caduca el <strong>${d}</strong>.`,
    cta: "Crear el meu compte",
  },
  en: {
    subject: "Your invitation to KLEFF",
    subjectApproved: "Your application has been accepted · KLEFF",
    title: "You're invited to KLEFF",
    preview: "Your invitation to the KLEFF club is ready.",
    previewApproved: "We've accepted your application to become a kleffer.",
    heading: "Welcome to KLEFF! 🎲",
    headingApproved: "Your application has been accepted! 🎲",
    body: "You've been invited to join the club. Use the button to create your account and get your membership card.",
    bodyApproved:
      "We've reviewed your application to become a kleffer and it's accepted. One step left: use the button to create your account and get your membership card.",
    expires: (d: string) => `The invitation expires on <strong>${d}</strong>.`,
    cta: "Create my account",
  },
} as const;

export function memberInvitationEmail(opts: {
  inviteUrl: string;
  expiresAt: string;
  locale: MemberLocale;
  /** true cuando la invitación nace de una solicitud de «Hazte socio» aprobada. */
  approved?: boolean;
}): { subject: string; html: string } {
  const t = INVITE[opts.locale];
  const approved = opts.approved === true;
  const html = layout({
    locale: opts.locale,
    title: t.title,
    preview: approved ? t.previewApproved : t.preview,
    bodyHtml: `
      <h1 ${H1}>${approved ? t.headingApproved : t.heading}</h1>
      <p ${P}>${approved ? t.bodyApproved : t.body}</p>
      <p style="margin:12px 0;font-size:13px;color:#666;">${t.expires(escape(longDate(opts.expiresAt, opts.locale)))}</p>
    `,
    ctaLabel: t.cta,
    ctaUrl: opts.inviteUrl,
  });
  return { subject: approved ? t.subjectApproved : t.subject, html };
}

// ---------- Bienvenida al terminar el alta (al socio) ----------

const WELCOME = {
  es: {
    subject: (n: string) => `¡Ya eres kleffer! Tu número de socio es ${n}`,
    preview: "Tu alta en KLEFF está activa. Estos son tus primeros pasos.",
    heading: (name: string) => `¡Hola, ${name}! Ya eres kleffer 🎲`,
    active: "Tu alta en KLEFF ya está activa.",
    number: "Tu número de socio",
    payTitle: "Completa tu alta: paga la cuota",
    payBody: (n: number) => `Haz una transferencia de ${n} € con estos datos.`,
    payHolder: "Titular",
    payConcept: "Concepto",
    stepsTitle: "Tus primeros pasos",
    steps: [
      ["Tu carnet digital", "Lo tienes en la zona de socios para enseñarlo en las noches de juegos y eventos."],
      ["Alquiler y ludoteca", "Consulta el catálogo y pide el juego que quieras llevarte a casa."],
      ["Eventos, votaciones e insignias", "Apúntate a las actividades, vota y ve desbloqueando insignias."],
      ["Tu perfil de kleffer", "Complétalo para que otros socios te conozcan y elige tu idioma."],
    ],
    whatsappTitle: "Grupo de WhatsApp de socios",
    whatsappBody: "Únete al chat privado para conectar con otros y otras kleffers.",
    whatsappCta: "Entrar en el grupo",
    cta: "Ir a mi zona de socios",
    contact: "Si tienes cualquier duda, responde a este correo o escríbenos a",
  },
  ca: {
    subject: (n: string) => `Ja ets kleffer! El teu número de soci és ${n}`,
    preview: "La teva alta a KLEFF està activa. Aquests són els teus primers passos.",
    heading: (name: string) => `Hola, ${name}! Ja ets kleffer 🎲`,
    active: "La teva alta a KLEFF ja està activa.",
    number: "El teu número de soci",
    payTitle: "Completa l'alta: paga la quota",
    payBody: (n: number) => `Fes una transferència de ${n} € amb aquestes dades.`,
    payHolder: "Titular",
    payConcept: "Concepte",
    stepsTitle: "Els teus primers passos",
    steps: [
      ["El teu carnet digital", "El tens a la zona de socis per ensenyar-lo a les nits de jocs i als esdeveniments."],
      ["Lloguer i ludoteca", "Consulta el catàleg i demana el joc que vulguis emportar-te a casa."],
      ["Esdeveniments, votacions i insígnies", "Apunta't a les activitats, vota i ves desbloquejant insígnies."],
      ["El teu perfil de kleffer", "Completa'l perquè altres socis et coneguin i tria el teu idioma."],
    ],
    whatsappTitle: "Grup de WhatsApp de socis",
    whatsappBody: "Uneix-te al xat privat per connectar amb altres kleffers.",
    whatsappCta: "Entrar al grup",
    cta: "Anar a la meva zona de socis",
    contact: "Si tens qualsevol dubte, respon aquest correu o escriu-nos a",
  },
  en: {
    subject: (n: string) => `You're a kleffer! Your member number is ${n}`,
    preview: "Your KLEFF membership is active. Here are your first steps.",
    heading: (name: string) => `Hi ${name}! You're a kleffer now 🎲`,
    active: "Your KLEFF membership is now active.",
    number: "Your member number",
    payTitle: "Complete your membership: pay the fee",
    payBody: (n: number) => `Please make a bank transfer of €${n} with these details.`,
    payHolder: "Account holder",
    payConcept: "Payment reference",
    stepsTitle: "Your first steps",
    steps: [
      ["Your digital card", "It's in the members' area, ready to show at game nights and events."],
      ["Rentals and game library", "Browse the catalogue and request the game you'd like to take home."],
      ["Events, polls and badges", "Join activities, vote and unlock badges along the way."],
      ["Your kleffer profile", "Fill it in so other members get to know you, and pick your language."],
    ],
    whatsappTitle: "Members' WhatsApp group",
    whatsappBody: "Join the private chat to connect with other kleffers.",
    whatsappCta: "Join the group",
    cta: "Go to my members' area",
    contact: "If you have any questions, reply to this email or write to",
  },
} as const;

export function memberWelcomeEmail(opts: {
  fullName: string;
  memberNumber: number;
  locale: MemberLocale;
  appUrl: string;
  whatsappUrl: string;
  /** El alquiler está en standby: su paso se anuncia como próximo. */
  rentalsSoon?: boolean;
  /** Datos para pagar la cuota por transferencia. */
  payment: ReturnType<typeof duesPayment>;
}): { subject: string; html: string } {
  const t = WELCOME[opts.locale];
  const number = memberNumberLabel(opts.memberNumber);
  const firstName = opts.fullName.trim().split(/\s+/)[0] ?? "";
  const steps = t.steps
    .map(([title, text]): [string, string] => [
      withSoon(title, opts.locale, !!opts.rentalsSoon && /alquil|lloguer|rental/i.test(title)),
      text,
    ])
    .map(
      ([title, text]) =>
        `<li style="margin:0 0 8px;"><strong>${escape(title)}.</strong> ${escape(text)}</li>`,
    )
    .join("");
  const html = layout({
    locale: opts.locale,
    title: t.subject(number),
    preview: t.preview,
    bodyHtml: `
      <h1 ${H1}>${escape(t.heading(firstName))}</h1>
      <p ${P}>${escape(t.active)}</p>
      <div style="margin:16px 0;padding:14px 16px;background:#ffffff;border:2px solid #1a1a1a;border-radius:12px;">
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:1px;color:#6b6b6b;">${escape(t.number)}</div>
        <div style="font-family:Georgia,serif;font-size:28px;font-weight:700;">${escape(number)}</div>
      </div>
      <div style="margin:16px 0;padding:14px 16px;background:#ffffff;border:2px solid #F37961;border-radius:12px;">
        <strong>${escape(t.payTitle)}</strong><br>
        ${escape(t.payBody(opts.payment.amount))}<br><br>
        IBAN: <strong>${escape(opts.payment.iban)}</strong><br>
        ${escape(t.payHolder)}: ${escape(opts.payment.holder)} (${escape(opts.payment.bank)})<br>
        ${escape(t.payConcept)}: <strong>${escape(opts.payment.concept)}</strong>
      </div>
      <h2 style="font-family:Georgia,serif;font-size:19px;margin:20px 0 8px;">${escape(t.stepsTitle)}</h2>
      <ol style="margin:0 0 12px;padding-left:20px;">${steps}</ol>
      <div style="margin:20px 0 0;padding:14px 16px;background:#ffffff;border:1px solid #e5e0d5;border-radius:12px;">
        <strong>${escape(t.whatsappTitle)}</strong><br>
        ${escape(t.whatsappBody)}
        <a href="${escape(opts.whatsappUrl)}" style="color:#1a7f4b;font-weight:700;">${escape(t.whatsappCta)}</a>
      </div>
      <p style="margin:16px 0 0;font-size:14px;color:#444;">${escape(t.contact)} <a href="mailto:hola@kleff.es" style="color:#E5563D;">hola@kleff.es</a>.</p>
    `,
    ctaLabel: t.cta,
    ctaUrl: opts.appUrl,
  });
  return { subject: t.subject(number), html };
}

// ---------- Recordatorio de cuota pendiente ----------

const DUES = {
  es: {
    subject: "Tu cuota de socio de KLEFF está pendiente",
    heading: (name: string) => `¡Hola, ${name}!`,
    body: "Tu alta como socio o socia está activa, pero todavía no tenemos registrado el pago de tu cuota.",
    pay: (n: number) => `Haz una transferencia de ${n} € con estos datos:`,
    holder: "Titular",
    concept: "Concepto",
    note: "Si ya has pagado, responde a este correo y lo comprobamos. ¡Gracias por formar parte de KLEFF!",
    cta: "Ir a mi zona de socios",
  },
  ca: {
    subject: "Tens la quota de soci de KLEFF pendent",
    heading: (name: string) => `Hola, ${name}!`,
    body: "La teva alta com a soci o sòcia està activa, però encara no tenim registrat el pagament de la teva quota.",
    pay: (n: number) => `Fes una transferència de ${n} € amb aquestes dades:`,
    holder: "Titular",
    concept: "Concepte",
    note: "Si ja l'has pagada, respon aquest correu i ho comprovem. Gràcies per formar part de KLEFF!",
    cta: "Anar a la meva zona de socis",
  },
  en: {
    subject: "Your KLEFF membership fee is pending",
    heading: (name: string) => `Hi ${name}!`,
    body: "Your membership is active, but we haven't recorded your fee payment yet.",
    pay: (n: number) => `Please make a bank transfer of €${n} with these details:`,
    holder: "Account holder",
    concept: "Payment reference",
    note: "If you've already paid, reply to this email and we'll check. Thanks for being part of KLEFF!",
    cta: "Go to my members' area",
  },
} as const;

export function duesReminderEmail(opts: {
  fullName: string;
  locale: MemberLocale;
  appUrl: string;
  payment: ReturnType<typeof duesPayment>;
}): { subject: string; html: string } {
  const t = DUES[opts.locale];
  const p = opts.payment;
  const firstName = opts.fullName.trim().split(/\s+/)[0] ?? "";
  const html = layout({
    locale: opts.locale,
    title: t.subject,
    preview: t.body,
    bodyHtml: `
      <h1 ${H1}>${escape(t.heading(firstName))}</h1>
      <p ${P}>${escape(t.body)}</p>
      <p ${P}>${escape(t.pay(p.amount))}</p>
      <div style="margin:16px 0;padding:14px 16px;background:#ffffff;border:2px solid #F37961;border-radius:12px;">
        IBAN: <strong>${escape(p.iban)}</strong><br>
        ${escape(t.holder)}: ${escape(p.holder)} (${escape(p.bank)})<br>
        ${escape(t.concept)}: <strong>${escape(p.concept)}</strong>
      </div>
      <p ${P}>${escape(t.note)}</p>
    `,
    ctaLabel: t.cta,
    ctaUrl: opts.appUrl,
  });
  return { subject: t.subject, html };
}

// ---------- Cambio de contraseña ----------

const RESET = {
  es: {
    subject: "Cambia tu contraseña · KLEFF",
    title: "Cambia tu contraseña",
    preview: "Enlace para crear una contraseña nueva en KLEFF.",
    body: "Hemos recibido una petición para cambiar la contraseña de tu cuenta de KLEFF. Pulsa el botón para crear una nueva.",
    note: "El enlace caduca al poco tiempo y solo sirve una vez. Si no lo has pedido tú, ignora este correo: tu contraseña sigue igual.",
    cta: "Crear contraseña nueva",
  },
  ca: {
    subject: "Canvia la contrasenya · KLEFF",
    title: "Canvia la contrasenya",
    preview: "Enllaç per crear una contrasenya nova a KLEFF.",
    body: "Hem rebut una petició per canviar la contrasenya del teu compte de KLEFF. Prem el botó per crear-ne una de nova.",
    note: "L'enllaç caduca al cap de poc i només serveix una vegada. Si no l'has demanat tu, ignora aquest correu: la contrasenya no canvia.",
    cta: "Crear una contrasenya nova",
  },
  en: {
    subject: "Reset your password · KLEFF",
    title: "Reset your password",
    preview: "Link to create a new KLEFF password.",
    body: "We received a request to change the password of your KLEFF account. Use the button to create a new one.",
    note: "The link expires shortly and works only once. If you didn't ask for it, ignore this email: your password stays the same.",
    cta: "Create a new password",
  },
} as const;

export function passwordResetEmail(opts: { resetUrl: string; locale: MemberLocale }): { subject: string; html: string } {
  const t = RESET[opts.locale];
  const html = layout({
    locale: opts.locale,
    title: t.title,
    preview: t.preview,
    bodyHtml: `
      <h1 ${H1}>${escape(t.title)}</h1>
      <p ${P}>${escape(t.body)}</p>
      <p ${P}>${escape(t.note)}</p>
    `,
    ctaLabel: t.cta,
    ctaUrl: opts.resetUrl,
  });
  return { subject: t.subject, html };
}

// ---------- Avisos al equipo (siempre en castellano) ----------

const LOCALE_NAME: Record<MemberLocale, string> = { es: "Castellano", ca: "Catalán", en: "Inglés" };

function detailRow(label: string, value: string): string {
  return `<p style="margin:0 0 6px;"><strong>${escape(label)}:</strong> ${escape(value)}</p>`;
}

export function membershipApplicationAlertEmail(opts: {
  email: string;
  locale: MemberLocale;
  adminUrl: string;
}): { subject: string; html: string } {
  const html = layout({
    title: "Nueva solicitud de socio",
    preview: `${opts.email} quiere ser socio de KLEFF.`,
    bodyHtml: `
      <h1 ${H1}>Nueva solicitud de «Hazte socio»</h1>
      <p ${P}>Alguien quiere ser kleffer. Revisa la solicitud para aprobarla y enviarle la invitación.</p>
      ${detailRow("Correo", opts.email)}
      ${detailRow("Idioma", LOCALE_NAME[opts.locale])}
    `,
    ctaLabel: "Revisar solicitud",
    ctaUrl: opts.adminUrl,
  });
  return { subject: `Nueva solicitud de socio · ${opts.email}`, html };
}

export function rentalRequestAlertEmail(opts: {
  memberName: string;
  memberNumber: number | null;
  memberEmail: string | null;
  gameTitle: string;
  pickupDate: string;
  returnDate: string;
  waitlistPosition: number | null;
  message: string | null;
  adminUrl: string;
}): { subject: string; html: string } {
  const who = opts.memberNumber
    ? `${opts.memberName} (${memberNumberLabel(opts.memberNumber)})`
    : opts.memberName;
  const waitlisted = opts.waitlistPosition !== null;
  const html = layout({
    title: "Nueva solicitud de alquiler",
    preview: `${opts.memberName} ha pedido ${opts.gameTitle}.`,
    bodyHtml: `
      <h1 ${H1}>Nueva solicitud de alquiler</h1>
      <p ${P}>${
        waitlisted
          ? "No quedan copias libres para esa fecha: la solicitud ha entrado en lista de espera."
          : "Hay una solicitud pendiente de tu aprobación."
      }</p>
      ${detailRow("Juego", opts.gameTitle)}
      ${detailRow("Socio", who)}
      ${opts.memberEmail ? detailRow("Correo", opts.memberEmail) : ""}
      ${detailRow("Recogida", longDate(`${opts.pickupDate}T12:00:00Z`, "es"))}
      ${detailRow("Devolución", longDate(`${opts.returnDate}T12:00:00Z`, "es"))}
      ${waitlisted ? detailRow("Lista de espera", `posición ${opts.waitlistPosition}`) : ""}
      ${
        opts.message
          ? `<div style="margin:12px 0 0;padding:12px 14px;background:#ffffff;border:1px solid #e5e0d5;border-radius:8px;white-space:pre-wrap;font-size:14px;color:#444;">${escape(opts.message)}</div>`
          : ""
      }
    `,
    ctaLabel: "Ver solicitudes de alquiler",
    ctaUrl: opts.adminUrl,
  });
  return {
    subject: `${waitlisted ? "Lista de espera" : "Nueva solicitud de alquiler"} · ${opts.gameTitle} · ${opts.memberName}`,
    html,
  };
}
