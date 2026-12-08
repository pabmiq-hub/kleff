// "How the event works" block for the confirmation and reminder emails.
// Links to the public guide in the event's language and, when the organizer
// published a games catalogue for this event, to that catalogue.
import { catalogVisible, gamesPath, guideLang, guidePath, type GuideLang } from "@/konektum/lib/eventGames";

const SITE = "https://kleff.es";

const COPY: Record<GuideLang, { title: string; steps: [string, string][]; guide: string; games: string }> = {
  es: {
    title: "¿Primera vez? Así funciona",
    steps: [
      ["Llegada", "haz check-in con tu código o el QR y tu panel te dice tu mesa."],
      ["Rondas", "juegos de mesa y dinámicas en grupos pequeños; cambias de mesa en cada ronda."],
      ["Selecciones", "marca con quién quieres seguir en contacto. Si es mutuo, te llega por correo."],
    ],
    guide: "Ver la guía completa",
    games: "Ver los juegos del evento",
  },
  ca: {
    title: "Primera vegada? Així funciona",
    steps: [
      ["Arribada", "fes check-in amb el teu codi o el QR i el panell et diu la teva taula."],
      ["Rondes", "jocs de taula i dinàmiques en grups petits; canvies de taula a cada ronda."],
      ["Seleccions", "marca amb qui vols seguir en contacte. Si és mutu, t'arriba per correu."],
    ],
    guide: "Veure la guia completa",
    games: "Veure els jocs de l'esdeveniment",
  },
  en: {
    title: "First time? Here is how it works",
    steps: [
      ["Arrival", "check in with your code or the QR and your panel shows your table."],
      ["Rounds", "board games and icebreakers in small groups; you change table every round."],
      ["Selections", "mark who you want to stay in touch with. If it is mutual, you get it by email."],
    ],
    guide: "Read the full guide",
    games: "See the event games",
  },
};

export interface GuideBlockEvent {
  id?: string | null;
  slug?: string | null;
  language?: string | null;
  games_catalog_enabled?: boolean | null;
  games_catalog?: unknown;
}

export function guideEmailBlock(event: GuideBlockEvent, primaryColor: string): string {
  const lang = guideLang(event.language);
  const c = COPY[lang];
  const steps = c.steps
    .map(([name, text], i) => `
      <tr>
        <td style="vertical-align: top; padding: 0 10px 10px 0; width: 28px;">
          <div style="width: 26px; height: 26px; line-height: 26px; border-radius: 13px; background: ${primaryColor}; color: #ffffff; text-align: center; font-weight: bold; font-size: 13px;">${i + 1}</div>
        </td>
        <td style="vertical-align: top; padding: 2px 0 10px; color: #555; font-size: 14px; line-height: 1.5;"><strong style="color: #333;">${name}:</strong> ${text}</td>
      </tr>`)
    .join("");
  const gamesButton = catalogVisible(event)
    ? `<a href="${SITE}${gamesPath(lang, event.slug || event.id)}" target="_blank" style="display: inline-block; margin: 4px; padding: 11px 20px; border: 2px solid ${primaryColor}; color: ${primaryColor}; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">🎲 ${c.games}</a>`
    : "";
  return `
    <div style="margin: 25px 0; padding: 20px; border: 1px solid #eeeeee; border-radius: 12px;">
      <p style="margin: 0 0 14px; font-weight: bold; color: #333; font-size: 16px;">${c.title}</p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">${steps}</table>
      <div style="text-align: center; margin-top: 8px;">
        <a href="${SITE}${guidePath(lang)}" target="_blank" style="display: inline-block; margin: 4px; padding: 11px 20px; background: ${primaryColor}; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">📖 ${c.guide}</a>
        ${gamesButton}
      </div>
      ${accountEmailNote(event.language, primaryColor)}
    </div>`;
}

const ACCOUNT: Record<GuideLang, [string, string]> = {
  es: ["Tus eventos, tus conexiones y tu avatar, siempre a mano en", "Mi cuenta"],
  ca: ["Els teus esdeveniments, les teves connexions i el teu avatar, sempre a mà a", "El meu compte"],
  en: ["Your events, your connections and your avatar, always at hand in", "My account"],
};

/** One-line pointer to the participant account ("Mi cuenta"), in the event's language. */
export function accountEmailNote(language: unknown, primaryColor = "#E5563D"): string {
  const [text, label] = ACCOUNT[guideLang(language)];
  return `<p style="margin: 18px 0 0; text-align: center; color: #6b7280; font-size: 13px; line-height: 1.5;">${text} <a href="${SITE}/mi-cuenta" target="_blank" style="color: ${primaryColor}; font-weight: 600;">${label}</a>.</p>`;
}
