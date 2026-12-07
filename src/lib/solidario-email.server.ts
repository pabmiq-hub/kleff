// Correos de Solidario (solo servidor). Reutilizan la plantilla de marca de KLEFF.
import { escape, layout } from "@/lib/email/templates.server";
import { sendEmailSafe } from "@/lib/email/send.server";
import { describeRules, euros, formatTickets, ticketLabel, type TicketRules } from "@/lib/solidario";

const SITE = "https://kleff.es";
const nl2br = (s: string) => escape(s).replace(/\n/g, "<br>");
const box = (html: string) => `<div style="background:#ffffff;border:1px solid #e5e0d5;border-radius:12px;padding:14px 16px;margin:16px 0;">${html}</div>`;

type Ev = { title: string; slug: string; payment_info: string } & TicketRules;
const send = (to: string, subject: string, html: string, type: string) =>
  sendEmailSafe({ to, subject, html, tags: [{ name: "type", value: type }] }).then(Boolean);

/** Al rellenar el formulario, y también como recordatorio de abono pendiente. */
export function sendPaymentEmail(ev: Ev, d: { nickname: string; email: string; amount: number }, reminder: boolean) {
  const body = `
    <h1 style="font-size:22px;margin:0 0 12px;">${reminder ? "Tu aportación sigue pendiente" : "¡Gracias por sumarte!"}</h1>
    <p>Hola, <strong>${escape(d.nickname)}</strong>:</p>
    <p>${reminder
      ? `Te apuntaste a <strong>${escape(ev.title)}</strong> con una aportación de <strong>${euros(d.amount)}</strong>, pero todavía no nos consta el abono.`
      : `Hemos recibido tu inscripción a <strong>${escape(ev.title)}</strong> con una aportación de <strong>${euros(d.amount)}</strong>.`}</p>
    ${box(`<strong>Cómo hacer el abono</strong><br>${nl2br(ev.payment_info || "Por Bizum o transferencia.")}<br><br>Indica tu pseudónimo en el concepto: <strong>${escape(d.nickname)}</strong>`)}
    <p>En cuanto validemos el pago te enviaremos tus números para la rifa (${escape(describeRules(ev))}).</p>
    ${reminder ? `<p style="font-size:13px;color:#6b6b6b;">Si ya lo has abonado o al final no puedes participar, responde a este correo y lo arreglamos.</p>` : ""}`;
  return send(d.email, reminder ? `Recordatorio: tu aportación a ${ev.title}` : `Tu aportación a ${ev.title}`,
    layout({ title: ev.title, preview: `Aportación de ${euros(d.amount)} pendiente de abono`, bodyHtml: body, ctaLabel: "Ver los premios", ctaUrl: `${SITE}/solidario/${ev.slug}/premios` }),
    reminder ? "solidario_reminder" : "solidario_received");
}

/** Al validar el pago (y al reenviar): total de números y su numeración. */
export function sendTicketsEmail(ev: Ev, p: { nickname: string; email: string; total: number; numbers: number[]; added: number[] }) {
  const n = p.numbers.length;
  const isTopUp = p.added.length > 0 && p.added.length < n;
  const body = `
    <h1 style="font-size:22px;margin:0 0 12px;">${n ? "¡Ya tienes tus números!" : "Aportación recibida"}</h1>
    <p>Hola, <strong>${escape(p.nickname)}</strong>:</p>
    <p>Hemos validado tu aportación a <strong>${escape(ev.title)}</strong>. Llevas aportados <strong>${euros(p.total)}</strong>. ¡Mil gracias!</p>
    ${isTopUp ? `<p>Has sumado <strong>${p.added.length}</strong> ${p.added.length === 1 ? "número nuevo" : "números nuevos"}: ${escape(formatTickets(p.added))}.</p>` : ""}
    ${n
      ? box(`<div style="font-size:13px;color:#6b6b6b;">Tus números para la rifa</div><div style="font-size:30px;font-weight:700;">${n} ${n === 1 ? "número" : "números"}</div><div style="font-size:17px;font-weight:600;margin-top:6px;">${escape(formatTickets(p.numbers))}</div>`)
      : `<p>Con este importe todavía no llegas a un número para la rifa (${escape(describeRules(ev))}). Si haces otra aportación con este mismo correo, se sumará a la anterior.</p>`}
    <p style="font-size:13px;color:#6b6b6b;">Guarda este correo: si te toca algún premio te avisaremos aquí.</p>`;
  return send(p.email, n ? `Tus ${n} números para ${ev.title}` : `Aportación recibida · ${ev.title}`,
    layout({ title: ev.title, preview: n ? `Tus números: ${formatTickets(p.numbers)}` : "Aportación recibida", bodyHtml: body, ctaLabel: "Ver los premios", ctaUrl: `${SITE}/solidario/${ev.slug}/premios` }),
    "solidario_tickets");
}

/** A cada persona premiada: sus números ganadores y el premio de cada uno. */
export function sendWinnerEmail(ev: Ev, p: { nickname: string; email: string; wins: { number: number; prize: string; donor: string }[] }) {
  const rows = p.wins.map((w) => `<div style="padding:8px 0;border-top:1px solid #e5e0d5;"><strong>${ticketLabel(w.number)}</strong> · ${escape(w.prize)}${w.donor ? `<br><span style="font-size:13px;color:#6b6b6b;">Donado por ${escape(w.donor)}</span>` : ""}</div>`).join("");
  const body = `
    <h1 style="font-size:22px;margin:0 0 12px;">¡Enhorabuena, ${escape(p.nickname)}!</h1>
    <p>En la rifa de <strong>${escape(ev.title)}</strong> ${p.wins.length === 1 ? "ha salido uno de tus números" : `han salido ${p.wins.length} de tus números`}:</p>
    ${box(rows)}
    <p>Responde a este correo y te contamos cómo recoger ${p.wins.length === 1 ? "tu premio" : "tus premios"}. ¡Gracias por tu aportación!</p>`;
  return send(p.email, `¡Te ha tocado un premio en ${ev.title}!`, layout({ title: ev.title, preview: "Uno de tus números ha sido premiado", bodyHtml: body }), "solidario_winner");
}
