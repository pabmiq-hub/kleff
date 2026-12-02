// Builds the "Cómo funciona" CMS sections from a dictionary, so schema defaults
// (Spanish) and the stored CA/EN rows start from the hand-written copy.
import { dictionaries, type Dict } from "@/i18n/dictionaries";
import { isLocale, localizedPath, type Locale } from "@/i18n/config";

type How = Dict["how"];
export type Cadence = "weekly" | "monthly" | "yearly" | "occasional";

const EXTRA: Record<Locale, { steps: string; activities: string; view: string }> = {
  es: { steps: "Paso a paso", activities: "Actividades", view: "Ver página" },
  ca: { steps: "Pas a pas", activities: "Activitats", view: "Veure pàgina" },
  en: { steps: "Step by step", activities: "Activities", view: "View page" },
};

export function howSectionsFromDict(h: How, locale: Locale): Record<string, Record<string, unknown>> {
  const x = EXTRA[locale];
  return {
    "how.hero": { nonProfitTitle: h.nonProfitTitle, consumptionBadge: h.consumptionBadge },
    "how.steps": {
      eyebrow: x.steps,
      title: h.howItWorksTitle,
      body: h.howItWorksBody,
      items: [
        { title: h.step1Title, body: h.step1Body },
        { title: h.step2Title, body: h.step2Body },
        { title: h.step3Title, body: h.step3Body },
      ],
    },
    "how.activities": {
      eyebrow: x.activities,
      title: h.activitiesTitle,
      subtitle: h.activitiesSubtitle,
      items: [
        { cadence: h.weekly, title: h.activityWeekly1Title, body: h.activityWeekly1Body, emoji: "🎲" },
        { cadence: h.monthly, title: h.activityMonthly1Title, body: h.activityMonthly1Body, emoji: "🏆" },
        { cadence: h.monthly, title: h.activityMonthly2Title, body: h.activityMonthly2Body, emoji: "📦" },
        { cadence: h.occasional, title: h.activityOccasional1Title, body: h.activityOccasional1Body, emoji: "💘" },
        { cadence: h.yearly, title: h.activityYearly1Title, body: h.activityYearly1Body, emoji: "🎭" },
        { cadence: h.yearly, title: h.activityYearly2Title, body: h.activityYearly2Body, emoji: "🎃" },
        { cadence: h.yearly, title: h.activityYearly3Title, body: h.activityYearly3Body, emoji: "🎄" },
      ],
    },
    "how.communities": {
      eyebrow: h.communitiesEyebrow,
      title: h.communitiesTitle,
      intro: h.communitiesIntro,
      items: [
        { title: h.community1Title, body: h.community1Body, tag: h.community1Tag, href: "/blood-on-the-clocktower", ctaLabel: x.view },
        { title: h.community2Title, body: h.community2Body, tag: h.community2Tag, href: "/catan", ctaLabel: x.view },
        { title: h.community3Title, body: h.community3Body, tag: h.community3Tag, href: "/torneos", ctaLabel: x.view },
        { title: h.community4Title, body: h.community4Body, tag: h.community4Tag, href: "/roles-ocultos", ctaLabel: x.view },
      ],
    },
    "how.member": {
      eyebrow: h.memberEyebrow,
      title: h.memberTitle,
      subtitle: h.memberSubtitle,
      flipHint: h.memberFlipHint,
      ctaTitle: h.memberCtaTitle,
      ctaBody: h.memberCtaBody,
      ctaLabel: h.memberCta,
      items: [
        { title: h.benefit1Title, body: h.benefit1Body },
        { title: h.benefit2Title, body: h.benefit2Body },
        { title: h.benefit3Title, body: h.benefit3Body },
        { title: h.benefit4Title, body: h.benefit4Body },
      ],
    },
  };
}

export const HOW_DEFAULTS = howSectionsFromDict(dictionaries.es.how, "es");

const CADENCE_WORDS: Record<string, Cadence> = (() => {
  const out: Record<string, Cadence> = {};
  for (const d of Object.values(dictionaries)) {
    out[d.how.weekly.toLowerCase()] = "weekly";
    out[d.how.monthly.toLowerCase()] = "monthly";
    out[d.how.yearly.toLowerCase()] = "yearly";
    out[d.how.occasional.toLowerCase()] = "occasional";
  }
  return out;
})();

/** Chip colour for a free-text cadence label; unknown labels look "occasional". */
export function cadenceOf(label: string): Cadence {
  return CADENCE_WORDS[label.trim().toLowerCase()] ?? "occasional";
}

/**
 * Link target for a card: internal paths are re-localized (whatever language
 * they were typed in); external links and mailto pass through untouched.
 */
export function cardHref(href: string, locale: Locale): { href: string; external: boolean } | null {
  const h = href.trim();
  if (!h) return null;
  if (/^(https?:|mailto:|tel:)/i.test(h)) return { href: h, external: true };
  if (!h.startsWith("/")) return null;
  const parts = h.split("/").filter(Boolean);
  if (isLocale(parts[0])) parts.shift();
  return { href: localizedPath(`/${parts.join("/")}`, locale), external: false };
}

/** Rows of a stored list that carry at least one of `keys`, as plain strings. */
export function textRows(v: unknown, keys: string[]): Record<string, string>[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((r): r is Record<string, unknown> => !!r && typeof r === "object")
    .map((r) => Object.fromEntries(keys.map((k) => [k, typeof r[k] === "string" ? (r[k] as string) : ""])))
    .filter((r) => keys.some((k) => r[k]?.trim()));
}
