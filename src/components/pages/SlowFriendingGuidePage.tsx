import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Dices,
  DoorOpen,
  Eye,
  Heart,
  Lightbulb,
  Mail,
  MailCheck,
  Repeat2,
  Smile,
  Star,
  Timer,
  UserRound,
  Zap,
} from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useI18n } from "@/i18n/I18nProvider";
import { GAMES_PATHS, guideLang } from "@/konektum/lib/eventGames";
import type { SlowFriendingHub } from "@/lib/kon-guide.functions";
import { UpcomingEvents } from "@/components/slowfriending/UpcomingEvents";
import { guideCopy, type GuideCopy } from "./slowFriendingGuideCopy";

const stepIcons = { before: Mail, arrival: DoorOpen, rounds: Dices, selections: Heart, after: MailCheck } as const;
const powerIcons = { repeat: Repeat2, superlike: Star, crush: Zap } as const;

type Mark = { friend: boolean; date: boolean };

/** Tappable copy of the selections screen, so first-timers can try it risk-free. */
function SelectionsDemo({ c }: { c: GuideCopy }) {
  const [marks, setMarks] = useState<Mark[]>(() => c.demo.people.map(() => ({ friend: false, date: false })));
  const toggle = (i: number, kind: keyof Mark) =>
    setMarks((prev) => prev.map((m, j) => (j === i ? { ...m, [kind]: !m[kind] } : m)));
  const friends = marks.filter((m) => m.friend).length;
  const dates = marks.filter((m) => m.date).length;
  const any = friends + dates > 0;

  return (
    <div className="mt-6 rounded-3xl border-2 border-ink bg-cream p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="font-display text-lg font-semibold">{c.demo.title}</h4>
          <p className="text-sm text-foreground/70">{c.demo.hint}</p>
        </div>
        {any && (
          <button
            type="button"
            onClick={() => setMarks(c.demo.people.map(() => ({ friend: false, date: false })))}
            className="shrink-0 text-sm font-semibold underline underline-offset-4 text-foreground/70 hover:text-ink"
          >
            {c.demo.reset}
          </button>
        )}
      </div>
      <ul className="mt-4 space-y-2">
        {c.demo.people.map((name, i) => {
          const m = marks[i] ?? { friend: false, date: false };
          return (
            <li key={name} className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink/15 bg-card p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-primary-soft">
                <UserRound className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 font-semibold">{name}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-pressed={m.friend}
                  onClick={() => toggle(i, "friend")}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 px-3 text-sm font-bold transition-all ${
                    m.friend ? "border-ink bg-ink text-cream" : "border-ink/25 bg-card hover:border-ink"
                  }`}
                >
                  <Smile className="h-4 w-4" aria-hidden /> {c.demo.friend}
                </button>
                <button
                  type="button"
                  aria-pressed={m.date}
                  onClick={() => toggle(i, "date")}
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border-2 px-3 text-sm font-bold transition-all ${
                    m.date ? "border-ink bg-coral text-cream" : "border-ink/25 bg-card hover:border-ink"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${m.date ? "fill-current" : ""}`} aria-hidden /> {c.demo.date}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm font-semibold" aria-live="polite">
        {any ? `${c.demo.summary(friends, dates)} ${c.demo.secret}` : c.demo.none}
      </p>
      <p className="mt-1 text-xs text-foreground/60">{c.demo.dateNote}</p>
    </div>
  );
}

export function SlowFriendingGuidePage({ hub }: { hub: SlowFriendingHub }) {
  const { locale } = useI18n();
  const lang = guideLang(locale);
  const c = guideCopy[lang];
  const [stepRaw, setStep] = useState(0);
  const step = Math.min(stepRaw, c.steps.length - 1);
  const current = c.steps[step]!;
  const StepIcon = stepIcons[current.key];
  const [power, setPower] = useState<string | null>(null);
  const [faqOpen, setFaqOpen] = useState<number | null>(null);

  const go = (i: number) => {
    setStep(Math.max(0, Math.min(c.steps.length - 1, i)));
    if (typeof document !== "undefined") {
      document.getElementById("guia-pasos")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <SiteLayout>
      {/* HERO */}
      <section className="relative overflow-hidden bg-cream border-b-2 border-ink/10">
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div className="absolute -top-10 right-[4%] size-64 rounded-full bg-coral/25 blur-3xl" />
          <div className="absolute bottom-0 left-[6%] size-72 rounded-full bg-coral-deep/15 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-12 md:pt-20 pb-12 md:pb-16">
          <span className="inline-flex items-center gap-2 rounded-full bg-coral text-cream border-2 border-ink px-4 py-1.5 text-xs font-bold uppercase tracking-widest shadow-tactile-sm">
            <BookOpen className="h-3.5 w-3.5" aria-hidden /> {c.eyebrow}
          </span>
          <h1 className="mt-5 text-4xl sm:text-5xl md:text-6xl font-display font-semibold leading-[1.02] tracking-tight text-balance">
            {c.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg sm:text-xl text-foreground/75 leading-relaxed">{c.intro}</p>
          <p className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-foreground/70">
            <Timer className="h-4 w-4" aria-hidden /> {c.readTime}
          </p>
        </div>
      </section>

      {/* STEPS */}
      <section id="guia-pasos" className="scroll-mt-20 py-10 md:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div
            role="tablist"
            aria-label={c.title}
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {c.steps.map((s, i) => {
              const Icon = stepIcons[s.key];
              const active = i === step;
              return (
                <button
                  key={s.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStep(i)}
                  className={`flex min-h-12 shrink-0 items-center gap-2 rounded-2xl border-2 px-4 text-sm font-bold transition-all sm:flex-1 sm:justify-center ${
                    active
                      ? "border-ink bg-coral text-cream shadow-tactile-sm"
                      : i < step
                        ? "border-ink/40 bg-primary-soft/60 hover:border-ink"
                        : "border-ink/20 bg-card hover:border-ink"
                  }`}
                >
                  <span
                    className={`flex size-6 items-center justify-center rounded-full border-2 border-current text-xs ${active ? "" : "opacity-70"}`}
                  >
                    {i + 1}
                  </span>
                  <Icon className="h-4 w-4 hidden sm:block" aria-hidden />
                  <span className="whitespace-nowrap">{s.short}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-ink/10" aria-hidden>
            <div
              className="h-full rounded-full bg-coral transition-all duration-300"
              style={{ width: `${((step + 1) / c.steps.length) * 100}%` }}
            />
          </div>

          <article role="tabpanel" className="mt-6 rounded-3xl border-2 border-ink bg-card p-5 sm:p-8 shadow-tactile">
            <p className="text-xs font-bold uppercase tracking-widest text-coral-deep">
              {c.stepLabel(step + 1, c.steps.length)}
            </p>
            <div className="mt-3 flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border-2 border-ink bg-coral text-cream sm:size-14">
                <StepIcon className="h-6 w-6" aria-hidden />
              </span>
              <h2 className="text-2xl sm:text-4xl font-display font-semibold leading-tight">{current.title}</h2>
            </div>
            <p className="mt-5 text-lg leading-relaxed text-foreground/80">{current.lead}</p>
            <ul className="mt-5 space-y-3">
              {current.points.map((p) => (
                <li key={p} className="flex items-start gap-3 text-base leading-relaxed">
                  <span className="mt-2 inline-block size-2 shrink-0 rounded-full bg-coral" aria-hidden />
                  <span>{p}</span>
                </li>
              ))}
            </ul>

            {current.key === "selections" && <SelectionsDemo c={c} />}

            <p className="mt-6 flex items-start gap-3 rounded-2xl bg-primary-soft/60 p-4 text-sm leading-relaxed">
              <Lightbulb className="h-5 w-5 shrink-0 text-coral-deep" aria-hidden />
              <span>
                <strong>{c.tipLabel}:</strong> {current.tip}
              </span>
            </p>

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => go(step - 1)}
                disabled={step === 0}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-ink/30 px-4 text-sm font-bold transition-colors hover:border-ink disabled:opacity-40 disabled:hover:border-ink/30"
              >
                <ArrowLeft className="h-4 w-4" /> {c.prev}
              </button>
              {step < c.steps.length - 1 ? (
                <button
                  type="button"
                  onClick={() => go(step + 1)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-ink bg-coral px-5 text-sm font-bold text-cream shadow-tactile-sm transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
                >
                  {c.next} <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <a
                  href="#eventos"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-ink bg-coral px-5 text-sm font-bold text-cream shadow-tactile-sm transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
                >
                  {c.events.title} <ArrowRight className="h-4 w-4" />
                </a>
              )}
            </div>
          </article>
        </div>
      </section>

      {/* SPECIAL FEATURES */}
      <section className="py-12 md:py-20 border-t-2 border-ink/10">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-display font-semibold leading-tight">{c.powers.title}</h2>
          <p className="mt-2 text-base sm:text-lg text-foreground/70">{c.powers.subtitle}</p>
          <p className="mt-1 text-sm font-semibold text-coral-deep">{c.powers.tapHint}</p>

          <div className="mt-8 grid gap-4 md:grid-cols-3 md:items-start">
            {c.powers.items.map((p) => {
              const Icon = powerIcons[p.key];
              const open = power === p.key;
              return (
                <div
                  key={p.key}
                  className={`rounded-3xl border-2 transition-all ${
                    open ? "border-ink bg-card shadow-tactile" : "border-ink/25 bg-card hover:border-ink"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setPower(open ? null : p.key)}
                    className="flex w-full items-center gap-4 p-5 text-left"
                  >
                    <span
                      className={`flex size-12 shrink-0 items-center justify-center rounded-2xl border-2 border-ink ${
                        open ? "bg-coral text-cream" : "bg-primary-soft"
                      }`}
                    >
                      <Icon className="h-6 w-6" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-xl font-semibold">{p.name}</span>
                      <span className="block text-sm text-foreground/70">{p.tagline}</span>
                    </span>
                    <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
                  </button>
                  {open && (
                    <dl className="space-y-4 border-t-2 border-ink/10 p-5 text-sm leading-relaxed">
                      <div>
                        <dt className="text-xs font-bold uppercase tracking-widest text-coral-deep">{c.powers.whatLabel}</dt>
                        <dd className="mt-1">{p.what}</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-bold uppercase tracking-widest text-coral-deep">{c.powers.thenLabel}</dt>
                        <dd className="mt-1">{p.then}</dd>
                      </div>
                      <div className="flex items-start gap-2 rounded-xl bg-primary-soft/60 p-3">
                        <Eye className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                        <div>
                          <dt className="sr-only">{c.powers.privacyLabel}</dt>
                          <dd>{p.privacy}</dd>
                        </div>
                      </div>
                    </dl>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-6 text-sm text-foreground/65">{c.powers.availability}</p>
        </div>
      </section>

      <UpcomingEvents events={hub.upcoming} lang={lang} />

      {/* GAMES + ACCOUNT */}
      <section className="py-12 md:py-16">
        <div className="mx-auto grid max-w-5xl gap-4 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <div className="rounded-3xl border-2 border-ink bg-ink p-6 text-cream sm:p-8">
            <Dices className="h-8 w-8 text-coral" aria-hidden />
            <h2 className="mt-4 font-display text-2xl font-semibold">{c.gamesCta.title}</h2>
            <p className="mt-2 text-cream/80">{c.gamesCta.text}</p>
            <Link
              to={GAMES_PATHS[lang]}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-cream bg-coral px-5 text-sm font-bold text-cream transition-colors hover:bg-coral-deep"
            >
              {c.gamesCta.button} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="rounded-3xl border-2 border-ink/25 bg-card p-6 sm:p-8">
            <UserRound className="h-8 w-8 text-coral-deep" aria-hidden />
            <h2 className="mt-4 font-display text-2xl font-semibold">{c.account.text}</h2>
            <Link
              to="/mi-cuenta"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-ink bg-card px-5 text-sm font-bold transition-colors hover:bg-cream-deep"
            >
              {c.account.button} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="pb-16 md:pb-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl sm:text-4xl font-display font-semibold leading-tight">{c.faq.title}</h2>
          <ul className="mt-6 space-y-3">
            {c.faq.items.map((item, i) => {
              const open = faqOpen === i;
              return (
                <li key={item.q} className="rounded-2xl border-2 border-ink/20 bg-card">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setFaqOpen(open ? null : i)}
                    className="flex min-h-14 w-full items-center justify-between gap-4 px-5 py-3 text-left font-semibold"
                  >
                    <span>{item.q}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
                  </button>
                  {open && <p className="px-5 pb-5 leading-relaxed text-foreground/80">{item.a}</p>}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </SiteLayout>
  );
}
