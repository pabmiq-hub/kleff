import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CheckCircle2, Dices, ExternalLink, Gift, Lightbulb, MessageCircle, Store, Ticket, Vote } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/i18n/I18nProvider";
import type { Locale } from "@/i18n/config";
import { formatDiscountPercent, membershipApplicationSchema, type PartnerDiscount } from "@/lib/membership";
import { submitMembershipApplication } from "@/lib/membership.functions";
import { becomeMemberCopy } from "./becomeMemberCopy";
import { KleffDieIllustration } from "./KleffDieIllustration";

export function BecomeMemberPage({ partners, localeOverride }: { partners: PartnerDiscount[]; localeOverride?: Locale }) {
  const { locale: detectedLocale, href } = useI18n();
  const locale = localeOverride ?? detectedLocale;
  const c = becomeMemberCopy[locale];
  const submitFn = useServerFn(submitMembershipApplication);
  const [submitting, setSubmitting] = useState(false);
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resultStatus, setResultStatus] = useState<"submitted" | "already_pending" | "already_member" | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = membershipApplicationSchema.safeParse({ email, locale, website });
    if (!parsed.success) { setError(c.form.errRequired); return; }
    setSubmitting(true);
    try {
      const res = await submitFn({ data: parsed.data });
      setResultStatus(res.status);
    } catch (err) { setError(err instanceof Error ? err.message : c.form.errGeneric); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="min-h-screen bg-cream text-ink flex flex-col">
      <SiteHeader />
      <main className="flex-1 pt-24 md:pt-28">
        <section className="mx-auto max-w-6xl px-5 sm:px-8 py-12 md:py-20">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-center">
            <div className="space-y-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-coral-deep">{c.eyebrow}</p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.12]">{c.title}</h1>
              <p className="max-w-xl text-lg text-ink/70 leading-relaxed">{c.subtitle}</p>
              <a href="#solicitar-alta" className="inline-flex items-center gap-3 rounded-lg bg-coral px-6 py-3.5 font-bold text-ink transition-colors hover:bg-coral/80">
                {c.heroCta}<ArrowRight className="h-4 w-4" />
              </a>
            </div>
            <div className="relative rounded-2xl border border-ink/15 bg-white/70 p-8 sm:p-10">
              <KleffDieIllustration className="mx-auto mb-6 h-28 w-28" />
              <div className="flex justify-center items-baseline gap-2">
                <span className="font-display text-6xl font-bold">{c.feeAmount}</span>
                <span className="text-lg text-ink/65">{c.feePeriod}</span>
              </div>
              <p className="mt-4 text-center text-sm leading-relaxed text-ink/70">{c.feeNote}</p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 sm:px-8 pb-12 md:pb-20">
          <div className="border-t border-ink/20 pt-10 mb-10">
            <h2 className="font-display text-3xl sm:text-4xl font-bold">{c.benefitsHeading}</h2>
            <p className="mt-3 text-ink/65">{c.benefitsIntro}</p>
          </div>
          <div className="space-y-10">
            <BenefitRow number="01" title={c.groups.savings.title}>
              <div className="rounded-xl border border-ink/10 bg-white/60 p-5 sm:p-6">
                <BenefitHeading icon={<Store className="h-5 w-5" />} title={c.groups.savings.partnersTitle} description={c.groups.savings.partnersDesc} />
                {partners.length > 0 ? (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {partners.map((p) => {
                      const body = <>
                        {p.logo_url ? <img src={p.logo_url} alt={p.nombre} width={56} height={40} loading="lazy" className="h-10 w-14 shrink-0 object-contain" /> : <Store className="h-6 w-6 shrink-0 text-ink/50" />}
                        <span className="min-w-0 flex-1 text-sm font-semibold break-words">{p.nombre}</span>
                        <span className="shrink-0 text-sm font-bold text-coral-deep">−{formatDiscountPercent(p.descuento_porcentaje, locale)}</span>
                        {p.web_url && <ExternalLink className="h-3 w-3 shrink-0" />}
                      </>;
                      return p.web_url ? <a key={p.id} href={p.web_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg border border-ink/10 bg-cream/50 p-3">{body}</a> : <div key={p.id} className="flex items-center gap-3 rounded-lg border border-ink/10 bg-cream/50 p-3">{body}</div>;
                    })}
                  </div>
                ) : <p className="mt-4 text-sm text-ink/65">{c.groups.savings.partnersEmpty}</p>}
              </div>
              <BenefitCard icon={<Ticket className="h-5 w-5" />} title={c.groups.savings.estacioTitle} description={c.groups.savings.estacioDesc}>
                <span className="mt-4 inline-block rounded-md bg-coral/15 px-3 py-1.5 text-sm font-bold text-coral-deep">{c.groups.savings.estacioBadge}</span>
              </BenefitCard>
            </BenefitRow>
            <BenefitRow number="02" title={c.groups.games.title}>
              <BenefitCard icon={<Dices className="h-5 w-5" />} title={c.groups.games.rentalsTitle} description={c.groups.games.rentalsDesc} />
              <BenefitCard icon={<Vote className="h-5 w-5" />} title={c.groups.voice.libraryTitle} description={c.groups.voice.libraryDesc} />
              <BenefitCard icon={<Gift className="h-5 w-5" />} title={c.groups.games.rafflesTitle} description={c.groups.games.rafflesDesc} />
            </BenefitRow>
            <BenefitRow number="03" title={c.groups.community.title}>
              <BenefitCard icon={<MessageCircle className="h-5 w-5" />} title={c.groups.community.whatsappTitle} description={c.groups.community.whatsappDesc} />
              <BenefitCard icon={<Lightbulb className="h-5 w-5" />} title={c.groups.voice.activitiesTitle} description={c.groups.voice.activitiesDesc} />
              <BenefitCard icon={<Ticket className="h-5 w-5" />} title={c.groups.community.priorityTitle} description={c.groups.community.priorityDesc} />
            </BenefitRow>
          </div>
        </section>

        <section id="solicitar-alta" className="scroll-mt-24 bg-coral/25 border-y border-coral/30">
          <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12 md:py-16">
            <h2 className="font-display text-3xl sm:text-4xl font-bold">{c.form.heading}</h2>
            <p className="mt-3 max-w-2xl text-ink/75 leading-relaxed">{c.form.intro}</p>
            <ol className="my-8 grid gap-5 md:grid-cols-3">
              {c.form.steps.map((step, i) => <li key={step} className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-cream text-sm font-bold">{i + 1}</span>
                <span className="pt-1 text-sm font-semibold leading-relaxed">{step}</span>
              </li>)}
            </ol>
            <div className="rounded-xl border border-ink/10 bg-white/80 p-6 sm:p-8">
              {resultStatus ? (
                <div role="status" className="space-y-3">
                  <CheckCircle2 className="h-8 w-8 text-coral-deep" />
                  <h3 className="font-display text-2xl font-bold">{resultStatus === "submitted" ? c.form.submittedTitle : resultStatus === "already_pending" ? c.form.pendingTitle : c.form.alreadyMemberTitle}</h3>
                  <p className="text-ink/75">{resultStatus === "submitted" ? c.form.submittedDesc : resultStatus === "already_pending" ? c.form.pendingDesc : c.form.alreadyMemberDesc}</p>
                  {resultStatus === "already_member" && <Link to="/login" className="inline-flex items-center gap-2 font-bold underline">{c.form.loginLink}<ArrowRight className="h-4 w-4" /></Link>}
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div className="hidden" aria-hidden="true">
                    <Label htmlFor="member-website">Website</Label>
                    <Input id="member-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                  </div>
                  <Label htmlFor="member-email">{c.form.emailLabel}</Label>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <Input id="member-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={c.form.emailPlaceholder} className="h-12 flex-1 min-w-0 bg-white" aria-invalid={Boolean(error)} aria-describedby={error ? "member-error" : "member-privacy"} />
                    <Button type="submit" disabled={submitting} className="h-12 shrink-0 rounded-lg bg-ink px-6 text-cream hover:bg-ink/85">{submitting ? c.form.submitting : c.form.submit}<ArrowRight className="ml-2 h-4 w-4" /></Button>
                  </div>
                  <p id="member-privacy" className="text-xs text-ink/65">{c.form.privacyBefore}<Link to={href("/privacy")} className="underline">{c.form.privacyLink}</Link>.</p>
                  {error && <p id="member-error" role="alert" className="text-sm text-destructive">{error}</p>}
                </form>
              )}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function BenefitRow({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return <div className="grid gap-5 border-t border-ink/15 pt-7 lg:grid-cols-[210px_minmax(0,1fr)]">
    <div><span className="text-xs font-bold tracking-widest text-coral-deep">{number}</span><h3 className="mt-2 font-display text-2xl font-bold leading-tight">{title}</h3></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
  </div>;
}

function BenefitHeading({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return <><div className="mb-4 text-coral-deep">{icon}</div><h4 className="font-display text-lg font-bold leading-snug">{title}</h4><p className="mt-2 text-sm text-ink/70 leading-relaxed">{description}</p></>;
}

function BenefitCard({ icon, title, description, children }: { icon: React.ReactNode; title: string; description: string; children?: React.ReactNode }) {
  return <div className="min-w-0 rounded-xl border border-ink/10 bg-white/60 p-5 sm:p-6"><BenefitHeading icon={icon} title={title} description={description} />{children}</div>;
}
