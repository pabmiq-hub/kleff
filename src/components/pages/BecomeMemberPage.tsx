import { useState } from "react";
import { WhyKlefferDialog } from "@/components/pages/WhyKlefferDialog";
import { useRentalsSoon } from "@/components/site/useRentalsSoon";
import { withSoon } from "@/i18n/rentals-soon";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, CheckCircle2, ExternalLink } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { useI18n } from "@/i18n/I18nProvider";
import { localizedPath, type Locale } from "@/i18n/config";
import { formatDiscountPercent, membershipApplicationSchema, type PartnerDiscount } from "@/lib/membership";
import { submitMembershipApplication } from "@/lib/membership.functions";
import { becomeMemberCopy } from "./becomeMemberCopy";
import heroArt from "@/assets/socios/hero.svg";
import shopArt from "@/assets/socios/tiendas.svg";
import estacioArt from "@/assets/socios/estacio.svg";
import rentalArt from "@/assets/socios/alquiler.svg";
import libraryArt from "@/assets/socios/ludoteca.svg";
import raffleArt from "@/assets/socios/sorteo.svg";
import chatArt from "@/assets/socios/whatsapp.svg";
import activitiesArt from "@/assets/socios/actividades.svg";
import priorityArt from "@/assets/socios/prioritario.svg";
import shelfArt from "@/assets/socios/estanteria.svg";
import suppliesArt from "@/assets/socios/materiales.svg";
import costsArt from "@/assets/socios/gastos.svg";

const spendArt = [shelfArt, suppliesArt, costsArt];

const primaryButton =
  "inline-flex min-h-14 w-full items-center justify-center rounded-xl border-2 border-coral bg-coral px-9 text-lg font-bold text-white transition-colors hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-60 sm:w-auto";

export function BecomeMemberPage({ partners, localeOverride }: { partners: PartnerDiscount[]; localeOverride?: Locale }) {
  const { locale: detectedLocale } = useI18n();
  const locale = localeOverride ?? detectedLocale;
  const c = becomeMemberCopy[locale];
  const { savings, games, community, voice } = c.groups;
  const submitFn = useServerFn(submitMembershipApplication);
  const [submitting, setSubmitting] = useState(false);
  const [email, setEmail] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resultStatus, setResultStatus] = useState<"submitted" | "already_pending" | "already_member" | null>(null);

  const rentalsSoon = useRentalsSoon();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = membershipApplicationSchema.safeParse({ email, locale, website });
    if (!parsed.success) { setError(c.form.errRequired); return; }
    if (!accepted) { setError(c.form.errPrivacy); return; }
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
        <section className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-8 sm:px-8 md:py-14 lg:grid-cols-2">
          <div>
            <h1 className="text-balance font-display text-[2.6rem] font-black leading-[1.05] sm:text-6xl lg:text-7xl">{c.title}</h1>
            <p className="mb-7 mt-5 max-w-lg text-lg leading-relaxed">{rentalsSoon ? c.subtitleSoon : c.subtitle}</p>
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <a href="#solicitar-alta" className={primaryButton}>{c.heroCta}</a>
              <WhyKlefferDialog locale={locale} className="min-h-12 w-full rounded-2xl border-2 border-coral px-5 sm:w-auto font-display font-bold text-ink transition-colors hover:bg-coral/10" />
            </div>
          </div>
          <img src={heroArt} alt={c.heroImageAlt} width={560} height={440} className="mx-auto h-auto w-full max-w-xl" />
        </section>

        <h2 className="mx-auto max-w-6xl px-5 pt-10 font-display text-4xl font-black sm:px-8 sm:text-5xl"><span className="marker-coral">{c.benefitsHeading}</span></h2>

        <Category title={savings.title} columns="md:grid-cols-2">
          <Benefit art={shopArt} title={savings.partnersTitle} description={savings.partnersDesc}>
            {partners.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {partners.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 md:justify-center">
                    {p.logo_url && <img src={p.logo_url} alt="" width={56} height={40} loading="lazy" className="h-10 w-14 shrink-0 object-contain" />}
                    {p.web_url ? (
                      <a href={p.web_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-bold underline">{p.nombre}<ExternalLink className="h-3 w-3" /></a>
                    ) : <span className="text-sm font-bold">{p.nombre}</span>}
                    <span className="text-sm font-bold">−{formatDiscountPercent(p.descuento_porcentaje, locale)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm font-bold">{savings.partnersEmpty}</p>}
            <p className="mt-1 text-sm font-bold">{savings.partnersSoon}</p>
          </Benefit>
          <Benefit art={estacioArt} title={savings.estacioTitle} description={savings.estacioDesc} />
        </Category>

        <Category title={games.title} columns="md:grid-cols-3">
          <Benefit art={rentalArt} title={withSoon(games.rentalsTitle, locale, rentalsSoon)} description={games.rentalsDesc} />
          <Benefit art={libraryArt} title={voice.libraryTitle} description={voice.libraryDesc} />
          <Benefit art={raffleArt} title={games.rafflesTitle} description={games.rafflesDesc} />
        </Category>

        <Category title={community.title} columns="md:grid-cols-3">
          <Benefit art={chatArt} title={community.whatsappTitle} description={community.whatsappDesc} />
          <Benefit art={activitiesArt} title={voice.activitiesTitle} description={voice.activitiesDesc} />
          <Benefit art={priorityArt} title={community.priorityTitle} description={community.priorityDesc} />
        </Category>

        <section className="mx-auto max-w-6xl px-5 pt-14 sm:px-8 md:pt-20">
          <h2 className="mb-6 font-display text-4xl font-black sm:text-5xl">{c.spend.headingBefore}<span className="marker-coral">{c.spend.headingMark}</span></h2>
          <ul className="grid gap-6 rounded-2xl border border-coral/30 bg-white p-4 md:grid-cols-3 md:gap-8 md:p-8">
            {c.spend.items.map((item, i) => (
              <li key={item.title} className="grid grid-cols-[5.5rem_minmax(0,1fr)] content-start gap-x-4 md:block md:text-center">
                <img src={spendArt[i]} alt="" width={200} height={200} loading="lazy" className="h-auto w-full md:mx-auto md:max-w-36" />
                <div className="min-w-0">
                  <h3 className="mb-2 font-display text-lg font-bold leading-snug md:mt-4 md:text-xl">{item.title}</h3>
                  <p className="text-[0.95rem] leading-relaxed">{item.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-3xl px-5 py-14 sm:px-8 md:py-20">
          <h2 className="mb-3 font-display text-3xl font-black sm:text-4xl">{c.faq.heading}</h2>
          {c.faq.items.map((item) => (
            <details key={item.question} className="border-b border-coral/40">
              <summary className="cursor-pointer py-5 font-display text-lg font-bold sm:text-xl">{item.question}</summary>
              <p className="pb-5 leading-relaxed">{item.answer}</p>
            </details>
          ))}
        </section>
        <section id="solicitar-alta" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-14 sm:px-8 md:pb-20">
          <div className="grid items-center gap-8 rounded-3xl bg-coral p-6 sm:p-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:p-14">
            <div className="text-ink">
              <h2 className="text-balance font-display text-4xl font-black leading-[1.08] sm:text-5xl">{c.form.heading}</h2>
              <p className="mt-4 text-lg font-semibold leading-relaxed">{c.form.intro}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 sm:p-7">
              {resultStatus ? (
                <div role="status" className="space-y-3">
                  <CheckCircle2 className="h-8 w-8 text-coral" />
                  <h3 className="font-display text-2xl font-bold">{resultStatus === "submitted" ? c.form.submittedTitle : resultStatus === "already_pending" ? c.form.pendingTitle : c.form.alreadyMemberTitle}</h3>
                  <p>{resultStatus === "submitted" ? c.form.submittedDesc : resultStatus === "already_pending" ? c.form.pendingDesc : c.form.alreadyMemberDesc}</p>
                  {resultStatus === "already_member" && <Link to="/login" className="inline-flex items-center gap-2 font-bold underline">{c.form.loginLink}<ArrowRight className="h-4 w-4" /></Link>}
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor="member-website">Website</label>
                    <input id="member-website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="member-email" className="mb-2 block font-bold">{c.form.emailLabel}</label>
                    <input id="member-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={c.form.emailPlaceholder} aria-invalid={Boolean(error)} aria-describedby={error ? "member-error" : undefined} className="h-14 w-full rounded-xl border-2 border-coral/50 bg-white px-4 text-base focus-visible:border-coral focus-visible:outline-2 focus-visible:outline-ink" />
                  </div>
                  <label className="flex min-h-11 items-start gap-3 text-sm">
                    <input type="checkbox" required checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-coral" />
                    <span>
                      {c.form.consentBefore}
                      <a href={localizedPath("/privacy", locale)} target="_blank" rel="noopener" className="underline">{c.form.privacyLink}</a>
                      {c.form.consentBetween}
                      <a href={localizedPath("/terms", locale)} target="_blank" rel="noopener" className="underline">{c.form.termsLink}</a>.
                    </span>
                  </label>
                  {error && <p id="member-error" role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
                  <button type="submit" disabled={submitting} className={`${primaryButton} sm:w-full`}>{submitting ? c.form.submitting : c.form.submit}</button>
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

function Category({ title, columns, children }: { title: string; columns: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-6xl px-5 pt-8 sm:px-8">
      <h3 className="mb-4 font-display text-2xl font-black sm:text-3xl">{title}</h3>
      <div className={`grid gap-4 md:gap-5 ${columns}`}>{children}</div>
    </section>
  );
}

/** Mobile: drawing beside the text. From md up: centred card. */
function Benefit({ art, title, description, children }: { art: string; title: string; description: string; children?: React.ReactNode }) {
  return (
    <article className="group grid grid-cols-[5.5rem_minmax(0,1fr)] content-start gap-x-4 rounded-2xl border border-coral/30 bg-white p-4 transition-colors hover:border-coral md:block md:p-6 md:text-center">
      <img src={art} alt="" width={200} height={200} loading="lazy" className="h-auto w-full transition-transform motion-safe:group-hover:-translate-y-1.5 md:mx-auto md:max-w-48" />
      <div className="min-w-0">
        <h4 className="mb-2 font-display text-lg font-bold leading-snug md:mt-4 md:text-xl">{title}</h4>
        <p className="text-[0.95rem] leading-relaxed">{description}</p>
        {children}
      </div>
    </article>
  );
}
