import { useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  Heart,
  HeartHandshake,
  MapPin,
  Repeat,
  Smartphone,
  Sparkles,
  Coffee,
  Star,
  Timer,
  Users,
  Zap,
  Gamepad2,
  Dices,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { SiteLayout } from "@/components/site/SiteLayout";
import logoAsset from "@/assets/slow-friending-ludico-logo.png.asset.json";
import estacioAsset from "@/assets/slf-estacio.jpg.asset.json";
import hugosAsset from "@/assets/slf-hugos-diner.webp.asset.json";
import timeOutAsset from "@/assets/slf-time-out-market.jpg.asset.json";
import { useSectionContent } from "@/cms/useSectionContent";
import { slowCopy, slowCopyFromSections, type SlowLocale } from "@/cms/slowFriendingCopy";

const MEETUP_URL = "https://www.meetup.com/es-ES/kleff-bcn/events/?type=upcoming";

const venuePhotos = [estacioAsset.url, hugosAsset.url, timeOutAsset.url];
/** Photo by venue name so reordering in the CMS keeps the right picture; position is the fallback. */
function venuePhoto(name: string, index: number): string {
  const n = name.toLowerCase();
  if (n.includes("time out")) return timeOutAsset.url;
  if (n.includes("hugo")) return hugosAsset.url;
  if (n.includes("estaci")) return estacioAsset.url;
  return venuePhotos[index % venuePhotos.length] ?? estacioAsset.url;
}

const stepIcons = [Smartphone, Users, Timer, Heart];
const extraIcons = [Repeat, Star, Zap];
const formatIcons = [Dices, HeartHandshake, Heart, Gamepad2];

export function SlowFriendingPage() {
  const { locale } = useI18n();
  const l = (locale as SlowLocale) in slowCopy ? (locale as SlowLocale) : "es";
  const c = slowCopyFromSections(
    {
      hero: useSectionContent("slowfriending.hero"),
      how: useSectionContent("slowfriending.how"),
      extras: useSectionContent("slowfriending.extras"),
      formats: useSectionContent("slowfriending.formats"),
      venues: useSectionContent("slowfriending.venues"),
      final: useSectionContent("slowfriending.final"),
    },
    slowCopy[l],
  );
  const [activeStepRaw, setActiveStep] = useState(0);
  const activeStep = Math.min(activeStepRaw, Math.max(0, c.steps.length - 1));

  return (
    <SiteLayout>
      {/* HERO */}
      <section className="relative bg-cream overflow-hidden border-b-2 border-ink/10">
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div className="absolute top-12 right-[6%] size-72 rounded-full bg-coral/25 blur-3xl" />
          <div className="absolute bottom-0 left-[8%] size-80 rounded-full bg-coral-deep/15 blur-3xl" />
          <div className="absolute top-32 left-[6%] text-6xl rotate-[-12deg] opacity-70 select-none">💌</div>
          <div className="absolute bottom-24 right-[10%] text-6xl rotate-[10deg] opacity-70 select-none">🎲</div>
        </div>
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-16 md:pt-24 pb-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full bg-coral text-cream border-2 border-ink px-4 py-1.5 text-xs font-bold uppercase tracking-widest shadow-tactile-sm">
              <Coffee className="h-3.5 w-3.5" /> {c.eyebrow}
            </span>
            <h1 className="mt-6 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-semibold leading-[0.98] tracking-tight">
              {c.title}
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-foreground/75 leading-relaxed max-w-2xl">
              {c.intro}
            </p>
            <div className="mt-8 bg-card border-2 border-ink rounded-3xl p-6 shadow-tactile">
              <p className="text-base sm:text-lg font-medium leading-relaxed">{c.ctaQuestion}</p>
              <ul className="mt-4 grid sm:grid-cols-2 gap-2">
                {c.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm">
                    <span className="mt-1 inline-block size-2 rounded-full bg-coral flex-shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-base font-bold text-coral-deep">{c.ctaYes}</p>
              <a
                href={MEETUP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-coral text-cream border-2 border-ink px-5 py-3 text-sm font-bold shadow-tactile hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
              >
                <CalendarDays className="h-4 w-4" /> {c.ctaJoin}
              </a>
            </div>
          </div>
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-sm">
              <div className="absolute inset-0 rounded-3xl bg-coral/20 rotate-3" aria-hidden />
              <div className="relative bg-cream border-2 border-ink rounded-3xl p-6 shadow-tactile-lg">
                <img
                  src={logoAsset.url}
                  alt="Slow Friending Lúdico"
                  className="w-full h-auto"
                  loading="eager"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="py-20 md:py-28 bg-cream-deep/40 border-y-2 border-ink/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-block stamp-coral text-xs font-bold uppercase tracking-widest mb-4">
              {c.howEyebrow}
            </span>
            <h2 className="text-4xl sm:text-5xl font-display font-semibold leading-tight">{c.howTitle}</h2>
            <p className="mt-4 text-lg text-foreground/70">{c.howSubtitle}</p>
          </div>

          {/* Step picker */}
          <div className="mt-12 grid lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-3">
              {c.steps.map((s, i) => {
                const Icon = stepIcons[i % stepIcons.length]!;
                const active = activeStep === i;
                return (
                  <button
                    key={i}
                    type="button"
                    onMouseEnter={() => setActiveStep(i)}
                    onClick={() => setActiveStep(i)}
                    className={`w-full text-left flex items-start gap-4 p-4 rounded-2xl border-2 transition-all ${
                      active
                        ? "border-ink bg-coral text-cream shadow-tactile -translate-x-[2px] -translate-y-[2px]"
                        : "border-ink/20 bg-card hover:border-ink"
                    }`}
                  >
                    <span
                      className={`flex-shrink-0 size-12 rounded-2xl border-2 border-ink flex items-center justify-center font-display font-bold text-lg ${
                        active ? "bg-cream text-ink" : "bg-coral text-cream"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span className="flex-1">
                      <span className="flex items-center gap-2 text-base font-display font-semibold">
                        <Icon className="h-4 w-4" /> {s.title}
                      </span>
                      <span className={`mt-1 block text-sm ${active ? "text-cream/90" : "text-foreground/70"}`}>
                        {s.body}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="lg:col-span-7">
              <div className="relative bg-ink text-cream border-2 border-ink rounded-3xl p-8 shadow-tactile-lg min-h-[360px] overflow-hidden">
                <div className="absolute -top-16 -right-16 size-64 rounded-full bg-coral/25 blur-3xl pointer-events-none" />
                <div className="relative">
                  <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest bg-coral text-cream px-3 py-1 rounded-full border-2 border-cream/30">
                    {l === "en" ? "Step" : l === "ca" ? "Pas" : "Paso"} {activeStep + 1} / {c.steps.length}
                  </span>
                  <h3 className="mt-5 text-3xl sm:text-4xl font-display font-semibold leading-tight">
                    {c.steps[activeStep].title}
                  </h3>
                  <p className="mt-4 text-lg text-cream/85 leading-relaxed">{c.steps[activeStep].body}</p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    {c.steps.map((_, i) => (
                      <span
                        key={i}
                        className={`h-2 rounded-full transition-all ${
                          i === activeStep ? "w-10 bg-coral" : "w-2 bg-cream/30"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Extras */}
          <div className="mt-16">
            <span className="inline-block stamp-ink text-xs font-bold uppercase tracking-widest mb-6">
              {c.extrasEyebrow}
            </span>
            <div className="grid md:grid-cols-3 gap-6">
              {c.extras.map((e, i) => {
                const Icon = extraIcons[i % extraIcons.length]!;
                return (
                  <article
                    key={e.title}
                    className="group bg-card border-2 border-ink rounded-3xl p-6 shadow-tactile-sm hover:shadow-tactile hover:-translate-x-[2px] hover:-translate-y-[2px] transition-all"
                  >
                    <div className="size-12 rounded-2xl bg-coral text-cream border-2 border-ink flex items-center justify-center shadow-tactile-sm group-hover:rotate-6 transition-transform">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 text-xl font-display font-semibold">{e.title}</h3>
                    <p className="mt-2 text-sm text-foreground/75 leading-relaxed">{e.body}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* FORMATS */}
      <section className="py-20 md:py-28 bg-cream">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-block stamp-coral text-xs font-bold uppercase tracking-widest mb-4">
              {c.formatsEyebrow}
            </span>
            <h2 className="text-4xl sm:text-5xl font-display font-semibold leading-tight">{c.formatsTitle}</h2>
            <p className="mt-4 text-lg text-foreground/70">{c.formatsSubtitle}</p>
          </div>
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {c.formats.map((f, i) => {
              const Icon = formatIcons[i % formatIcons.length]!;
              const dark = i % 2 === 1;
              return (
                <article
                  key={f.tag}
                  className={`relative rounded-3xl border-2 border-ink p-6 shadow-tactile hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-tactile-lg transition-all overflow-hidden ${
                    dark ? "bg-ink text-cream" : "bg-card"
                  }`}
                >
                  <div className={`size-12 rounded-2xl border-2 border-ink flex items-center justify-center ${dark ? "bg-coral text-cream" : "bg-cream-deep text-coral-deep"}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className={`mt-4 inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border-2 ${dark ? "border-cream/30 bg-cream/10 text-cream" : "border-ink bg-coral text-cream"}`}>
                    {f.tag}
                  </span>
                  <h3 className="mt-3 text-xl font-display font-semibold leading-tight">{f.title}</h3>
                  <p className={`mt-2 text-sm leading-relaxed ${dark ? "text-cream/85" : "text-foreground/75"}`}>{f.body}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* VENUES */}
      <section className="py-20 md:py-28 bg-cream-deep/40 border-y-2 border-ink/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-block stamp-ink text-xs font-bold uppercase tracking-widest mb-4">
              {c.venuesEyebrow}
            </span>
            <h2 className="text-4xl sm:text-5xl font-display font-semibold leading-tight">{c.venuesTitle}</h2>
            <p className="mt-4 text-lg text-foreground/70">{c.venuesSubtitle}</p>
          </div>
          <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {c.venues.map((v, i) => (
              <article
                key={v.name}
                className="group bg-card border-2 border-ink rounded-3xl overflow-hidden shadow-tactile hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-tactile-lg transition-all"
              >
                <div className="relative aspect-[16/10] overflow-hidden border-b-2 border-ink">
                  <img
                    src={venuePhoto(v.name, i)}
                    alt={v.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-coral text-cream border-2 border-ink rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest shadow-tactile-sm">
                    <MapPin className="h-3 w-3" /> {v.tag}
                  </span>
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-display font-semibold leading-tight">{v.name}</h3>
                  <p className="mt-3 text-base text-foreground/75 leading-relaxed">{v.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-20 md:py-28 bg-ink text-cream relative overflow-hidden">
        <div className="absolute -top-16 -right-16 size-80 rounded-full bg-coral/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 size-80 rounded-full bg-coral/10 blur-3xl pointer-events-none" />
        <div className="relative mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
          <img loading="lazy" decoding="async"
            src={logoAsset.url}
            alt=""
            aria-hidden
            className="mx-auto h-28 w-auto opacity-90 [filter:brightness(0)_invert(1)]"
          />
          <h2 className="mt-6 text-4xl sm:text-5xl font-display font-semibold leading-tight">{c.finalTitle}</h2>
          <p className="mt-4 text-lg text-cream/80">{c.finalBody}</p>
          <a
            href={MEETUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-coral text-cream border-2 border-cream px-7 py-4 text-base font-bold shadow-tactile hover:translate-x-[3px] hover:translate-y-[3px] hover:shadow-tactile-sm transition-all"
          >
            <CalendarDays className="h-5 w-5" /> {c.ctaJoin} <ArrowRight className="h-5 w-5" />
          </a>
        </div>
      </section>
    </SiteLayout>
  );
}
