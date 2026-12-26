// Correos de Solidario (solo servidor). Reutilizan la plantilla de marca de KLEFF.
import { escape, layout } from "@/lib/email/templates.server";
import { sendEmailSafe } from "@/lib/email/send.server";
import { euros, formatTickets, ticketLabel, type PaymentMethod, type TicketRules } from "@/lib/solidario";
import { richHtml } from "@/lib/solidario-rich";
import { GOOGLE_REVIEW_URL } from "@/lib/registrations-thanks";
import { describeRulesIn, solCopy, solLookupPath, solPath, type SolLang } from "@/lib/solidario-i18n";
import { pickupDeadlineText } from "@/lib/solidario-pickup";

const SITE = "https://kleff.es";
const box = (html: string) => `<div style="background:#ffffff;border:1px solid #e5e0d5;border-radius:12px;padding:14px 16px;margin:16px 0;">${html}</div>`;

type Ev = { title: string; slug: string; payment_info: string } & TicketRules;
// La plantilla de marca lleva el pie en castellano: se cambia por el del idioma de la persona.
const wrap = (lang: SolLang, o: Parameters<typeof layout>[0]) =>
  layout(o).replace('<html lang="es">', `<html lang="${lang}">`).replace(solCopy.es.mailFooter, solCopy[lang].mailFooter);
const send = (to: string, subject: string, html: string, type: string) =>
  sendEmailSafe({ to, subject, html, tags: [{ name: "type", value: type }] }).then(Boolean);
const prizesCta = (ev: Ev, lang: SolLang) => ({ ctaLabel: solCopy[lang].seePrizes, ctaUrl: `${SITE}${solPath(lang, ev.slug, true)}` });

/** Al rellenar el formulario, y también como recordatorio de abono pendiente. `ev` llega ya en el idioma de la persona. */
export function sendPaymentEmail(ev: Ev, d: { nickname: string; email: string; amount: number; lang: SolLang; method?: PaymentMethod | null }, reminder: boolean) {
  const t = solCopy[d.lang];
  const title = escape(ev.title), amount = euros(d.amount);
  const body = `
    <h1 style="font-size:22px;margin:0 0 12px;">${reminder ? t.mailPendingTitle : t.mailReceivedTitle}</h1>
    <p>${t.mailHello(escape(d.nickname))}</p>
    <p>${reminder ? t.mailPendingText(title, amount) : t.mailReceivedText(title, amount)}</p>
    ${box(`<strong>${t.howToPay}</strong><br>${d.method ? `${t.mailMethod} <strong>${t.methods[d.method]}</strong><br>` : ""}<br>${richHtml(ev.payment_info || t.payFallback)}<br>${d.method === "cash" ? `${t.payCash}:` : t.mailConcept} <strong>${escape(d.nickname)}</strong>`)}
    <p>${t.mailAfterPay(escape(describeRulesIn(ev, d.lang)))}</p>
    ${reminder ? `<p style="font-size:13px;color:#6b6b6b;">${t.mailPendingHelp}</p>` : ""}`;
  return send(d.email, reminder ? t.mailPendingSubject(ev.title) : t.mailReceivedSubject(ev.title),
    wrap(d.lang, { title: ev.title, preview: t.mailPendingPreview(amount), bodyHtml: body, ...prizesCta(ev, d.lang) }),
    reminder ? "solidario_reminder" : "solidario_received");
}

/** Al validar el pago (y al reenviar): total de números y su numeración. */
export function sendTicketsEmail(ev: Ev, p: { nickname: string; email: string; total: number; numbers: number[]; added: number[]; lang: SolLang }) {
  const t = solCopy[p.lang];
  const n = p.numbers.length;
  const isTopUp = p.added.length > 0 && p.added.length < n;
  const rules = escape(describeRulesIn(ev, p.lang));
  const body = `
    <h1 style="font-size:22px;margin:0 0 12px;">${n ? t.mailTicketsTitle : t.mailNoTicketsTitle}</h1>
    <p>${t.mailHello(escape(p.nickname))}</p>
    <p>${t.mailValidated(escape(ev.title), euros(p.total))}</p>
    ${isTopUp ? `<p>${t.mailTopUp(p.added.length, escape(formatTickets(p.added)))}</p>` : ""}
    ${n
      ? box(`<div style="font-size:13px;color:#6b6b6b;">${t.mailYourNumbers}</div><div style="font-size:30px;font-weight:700;">${t.mailCount(n)}</div><div style="font-size:17px;font-weight:600;margin-top:6px;">${escape(formatTickets(p.numbers))}</div>`)
      : `<p>${t.mailNotEnough(rules)}</p>`}
    <p style="font-size:13px;color:#6b6b6b;">${t.mailKeep}</p>`;
  return send(p.email, n ? t.mailTicketsSubject(n, ev.title) : t.mailNoTicketsSubject(ev.title),
    wrap(p.lang, { title: ev.title, preview: n ? t.mailTicketsPreview(formatTickets(p.numbers)) : t.mailNoTicketsTitle, bodyHtml: body, ...prizesCta(ev, p.lang) }),
    "solidario_tickets");
}

/** A cada persona premiada: sus números ganadores y el premio de cada uno. */
export function sendWinnerEmail(ev: Ev, p: { nickname: string; email: string; lang: SolLang; wins: { number: number; prize: string; donor: string; box?: number | null }[] }) {
  const t = solCopy[p.lang];
  const rows = p.wins.map((w) => `<div style="padding:8px 0;border-top:1px solid #e5e0d5;"><strong>${ticketLabel(w.number)}</strong> · ${escape(w.prize)}${w.box != null ? ` · <strong>${t.boxLabel(w.box)}</strong>` : ""}${w.donor ? `<br><span style="font-size:13px;color:#6b6b6b;">${t.donatedBy} ${escape(w.donor)}</span>` : ""}</div>`).join("");
  const body = `
    <h1 style="font-size:22px;margin:0 0 12px;">${t.mailWinTitle(escape(p.nickname))}</h1>
    <p>${t.mailWinText(escape(ev.title), p.wins.length)}</p>
    ${box(rows)}
    <p>${t.mailWinCollect(p.wins.length)}</p>`;
  return send(p.email, t.mailWinSubject(ev.title), wrap(p.lang, { title: ev.title, preview: t.mailWinPreview, bodyHtml: body }), "solidario_winner");
}

/** Correo de cierre: gracias, el saludo de la edición y la petición de reseña en Google. `ev` llega ya en el idioma de la persona. */
export function closingEmail(ev: { title: string; closing_message: string }, p: { nickname: string; lang: SolLang }) {
  const t = solCopy[p.lang];
  const body = `
    <h1 style="font-size:22px;margin:0 0 12px;">${t.mailClosingTitle}</h1>
    <p>${t.mailHello(escape(p.nickname))}</p>
    <p>${t.mailClosingThanks(escape(ev.title))}</p>
    <div style="margin:0 0 16px;">${ev.closing_message.trim() ? richHtml(ev.closing_message) : t.mailClosingDefault}</div>
    <p>${t.mailClosingReview}</p>`;
  return {
    subject: t.mailClosingSubject(ev.title),
    html: wrap(p.lang, { title: ev.title, preview: t.mailClosingPreview, bodyHtml: body, ctaLabel: t.mailClosingCta, ctaUrl: GOOGLE_REVIEW_URL }),
  };
}
export function sendClosingEmail(ev: { title: string; closing_message: string }, p: { nickname: string; email: string; lang: SolLang }) {
  const m = closingEmail(ev, p);
  return send(p.email, m.subject, m.html, "solidario_closing");
}

/** Recordatorio de recogida: solo los premios que la persona aún no ha retirado, el plazo y cómo recogerlos. */
export type PickupMailWin = { number: number; prize: string; box: number | null };
export function pickupEmail(ev: { title: string; slug: string }, p: { nickname: string; lang: SolLang; wins: PickupMailWin[] }, deadline: string | null) {
  const t = solCopy[p.lang];
  const n = p.wins.length;
  const date = pickupDeadlineText(deadline, p.lang);
  const rows = p.wins.map((w, i) => `<div style="padding:8px 0;${i ? "border-top:1px solid #e5e0d5;" : ""}"><strong>${ticketLabel(w.number)}</strong> · ${escape(w.prize)}${w.box != null ? ` · <strong>${t.boxLabel(w.box)}</strong>` : ""}</div>`).join("");
  const body = `
    <h1 style="font-size:22px;margin:0 0 12px;">${t.mailPickupTitle(n)}</h1>
    <p>${t.mailHello(escape(p.nickname))}</p>
    <p>${t.mailPickupText(escape(ev.title), n)}</p>
    ${box(rows)}
    ${date ? `<p>${t.mailPickupDeadline(date)}</p>` : ""}
    <p>${t.mailPickupHow(n)}</p>
    <p>${t.mailPickupOther}</p>
    <p><a href="${SITE}/actividades" style="color:#1a1a1a;font-weight:600;">${t.mailPickupCalendar}</a></p>
    <p>${t.mailPickupThanks}</p>`;
  return {
    subject: t.mailPickupSubject(n, ev.title),
    html: wrap(p.lang, { title: ev.title, preview: t.mailPickupPreview(date), bodyHtml: body, ctaLabel: t.mailPickupCta(n), ctaUrl: `${SITE}${solLookupPath(p.lang, ev.slug)}` }),
  };
}
export function sendPickupEmail(ev: { title: string; slug: string }, p: { nickname: string; email: string; lang: SolLang; wins: PickupMailWin[] }, deadline: string | null) {
  const m = pickupEmail(ev, p, deadline);
  return send(p.email, m.subject, m.html, "solidario_pickup");
}
