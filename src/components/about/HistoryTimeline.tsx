import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";

type Milestone = {
  year: string;
  emoji: string;
  title: { es: string; en: string; ca: string };
  body: { es: string; en: string; ca: string };
};

const MILESTONES: Milestone[] = [
  {
    year: "2018",
    emoji: "🌱",
    title: {
      es: "Una receta inesperada",
      en: "An unexpected prescription",
      ca: "Una recepta inesperada",
    },
    body: {
      es: "Pau atraviesa una depresión. La psicóloga le receta algo poco común: salir, probar, conocer gente. Idiomas, teatro, fotografía… y un Meetup de juegos de mesa que lo cambiaría todo.",
      en: "Pau goes through depression. The therapist prescribes something unusual: get out, try things, meet people. Languages, theatre, photography… and a board games Meetup that would change everything.",
      ca: "En Pau travessa una depressió. La psicòloga li recepta una cosa poc comuna: sortir, provar, conèixer gent. Idiomes, teatre, fotografia… i un Meetup de jocs de taula que ho canviaria tot.",
    },
  },
  {
    year: "2019 (I)",
    emoji: "🎲",
    title: {
      es: "Martes de juegos, domingos al sol",
      en: "Tuesday game nights, sunny Sundays",
      ca: "Dimarts de jocs, diumenges al sol",
    },
    body: {
      es: "Pau empieza a organizar martes noche de juegos y desayunos dominicales con juegos en el Parc de la Ciutadella.",
      en: "Pau starts hosting Tuesday game nights and Sunday brunch-with-games at Parc de la Ciutadella.",
      ca: "En Pau comença a organitzar dimarts nit de jocs i esmorzars dominicals amb jocs al Parc de la Ciutadella.",
    },
  },
  {
    year: "OCT 2019",
    emoji: "🎉",
    title: {
      es: "Nace KLEFF",
      en: "KLEFF is born",
      ca: "Neix KLEFF",
    },
    body: {
      es: "Tras un año reuniéndose cada semana, Pau y su socio fundan KLEFF. Era hora de convertir aquella afición en comunidad.",
      en: "After a year of weekly meetings, Pau and his partner found KLEFF. Time to turn the hobby into a community.",
      ca: "Després d'un any trobant-se cada setmana, en Pau i el seu soci funden KLEFF. Era hora de convertir l'afició en comunitat.",
    },
  },
  {
    year: "2019 (II)",
    emoji: "🍻",
    title: {
      es: "+30 personas cada semana",
      en: "30+ people every week",
      ca: "+30 persones cada setmana",
    },
    body: {
      es: "La noche de juegos semanal se establece como evento fijo. Las mesas se llenan, los desconocidos se hacen amigos.",
      en: "The weekly game night becomes a regular thing. Tables fill up, strangers turn into friends.",
      ca: "La nit de jocs setmanal s'estableix com a esdeveniment fix. Les taules s'omplen, els desconeguts es fan amics.",
    },
  },
  {
    year: "2020-21",
    emoji: "🕵️",
    title: {
      es: "Pandemia y Treasure Hunts",
      en: "Pandemic and Treasure Hunts",
      ca: "Pandèmia i Treasure Hunts",
    },
    body: {
      es: "Seguimos jugando online y, después, presencial al aire libre. Nacen los Treasure Hunt: «Descubre Barcelona», «Movie's Walk» y «El Caso Méliès».",
      en: "We keep playing online, then outdoors. The Treasure Hunts are born: 'Discover Barcelona', 'Movie's Walk' and 'The Méliès Case'.",
      ca: "Seguim jugant online i, després, presencial a l'aire lliure. Neixen els Treasure Hunt: «Descobreix Barcelona», «Movie's Walk» i «El Cas Méliès».",
    },
  },
  {
    year: "2021",
    emoji: "🍽️",
    title: {
      es: "Pasatapas, casa nueva",
      en: "New home: Pasatapas",
      ca: "Pasatapas, nova casa",
    },
    body: {
      es: "Nos instalamos en el Restaurante Pasatapas. KLEFF se convierte en la comunidad de juegos de mesa más grande de Barcelona.",
      en: "We move into Restaurante Pasatapas. KLEFF becomes Barcelona's biggest board game community.",
      ca: "Ens instal·lem al Restaurant Pasatapas. KLEFF esdevé la comunitat de jocs de taula més gran de Barcelona.",
    },
  },
  {
    year: "2023",
    emoji: "🎬",
    title: {
      es: "Boardgaming for Fun",
      en: "Boardgaming for Fun",
      ca: "Boardgaming for Fun",
    },
    body: {
      es: "Junto con Mathom organizamos «Barcelona Boardgaming for Fun» en el Movistar Centre, mezclando juegos y exposiciones audiovisuales.",
      en: "With Mathom we organize 'Barcelona Boardgaming for Fun' at Movistar Centre, mixing games and audiovisual exhibitions.",
      ca: "Amb Mathom organitzem «Barcelona Boardgaming for Fun» al Movistar Centre, barrejant jocs i exposicions audiovisuals.",
    },
  },
  {
    year: "2025",
    emoji: "🚉",
    title: {
      es: "L'Estació, +200 por noche",
      en: "L'Estació, 200+ per night",
      ca: "L'Estació, +200 per nit",
    },
    body: {
      es: "KLEFF se reinventa: nueva sede en L'Estació – Espai Gastronòmic, más colaboradores y noches multitudinarias con más de 200 asistentes.",
      en: "KLEFF reinvents itself: new home at L'Estació – Espai Gastronòmic, more contributors and packed nights of 200+ attendees.",
      ca: "KLEFF es reinventa: nova seu a L'Estació – Espai Gastronòmic, més col·laboradors i nits multitudinàries amb més de 200 assistents.",
    },
  },
  {
    year: "2026",
    emoji: "📜",
    title: {
      es: "Asociación oficial",
      en: "Official association",
      ca: "Associació oficial",
    },
    body: {
      es: "KLEFF se constituye formalmente como asociación sin ánimo de lucro. Lo que empezó como terapia, hoy es movimiento.",
      en: "KLEFF formally registers as a non-profit association. What started as therapy is now a movement.",
      ca: "KLEFF es constitueix formalment com a associació sense ànim de lucre. El que va començar com a teràpia, avui és moviment.",
    },
  },
];

/** Heading of the timeline block per language (fallback and seed for the CMS). */
export const TIMELINE_HEADER: Record<Locale, { eyebrow: string; titlePrefix: string; titleHighlight: string; titleSuffix: string; intro: string }> = {
  es: { eyebrow: "El hilo", titlePrefix: "De 2018 a", titleHighlight: "hoy", titleSuffix: ", hito a hito.", intro: "Sigue los números para recorrer la historia de KLEFF →" },
  ca: { eyebrow: "El fil", titlePrefix: "De 2018 a", titleHighlight: "avui", titleSuffix: ", fita a fita.", intro: "Segueix els números per recórrer la història de KLEFF →" },
  en: { eyebrow: "The thread", titlePrefix: "From 2018 to", titleHighlight: "today", titleSuffix: ", milestone by milestone.", intro: "Follow the numbers to walk through KLEFF's story →" },
};

export type TimelineItem = { year: string; emoji: string; title: string; body: string };

/** Built-in milestones in one language: the fallback when nothing is stored. */
export function builtinMilestones(locale: Locale): TimelineItem[] {
  return MILESTONES.map((m) => ({ year: m.year, emoji: m.emoji, title: m.title[locale], body: m.body[locale] }));
}

/** Stored milestones with some text; an empty or missing list uses the built-in ones. */
export function timelineItems(stored: unknown, locale: Locale): TimelineItem[] {
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  const rows = Array.isArray(stored)
    ? stored
        .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
        .map((r) => ({ year: text(r.year), emoji: text(r.emoji), title: text(r.title), body: text(r.body) }))
        .filter((r) => r.year.trim() || r.title.trim() || r.body.trim())
    : [];
  return rows.length ? rows : builtinMilestones(locale);
}

export function HistoryTimeline({ locale, items }: { locale: Locale; items?: unknown }) {
  const milestones = timelineItems(items, locale);
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`snake-timeline ${visible ? "is-visible" : ""}`}>
      {milestones.map((m, i) => {
        const delay = i * 120;
        // In a 3-col grid: card at column (i % 3) + 1, row floor(i/3) + 1
        // Determine arrow type to next card:
        //   - if not last in row (col 1 or 2): arrow points right →
        //   - if last in row (col 3) and not last card: arrow points down ↓ to next row's col 3, then bend left to col 1
        //   - last card: no arrow
        const col = (i % 3) + 1;
        const isLast = i === milestones.length - 1;
        const isRowEnd = col === 3;
        const showArrowRight = !isLast && !isRowEnd;
        const showArrowWrap = !isLast && isRowEnd;

        return (
          <article
            key={i}
            className="snake-card"
            style={{ ["--reveal-delay" as string]: `${delay}ms` }}
          >
            <span className="snake-step" aria-label={`Paso ${i + 1}`}>{i + 1}</span>
            <span className="snake-emoji" aria-hidden>{m.emoji}</span>
            <span className="snake-year">{m.year}</span>
            <h3 className="mt-3 font-display font-bold text-lg leading-tight text-foreground">
              {m.title}
            </h3>
            <p className="mt-2 text-sm text-foreground/75 leading-relaxed">
              {m.body}
            </p>

            {/* RIGHT arrow → (between cards in same row, desktop only) */}
            {showArrowRight && (
              <svg
                className="snake-arrow snake-arrow-right"
                viewBox="0 0 60 24"
                preserveAspectRatio="none"
                aria-hidden
              >
                <path
                  d="M 2 12 L 48 12"
                  stroke="var(--coral-deep)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 42 4 L 56 12 L 42 20 Z"
                  fill="var(--coral-deep)"
                />
              </svg>
            )}

            {/* WRAP arrow ↓← (from end of row to start of next row, desktop only) */}
            {showArrowWrap && (
              <svg
                className="snake-arrow snake-arrow-wrap"
                viewBox="0 0 1200 100"
                preserveAspectRatio="none"
                aria-hidden
              >
                {/* Path: starts below this card (right column),
                    bends down, sweeps all the way left, bends up,
                    ends with arrowhead pointing down to next row's first card */}
                <path
                  d="M 1175 5 C 1195 25, 1195 70, 1140 75 L 60 75 C 5 70, 5 25, 25 90"
                  stroke="var(--coral-deep)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Arrowhead pointing down at the end of the path */}
                <path
                  d="M 17 82 L 25 96 L 33 82 Z"
                  fill="var(--coral-deep)"
                />
              </svg>
            )}

            {/* DOWN arrow ↓ for tablet/mobile (between rows, when not desktop layout) */}
            {!isLast && (
              <svg
                className="snake-arrow snake-arrow-down-mobile"
                viewBox="0 0 24 60"
                preserveAspectRatio="none"
                aria-hidden
              >
                <path
                  d="M 12 4 L 12 44"
                  stroke="var(--coral-deep)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 4 38 L 12 54 L 20 38 Z"
                  fill="var(--coral-deep)"
                />
              </svg>
            )}
          </article>
        );
      })}
    </div>
  );
}
