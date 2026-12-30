import { useState } from "react";
import { useRentalsSoon } from "@/components/site/useRentalsSoon";
import { withSoon } from "@/i18n/rentals-soon";
import {
  Sparkles,
  Puzzle,
  Heart,
  Users,
  MapPin,
  Coffee,
  HandHeart,
  Library,
  Zap,
  Tag,
  Star,
  ArrowRight,
  Crown,
  Skull,
  Hexagon,
  Trophy,
  EyeOff,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useI18n } from "@/i18n/I18nProvider";
import { SiteLayout } from "@/components/site/SiteLayout";
import { EditableText } from "@/editor/Editable";
import { useSectionContent } from "@/cms/useSectionContent";
import { or } from "@/cms/or";
import { cadenceOf, cardHref, textRows, type Cadence } from "@/cms/howContent";


function StepCard({
  index,
  title,
  body,
  icon,
}: {
  index: number;
  title: string;
  body: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="relative bg-card border-2 border-ink rounded-3xl p-7 shadow-tactile h-full">
      <span className="absolute -top-4 -left-4 size-12 rounded-full bg-coral text-cream border-2 border-ink shadow-tactile-sm flex items-center justify-center font-display font-bold text-lg">
        {index}
      </span>
      <div className="size-14 rounded-2xl bg-cream-deep border-2 border-ink flex items-center justify-center text-coral-deep">
        {icon}
      </div>
      <h3 className="mt-5 text-2xl font-display font-semibold leading-tight">{title}</h3>
      <p className="mt-3 text-base text-foreground/75 leading-relaxed">{body}</p>
    </div>
  );
}

function ActivityChip({ cadence, label }: { cadence: Cadence; label: string }) {
  const styles: Record<Cadence, string> = {
    weekly: "bg-coral text-cream border-ink",
    monthly: "bg-cream border-ink text-ink",
    yearly: "bg-ink text-cream border-ink",
    occasional: "bg-primary-soft border-ink text-ink",
  };
  return (
    <span
      className={`inline-flex items-center text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border-2 ${styles[cadence]}`}
    >
      {label}
    </span>
  );
}

function ActivityCard({
  cadence,
  cadenceLabel,
  title,
  body,
  emoji,
}: {
  cadence: Cadence;
  cadenceLabel: string;
  title: string;
  body: string;
  emoji: string;
}) {
  return (
    <article className="relative bg-card border-2 border-ink rounded-3xl p-6 shadow-tactile-sm hover:shadow-tactile hover:-translate-x-[2px] hover:-translate-y-[2px] transition-all duration-200 flex flex-col h-full">
      <div className="text-4xl leading-none mb-4" aria-hidden>
        {emoji}
      </div>
      <ActivityChip cadence={cadence} label={cadenceLabel} />
      <h3 className="mt-3 text-xl font-display font-semibold leading-tight">{title}</h3>
      <p className="mt-2 text-sm text-foreground/70 leading-relaxed flex-1">{body}</p>
    </article>
  );
}

function CommunityCard({
  title,
  body,
  tag,
  icon,
  accent,
  href,
  ctaLabel,
  external,
}: {
  title: string;
  body: string;
  tag: string;
  icon: React.ReactNode;
  accent: "coral" | "ink";
  href?: string;
  ctaLabel?: string;
  external?: boolean;
}) {
  const isCoral = accent === "coral";
  const inner = (
    <>
      <div
        className={`size-14 rounded-2xl border-2 border-cream/40 flex items-center justify-center mb-5 ${
          isCoral ? "bg-coral-deep" : "bg-cream/10"
        }`}
      >
        {icon}
      </div>
      <h3 className="text-2xl font-display font-semibold leading-tight">{title}</h3>
      <p className="mt-3 text-sm leading-relaxed opacity-90">{body}</p>
      <div className="mt-5 flex items-center justify-between gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest bg-cream text-ink border-2 border-cream rounded-full px-3 py-1">
          <Tag className="h-3 w-3" /> {tag}
        </span>
        {href && (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest opacity-90 group-hover:opacity-100">
            {ctaLabel || "Ver más"} <ArrowRight className="h-3 w-3" />
          </span>
        )}
      </div>
    </>
  );

  const cls = `group relative overflow-hidden border-2 border-ink rounded-3xl p-7 shadow-tactile transition-all duration-200 hover:-translate-x-[2px] hover:-translate-y-[2px] ${
    isCoral ? "bg-coral text-cream" : "bg-ink text-cream"
  } ${href ? "cursor-pointer" : ""}`;

  if (href && external) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={`${cls} block no-underline`}>
        {inner}
      </a>
    );
  }

  if (href) {
    return (
      <Link to={href} className={`${cls} block no-underline`}>
        {inner}
      </Link>
    );
  }

  return <article className={cls}>{inner}</article>;
}

function BenefitFlipCard({
  icon,
  title,
  body,
  flipped,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  flipped: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flip-card aspect-[4/3] sm:aspect-square w-full text-left ${
        flipped ? "is-flipped" : ""
      }`}
      aria-pressed={flipped}
    >
      <div className="flip-card-inner rounded-3xl">
        {/* Front */}
        <div className="flip-card-face bg-card border-2 border-ink shadow-tactile flex flex-col items-center justify-center p-6 text-center">
          <div className="size-16 rounded-2xl bg-coral text-cream border-2 border-ink flex items-center justify-center shadow-tactile-sm">
            {icon}
          </div>
          <h3 className="mt-5 text-xl font-display font-semibold leading-tight">{title}</h3>
          <span className="mt-3 text-[10px] font-bold uppercase tracking-widest text-foreground/50">
            ↻ Tap / Hover
          </span>
        </div>
        {/* Back */}
        <div className="flip-card-face flip-card-back bg-coral text-cream border-2 border-ink shadow-tactile flex flex-col items-center justify-center p-6 text-center">
          <Star className="h-7 w-7 mb-3 fill-cream" />
          <p className="text-base leading-relaxed font-medium">{body}</p>
        </div>
      </div>
    </button>
  );
}

// Texts from before membership opened. A copy saved in the CMS with one of
// these values is outdated, so the current dictionary text is shown instead.
const OUTDATED_MEMBER_COPY = new Set<string>([
  "Estamos terminando de definir la cuota anual y los pasos para apuntarse. Déjanos tu correo y te avisamos en cuanto abramos las inscripciones.",
  "Quiero más info",
  "We're finalising the annual fee and the steps to sign up. Drop us your email and we'll let you know as soon as memberships open.",
  "I want more info",
  "Estem acabant de definir la quota anual i els passos per apuntar-s'hi. Deixa'ns el teu correu i t'avisem quan obrim les inscripcions.",
  "Vull més info",
]);
const current = (value: unknown) => (typeof value === "string" && OUTDATED_MEMBER_COPY.has(value) ? "" : value);

const OUTDATED_SHOP_COPY = new Set<string>([
  "Descuentos en tiendas colaboradoras de Barcelona como Mathom, The Curiosity Shop, Gameria o Kaburi.",
  "Discounts at partner shops in Barcelona like Mathom, The Curiosity Shop, Gameria or Kaburi.",
  "Descomptes en botigues col·laboradores de Barcelona com Mathom, The Curiosity Shop, Gameria o Kaburi.",
]);

export function HowItWorksPage() {
  const { t, locale, href } = useI18n();
  const hero = useSectionContent("how.hero");
  const rentalsSoon = useRentalsSoon();
  const [flipped, setFlipped] = useState<number | null>(null);

  const toggle = (i: number) => setFlipped((cur) => (cur === i ? null : i));

  const steps = useSectionContent("how.steps");
  const acts = useSectionContent("how.activities");
  const comms = useSectionContent("how.communities");
  const member = useSectionContent("how.member");

  const stepIcons = [MapPin, Users, Heart];
  const communityIcons = [Skull, Hexagon, Trophy, EyeOff];
  const benefitIcons = [Library, Zap, Tag, Heart];

  const stepItems = textRows(steps.items, ["title", "body"]);
  const activities = textRows(acts.items, ["cadence", "title", "body", "emoji"]);
  const communities = textRows(comms.items, ["title", "body", "tag", "href", "ctaLabel"]);
  const benefits = textRows(member.items, ["title", "body"]).map((b) =>
    OUTDATED_SHOP_COPY.has(b.body ?? "") ? { ...b, body: t.how.benefit3Body } : b,
  );

  return (
    <SiteLayout>
      {/* HERO */}
      <section className="relative bg-cream overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-16 md:pt-24 pb-20 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-coral/10 border-2 border-coral/30 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-coral-deep">
            <Puzzle className="h-3.5 w-3.5" />
            <EditableText id="how.hero.eyebrow" as="span">{or(hero.eyebrow, t.how.eyebrow)}</EditableText>
          </span>
          <EditableText id="how.hero.title" as="h1" className="mt-6 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-semibold leading-[0.98] tracking-tight">
            {or(hero.title, t.how.title)}
          </EditableText>
          <EditableText id="how.hero.intro" as="p" className="mt-7 text-lg sm:text-xl text-foreground/75 max-w-3xl mx-auto leading-relaxed">
            {or(hero.intro, t.how.intro)}
          </EditableText>

          {/* Non-profit + consumption stickers */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <div className="inline-flex items-center gap-2 bg-card border-2 border-ink rounded-2xl px-4 py-2.5 shadow-tactile-sm">
              <HandHeart className="h-5 w-5 text-coral" />
              <span className="text-sm font-bold">{or(hero.nonProfitTitle, t.how.nonProfitTitle)}</span>
            </div>
            <div className="inline-flex items-center gap-2 bg-coral text-cream border-2 border-ink rounded-2xl px-4 py-2.5 shadow-tactile-sm">
              <Coffee className="h-5 w-5" />
              <span className="text-sm font-bold">{or(hero.consumptionBadge, t.how.consumptionBadge)}</span>
            </div>
            <Link
              to={locale === "en" ? "/en/ludoteca" : locale === "ca" ? "/ca/ludoteca" : "/ludoteca"}
              className="inline-flex items-center gap-2 bg-ink text-cream border-2 border-ink rounded-2xl px-4 py-2.5 shadow-tactile-sm hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
            >
              <Library className="h-5 w-5" />
              <span className="text-sm font-bold">
                {locale === "en"
                  ? "Discover our library"
                  : locale === "ca"
                    ? "Coneix la nostra ludoteca"
                    : "Conoce nuestra ludoteca"}
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — 3 steps */}
      <section className="py-20 md:py-28 bg-cream-deep/40 border-y-2 border-ink/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-block stamp-ink text-xs font-bold uppercase tracking-widest mb-4">
              {or(steps.eyebrow, locale === "en" ? "Step by step" : locale === "ca" ? "Pas a pas" : "Paso a paso")}
            </span>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-display font-semibold leading-tight">
              {or(steps.title, t.how.howItWorksTitle)}
            </h2>
            <p className="mt-4 text-lg text-foreground/70">{or(steps.body, t.how.howItWorksBody)}</p>
          </div>

          <div className="mt-16 grid md:grid-cols-3 gap-10 md:gap-8">
            {stepItems.map((st, i) => {
              const Icon = stepIcons[i % stepIcons.length]!;
              return (
                <StepCard
                  key={i}
                  index={i + 1}
                  title={st.title ?? ""}
                  body={st.body ?? ""}
                  icon={<Icon className="h-7 w-7" />}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* ACTIVITIES */}
      <section className="py-20 md:py-28 bg-cream">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-14">
            <span className="inline-block stamp-coral text-xs font-bold uppercase tracking-widest mb-4">
              {or(acts.eyebrow, locale === "en" ? "Activities" : locale === "ca" ? "Activitats" : "Actividades")}
            </span>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-display font-semibold leading-tight">
              {or(acts.title, t.how.activitiesTitle)}
            </h2>
            <p className="mt-4 text-lg text-foreground/70">{or(acts.subtitle, t.how.activitiesSubtitle)}</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {activities.map((a, i) => (
              <ActivityCard
                key={i}
                cadence={cadenceOf(a.cadence ?? "")}
                cadenceLabel={a.cadence ?? ""}
                title={a.title ?? ""}
                body={a.body ?? ""}
                emoji={a.emoji ?? ""}
              />
            ))}
            <Link
              to={locale === "en" ? "/en/activities" : locale === "ca" ? "/ca/activitats" : "/actividades"}
              className="group relative bg-ink text-cream border-2 border-ink rounded-3xl p-6 shadow-tactile flex flex-col justify-between min-h-[200px] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-tactile-lg transition-all overflow-hidden"
            >
              <div className="absolute -top-10 -right-10 size-32 bg-coral/30 rounded-full blur-2xl pointer-events-none" />
              <span className="relative text-xs font-bold uppercase tracking-widest text-coral">
                {locale === "en" ? "Discover more" : locale === "ca" ? "Descobreix-ne més" : "Descubre más"}
              </span>
              <div className="relative">
                <h3 className="text-xl sm:text-2xl font-display font-semibold leading-tight">
                  {t.activities.learnMoreEvents}
                </h3>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-coral group-hover:gap-3 transition-all">
                  {locale === "en" ? "All activities" : locale === "ca" ? "Totes les activitats" : "Todas las actividades"}
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          </div>
        </div>
      </section>


      {/* COMMUNITIES */}
      <section className="py-20 md:py-28 bg-ink text-cream relative overflow-hidden">
        <div className="absolute -top-16 -right-16 size-80 rounded-full bg-coral/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 size-80 rounded-full bg-coral/10 blur-3xl pointer-events-none" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
          <div className="max-w-3xl mb-14">
            <span className="inline-block bg-coral text-cream text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-4">
              {or(comms.eyebrow, t.how.communitiesEyebrow)}
            </span>
            <h2 className="text-4xl sm:text-5xl lg:text-6xl font-display font-semibold leading-tight">
              {or(comms.title, t.how.communitiesTitle)}
            </h2>
            <p className="mt-4 text-lg text-cream/75">{or(comms.intro, t.how.communitiesIntro)}</p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {communities.map((c, i) => {
              const Icon = communityIcons[i % communityIcons.length]!;
              const link = cardHref(c.href ?? "", locale);
              return (
                <CommunityCard
                  key={i}
                  title={c.title ?? ""}
                  body={c.body ?? ""}
                  tag={c.tag ?? ""}
                  icon={<Icon className="h-7 w-7 text-cream" />}
                  accent={i % 2 === 0 ? "coral" : "ink"}
                  {...(link ? { href: link.href, external: link.external, ctaLabel: c.ctaLabel ?? "" } : {})}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* MEMBERSHIP — interactive flip cards */}
      <section className="py-20 md:py-28 bg-cream relative overflow-hidden">
        {/* Decorative coral square */}
        <div
          className="hidden md:block absolute -right-20 top-20 size-72 bg-coral/10 rounded-3xl rotate-6 pointer-events-none"
          aria-hidden
        />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 relative">
          <div className="max-w-3xl text-center mx-auto">
            <span className="inline-flex items-center gap-2 bg-coral text-cream border-2 border-ink rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest shadow-tactile-sm">
              <Crown className="h-3.5 w-3.5" /> {or(member.eyebrow, t.how.memberEyebrow)}
            </span>
            <h2 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-display font-semibold leading-tight">
              {or(member.title, t.how.memberTitle)}
            </h2>
            <p className="mt-5 text-lg text-foreground/75">{or(member.subtitle, t.how.memberSubtitle)}</p>
            <p className="mt-3 text-xs font-bold uppercase tracking-widest text-coral-deep">
              ↻ {or(member.flipHint, t.how.memberFlipHint)}
            </p>
          </div>

          <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {benefits.map((b, i) => {
              const Icon = benefitIcons[i % benefitIcons.length]!;
              return (
                <BenefitFlipCard
                  key={i}
                  icon={<Icon className="h-7 w-7" />}
                  // Se reconoce por el título porque las tarjetas se pueden editar y reordenar.
                  title={withSoon(b.title ?? "", locale, rentalsSoon && /alquil|lloguer|borrow|rental/i.test(b.title ?? ""))}
                  body={b.body ?? ""}
                  flipped={flipped === i}
                  onClick={() => toggle(i)}
                />
              );
            })}
          </div>

          {/* CTA */}
          <div className="mt-16 max-w-3xl mx-auto bg-ink text-cream border-2 border-ink rounded-3xl p-8 sm:p-10 shadow-tactile-lg text-center">
            <h3 className="text-2xl sm:text-3xl font-display font-semibold leading-tight">
              {or(member.ctaTitle, t.how.memberCtaTitle)}
            </h3>
            <p className="mt-4 text-cream/80 leading-relaxed">{or(current(member.ctaBody) as typeof member.ctaBody, t.how.memberCtaBody)}</p>
            <Link
              to={href("/become-member")}
              className="mt-7 inline-flex items-center justify-center gap-2 rounded-2xl bg-coral text-cream border-2 border-cream px-7 py-4 text-base font-bold shadow-tactile hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-tactile-sm transition-all"
            >
              {or(current(member.ctaLabel) as typeof member.ctaLabel, t.how.memberCta)}
              <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
