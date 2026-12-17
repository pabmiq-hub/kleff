import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowRight,
  CheckCircle2,
  Dices,
  ExternalLink,
  Gift,
  Lightbulb,
  MessageCircle,
  Sparkles,
  Store,
  Ticket,
  Users,
  Vote,
} from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useI18n } from "@/i18n/I18nProvider";
import type { Locale } from "@/i18n/config";
import { formatDiscountPercent, type PartnerDiscount } from "@/lib/membership";
import { submitMembershipApplication } from "@/lib/membership.functions";
import { becomeMemberCopy } from "./becomeMemberCopy";
import { KleffDieIllustration } from "./KleffDieIllustration";

export function BecomeMemberPage({
  partners,
  localeOverride,
}: {
  partners: PartnerDiscount[];
  localeOverride?: Locale;
}) {
  const { locale: detectedLocale, href } = useI18n();
  const locale = localeOverride ?? detectedLocale;
  const c = becomeMemberCopy[locale];
  const submitFn = useServerFn(submitMembershipApplication);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultStatus, setResultStatus] = useState<
    "submitted" | "already_pending" | "already_member" | null
  >(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2 || !email.includes("@")) {
      setError(c.form.errRequired);
      return;
    }
    if (!privacyAccepted) {
      setError(c.form.errPrivacy);
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitFn({
        data: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          notes: notes.trim(),
          locale,
          website,
        },
      });
      setResultStatus(res.status);
    } catch (err) {
      setError(err instanceof Error ? err.message : c.form.errGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream text-ink flex flex-col">
      <SiteHeader />

      <main className="flex-1 pt-24 md:pt-28">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 md:py-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <p className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-coral-deep shadow-tactile-sm">
                {c.eyebrow}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06] text-ink">
                {c.title}
              </h1>
              <p className="text-lg sm:text-xl text-ink/75 leading-relaxed max-w-2xl">
                {c.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#solicitar-alta"
                  className="inline-flex items-center gap-2 rounded-xl bg-coral text-cream border-2 border-ink px-6 py-3.5 text-base font-bold shadow-tactile-sm hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
                >
                  {c.heroCta}
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative rounded-3xl border-2 border-ink bg-white p-7 sm:p-8 shadow-tactile">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-6xl font-bold text-ink">{c.feeAmount}</span>
                      <span className="text-lg font-semibold text-ink/60">{c.feePeriod}</span>
                    </div>
                    <p className="mt-3 inline-block rounded-lg bg-coral/12 px-3 py-1.5 text-sm font-semibold text-coral-deep">
                      {c.feeNote}
                    </p>
                  </div>
                  <KleffDieIllustration className="w-20 h-20 sm:w-24 sm:h-24 shrink-0" />
                </div>
                <ul className="mt-6 pt-5 border-t-2 border-ink/10 space-y-2.5 text-sm text-ink/80">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-coral shrink-0" />
                    <span>{c.groups.savings.partnersTitle}</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-coral shrink-0" />
                    <span>{c.groups.savings.estacioTitle}</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-coral shrink-0" />
                    <span>{c.groups.games.rentalsTitle} · {c.groups.games.rafflesTitle}</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-coral shrink-0" />
                    <span>{c.groups.community.whatsappTitle}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Grouped Benefits */}
        <section className="border-t-2 border-ink/10 bg-cream-deep/40 py-14 md:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink">
                {c.benefitsHeading}
              </h2>
              <p className="mt-2 text-base sm:text-lg text-ink/70">{c.benefitsIntro}</p>
            </div>

            {/* 1. Ahorro y descuentos */}
            <div className="space-y-4">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-ink flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-coral text-cream border-2 border-ink text-sm font-bold">
                  1
                </span>
                {c.groups.savings.title}
              </h3>
              <div className="grid gap-5 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-2xl border-2 border-ink bg-white p-6 shadow-tactile-sm space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-coral/15 text-coral-deep">
                      <Store className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-display text-xl font-bold text-ink">
                        {c.groups.savings.partnersTitle}
                      </h4>
                      <p className="mt-1 text-sm text-ink/75">{c.groups.savings.partnersDesc}</p>
                    </div>
                  </div>

                  {partners.length > 0 ? (
                    <div className="grid gap-3 sm:grid-cols-2 pt-1">
                      {partners.map((p) => {
                        const cardBody = (
                          <div className="flex items-center justify-between gap-3 rounded-xl border border-ink/15 bg-cream/60 p-3 hover:border-coral/60 transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                              {p.logo_url ? (
                                <img
                                  src={p.logo_url}
                                  alt={p.nombre}
                                  loading="lazy"
                                  className="h-10 w-14 shrink-0 rounded-lg bg-white object-contain p-1 border border-ink/10"
                                />
                              ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white border border-ink/10 text-ink/50">
                                  <Store className="h-4 w-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-semibold text-sm text-ink truncate flex items-center gap-1">
                                  {p.nombre}
                                  {p.web_url && <ExternalLink className="h-3 w-3 text-ink/40 shrink-0" />}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 rounded-full bg-coral text-cream px-2.5 py-1 text-xs font-bold">
                              -{formatDiscountPercent(p.descuento_porcentaje, locale)}
                            </span>
                          </div>
                        );
                        return p.web_url ? (
                          <a
                            key={p.id}
                            href={p.web_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block"
                          >
                            {cardBody}
                          </a>
                        ) : (
                          <div key={p.id}>{cardBody}</div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-dashed border-ink/20 bg-cream/50 px-4 py-3 text-sm text-ink/70">
                      {c.groups.savings.partnersEmpty}
                    </p>
                  )}
                </div>

                <div className="lg:col-span-5 rounded-2xl border-2 border-ink bg-white p-6 shadow-tactile-sm flex flex-col justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-coral/15 text-coral-deep">
                      <Ticket className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-display text-xl font-bold text-ink">
                        {c.groups.savings.estacioTitle}
                      </h4>
                      <p className="mt-2 text-sm text-ink/75 leading-relaxed">
                        {c.groups.savings.estacioDesc}
                      </p>
                    </div>
                  </div>
                  <div>
                    <span className="inline-flex items-center rounded-full border border-ink/20 bg-cream px-3 py-1 text-xs font-bold text-ink">
                      {c.groups.savings.estacioBadge}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Juegos y ludoteca */}
            <div className="space-y-4">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-ink flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-cream border-2 border-ink text-sm font-bold">
                  2
                </span>
                {c.groups.games.title}
              </h3>
              <div className="grid gap-5 md:grid-cols-2">
                <BenefitCard
                  icon={<Dices className="h-5 w-5" />}
                  title={c.groups.games.rentalsTitle}
                  description={c.groups.games.rentalsDesc}
                />
                <BenefitCard
                  icon={<Gift className="h-5 w-5" />}
                  title={c.groups.games.rafflesTitle}
                  description={c.groups.games.rafflesDesc}
                />
              </div>
            </div>

            {/* 3. Comunidad y acceso */}
            <div className="space-y-4">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-ink flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-coral text-cream border-2 border-ink text-sm font-bold">
                  3
                </span>
                {c.groups.community.title}
              </h3>
              <div className="grid gap-5 md:grid-cols-2">
                <BenefitCard
                  icon={<MessageCircle className="h-5 w-5" />}
                  title={c.groups.community.whatsappTitle}
                  description={c.groups.community.whatsappDesc}
                />
                <BenefitCard
                  icon={<Sparkles className="h-5 w-5" />}
                  title={c.groups.community.priorityTitle}
                  description={c.groups.community.priorityDesc}
                />
              </div>
            </div>

            {/* 4. Voz y voto en el club */}
            <div className="space-y-4">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-ink flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-cream border-2 border-ink text-sm font-bold">
                  4
                </span>
                {c.groups.voice.title}
              </h3>
              <div className="grid gap-5 md:grid-cols-2">
                <BenefitCard
                  icon={<Vote className="h-5 w-5" />}
                  title={c.groups.voice.libraryTitle}
                  description={c.groups.voice.libraryDesc}
                />
                <BenefitCard
                  icon={<Lightbulb className="h-5 w-5" />}
                  title={c.groups.voice.activitiesTitle}
                  description={c.groups.voice.activitiesDesc}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Application form */}
        <section id="solicitar-alta" className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-6">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink">
                {c.form.heading}
              </h2>
              <p className="text-base text-ink/75 leading-relaxed">{c.form.intro}</p>

              <div className="rounded-2xl border-2 border-ink bg-white p-5 shadow-tactile-sm">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-bold text-ink">{c.feeAmount}</span>
                  <span className="text-sm font-semibold text-ink/60">{c.feePeriod}</span>
                </div>
                <p className="mt-1 text-sm font-medium text-coral-deep">{c.feeNote}</p>
              </div>

              <ol className="space-y-3 text-sm text-ink/80">
                {c.form.steps.map((step, i) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-cream text-xs font-bold">
                      {i + 1}
                    </span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-3xl border-2 border-ink bg-white p-6 sm:p-8 shadow-tactile">
                {resultStatus === "submitted" ? (
                  <div className="space-y-4 py-4">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <h3 className="font-display text-2xl font-bold text-ink">
                      {c.form.submittedTitle}
                    </h3>
                    <p className="text-base text-ink/75 leading-relaxed">{c.form.submittedDesc}</p>
                  </div>
                ) : resultStatus === "already_pending" ? (
                  <div className="space-y-4 py-4">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                      <Users className="h-6 w-6" />
                    </div>
                    <h3 className="font-display text-2xl font-bold text-ink">
                      {c.form.pendingTitle}
                    </h3>
                    <p className="text-base text-ink/75 leading-relaxed">{c.form.pendingDesc}</p>
                  </div>
                ) : resultStatus === "already_member" ? (
                  <div className="space-y-4 py-4">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-coral/15 text-coral-deep">
                      <Users className="h-6 w-6" />
                    </div>
                    <h3 className="font-display text-2xl font-bold text-ink">
                      {c.form.alreadyMemberTitle}
                    </h3>
                    <p className="text-base text-ink/75 leading-relaxed">
                      {c.form.alreadyMemberDesc}
                    </p>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 rounded-xl bg-coral text-cream border-2 border-ink px-5 py-2.5 text-sm font-bold shadow-tactile-sm"
                    >
                      {c.form.loginLink}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    {/* Honeypot field for bots */}
                    <div className="hidden" aria-hidden="true">
                      <Label htmlFor="member-website">Website</Label>
                      <Input
                        id="member-website"
                        tabIndex={-1}
                        autoComplete="off"
                        value={website}
                        onChange={(e) => setWebsite(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="member-fullname">{c.form.fullNameLabel}</Label>
                      <Input
                        id="member-fullname"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={c.form.fullNamePlaceholder}
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="member-email">{c.form.emailLabel}</Label>
                        <Input
                          id="member-email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={c.form.emailPlaceholder}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="member-phone">{c.form.phoneLabel}</Label>
                        <Input
                          id="member-phone"
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder={c.form.phonePlaceholder}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="member-notes">{c.form.notesLabel}</Label>
                      <Textarea
                        id="member-notes"
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={c.form.notesPlaceholder}
                      />
                    </div>

                    <div className="flex items-start gap-2.5 pt-1">
                      <Checkbox
                        id="member-privacy"
                        checked={privacyAccepted}
                        onCheckedChange={(v) => setPrivacyAccepted(Boolean(v))}
                        className="mt-0.5"
                      />
                      <Label htmlFor="member-privacy" className="text-sm font-normal text-ink/80 leading-snug cursor-pointer">
                        {c.form.privacyBefore}
                        <Link
                          to={href("/privacy")}
                          className="underline text-coral-deep hover:text-coral font-medium"
                        >
                          {c.form.privacyLink}
                        </Link>
                        .
                      </Label>
                    </div>

                    {error && (
                      <p className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                        {error}
                      </p>
                    )}

                    <Button
                      type="submit"
                      disabled={submitting}
                      className="w-full rounded-xl bg-coral hover:bg-coral-deep text-cream border-2 border-ink py-6 text-base font-bold shadow-tactile-sm hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
                    >
                      {submitting ? c.form.submitting : c.form.submit}
                    </Button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function BenefitCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border-2 border-ink bg-white p-6 shadow-tactile-sm flex items-start gap-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-coral/15 text-coral-deep">
        {icon}
      </div>
      <div>
        <h4 className="font-display text-xl font-bold text-ink leading-snug">{title}</h4>
        <p className="mt-1.5 text-sm text-ink/75 leading-relaxed">{description}</p>
      </div>
    </div>
  );
}