// Páginas públicas de Solidario, compartidas por las rutas en castellano, catalán e inglés:
// una sola edición y un solo bote; solo cambia el idioma de lo que se lee.
import { OptimizedImg } from "@/components/ui/optimized-img";
import { Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { solidarioDonate, solidarioPublic } from "@/lib/solidario.functions";
import { euros, parseAmount, ticketLabel, ticketsFor, totalUnits, type PaymentMethod } from "@/lib/solidario";
import { getLudoyaImageUrl } from "@/lib/ludoya-image";
import { describeRulesIn, solCopy, solDay, solPath, solTime, SOL_LANGS, type SolLang } from "@/lib/solidario-i18n";
import { RichText } from "@/components/solidario/RichText";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { CalendarDays, Gift, HeartHandshake, MapPin, PackagePlus, Ticket, Trophy } from "lucide-react";

type Data = NonNullable<Awaited<ReturnType<typeof solidarioPublic>>>;
const SITE = "https://kleff.es";
const FORM = { es: "/solidario/$slug", ca: "/ca/solidario/$slug", en: "/en/solidario/$slug" } as const;
const LOOKUP = { es: "/solidario/$slug/consulta", ca: "/ca/solidario/$slug/consulta", en: "/en/solidario/$slug/consulta" } as const;
const PRIZES = { es: "/solidario/$slug/premios", ca: "/ca/solidario/$slug/premios", en: "/en/solidario/$slug/premios" } as const;

export const solidarioLoader = (lang: SolLang) => async ({ params }: { params: { slug: string } }) => {
  const data = await solidarioPublic({ data: { slug: params.slug, lang } });
  if (!data) throw notFound();
  return data;
};

const alternates = (slug: string, prizes: boolean) => [
  ...SOL_LANGS.map((l) => ({ rel: "alternate", hrefLang: l, href: `${SITE}${solPath(l, slug, prizes)}` })),
  { rel: "alternate", hrefLang: "x-default", href: `${SITE}${solPath("es", slug, prizes)}` },
];
const unavailable = { meta: [{ title: "No disponible · KLEFF" }, { name: "robots", content: "noindex" }] };

export const solidarioHead = (lang: SolLang) => ({ loaderData, params }: { loaderData?: Data; params: { slug: string } }) => {
  if (!loaderData) return unavailable;
  const t = solCopy[lang];
  const e = loaderData.event;
  const title = `${e.title} · ${t.metaSuffix}`;
  const description = (e.description || t.metaFallback).replace(/\s+/g, " ").slice(0, 155);
  const url = `${SITE}${solPath(lang, params.slug)}`;
  const image = e.cover_url?.startsWith("https://") ? [{ property: "og:image", content: e.cover_url }, { name: "twitter:image", content: e.cover_url }] : [];
  return {
    meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { property: "og:url", content: url },
      { name: "twitter:card", content: image.length ? "summary_large_image" : "summary" }, ...image,
    ],
    links: [{ rel: "canonical", href: url }, ...alternates(params.slug, false)],
  };
};

export const solidarioPrizesHead = (lang: SolLang) => ({ loaderData, params }: { loaderData?: Data; params: { slug: string } }) => {
  if (!loaderData) return unavailable;
  const t = solCopy[lang];
  const title = t.prizesMeta(loaderData.event.title);
  const description = (loaderData.event.prizes_intro || t.prizesMetaFallback(loaderData.event.title)).replace(/\s+/g, " ").slice(0, 155);
  const url = `${SITE}${solPath(lang, params.slug, true)}`;
  return {
    meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { property: "og:url", content: url },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }, ...alternates(params.slug, true)],
  };
};

export function SolidarioNotFound({ lang, page }: { lang: SolLang; page?: boolean }) {
  const t = solCopy[lang];
  return (
    <SiteLayout>
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl">{page ? t.pageNotFound : t.notFoundTitle}</h1>
        {!page && <p className="mt-3 text-muted-foreground">{t.notFoundText}</p>}
      </div>
    </SiteLayout>
  );
}

/** Selector de idioma de la propia página: cambia de idioma sin salir de la edición. */
export function LangPicker({ lang, slug, prizes, lookup }: { lang: SolLang; slug: string; prizes?: boolean; lookup?: boolean }) {
  return (
    <nav aria-label={solCopy[lang].language} className="inline-flex gap-1 rounded-full border bg-card p-1 text-xs font-medium">
      {SOL_LANGS.map((l) => (
        <Link key={l} to={lookup ? LOOKUP[l] : prizes ? PRIZES[l] : FORM[l]} params={{ slug }} hrefLang={l} aria-current={l === lang ? "page" : undefined}
          className={`rounded-full px-3 py-1.5 uppercase ${l === lang ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>{l}</Link>
      ))}
    </nav>
  );
}

/** Entidades que han donado, con su logo: se ve igual en el formulario y en la página de premios. */
function Sponsors({ lang, sponsors }: { lang: SolLang; sponsors: Data["sponsors"] }) {
  if (!sponsors.length) return null;
  const t = solCopy[lang];
  return (
    <section aria-labelledby="sol-sponsors" className="rounded-2xl border bg-card p-5">
      <h2 id="sol-sponsors" className="font-display text-xl">{t.sponsors}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.sponsorsThanks}</p>
      <ul className="mt-4 flex flex-wrap items-stretch justify-center gap-3">
        {sponsors.map((s) => {
          const inner = s.logo_url
            ? <OptimizedImg src={s.logo_url} alt={s.name} title={s.name} width={160} height={80} widths={[160, 320]} sizes="160px" resize="contain" className="h-14 w-auto max-w-[9rem] object-contain md:h-16" />
            : <span className="px-2 text-center text-sm font-medium">{s.name}</span>;
          const box = "flex h-20 min-w-[7rem] items-center justify-center rounded-xl border bg-background px-4 md:h-24";
          return <li key={s.id}>{s.website ? <a href={s.website} target="_blank" rel="noopener noreferrer" className={`${box} transition-colors hover:border-primary`}>{inner}</a> : <div className={box}>{inner}</div>}</li>;
        })}
      </ul>
    </section>
  );
}

export function SolidarioPage({ lang, slug, data }: { lang: SolLang; slug: string; data: Data }) {
  const { event: e, prizes, resultsPublished, sponsors } = data;
  const t = solCopy[lang];
  const donate = useServerFn(solidarioDonate);
  const [f, setF] = useState<{ nickname: string; email: string; amount: string; method: PaymentMethod | ""; repeat: boolean; consent: boolean }>({ nickname: "", email: "", amount: "", method: e.payment_methods.length === 1 ? e.payment_methods[0]! : "", repeat: false, consent: false });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ nickname: string; amount: number; method: PaymentMethod } | null>(null);
  const amount = parseAmount(f.amount);
  const tickets = amount ? ticketsFor(amount, e) : 0;

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError("");
    if (!amount) { setError(t.errAmount); return; }
    const method = f.method;
    if (!method) { setError(t.errMethod); return; }
    setSending(true);
    try {
      await donate({ data: { slug, nickname: f.nickname, email: f.email, amount, method, repeat: f.repeat, consent: f.consent as true, lang } });
      setDone({ nickname: f.nickname.trim(), amount, method });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (x) { setError((x as Error).message); } finally { setSending(false); }
  };

  const paymentBox = (
    <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
      <div className="mb-1 font-medium">{t.howToPay}</div>
      <RichText text={e.payment_info || t.payFallback} className="text-muted-foreground" />
      <p className="mt-2">{(done?.method ?? f.method) === "cash" ? t.payCash : t.payConcept}{done ? <>: <strong>{done.nickname}</strong></> : "."}</p>
    </div>
  );
  const thanks = done ? t.thanksText(euros(done.amount)) : null;
  const willGet = amount ? t.willGet(euros(amount), tickets) : null;

  return (
    <SiteLayout>
      <article className="mx-auto max-w-2xl space-y-6 px-4 py-8 md:py-12">
        {e.cover_url && <OptimizedImg src={e.cover_url} alt="" width={1280} height={720} widths={[640, 960, 1280]} sizes="(min-width: 1024px) 768px, 100vw" loading="eager" fetchPriority="high" className="aspect-video w-full rounded-2xl border object-cover" />}
        <header className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-primary"><HeartHandshake className="h-3.5 w-3.5" />{t.badge}</p>
            <LangPicker lang={lang} slug={slug} />
          </div>
          <h1 className="font-display text-3xl md:text-4xl">{e.title}</h1>
          {(e.event_date || e.location) && (
            <dl className="grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2">
              {e.event_date && (
                <div className="flex items-start gap-3 bg-card p-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><CalendarDays className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <dt className="text-xs font-medium uppercase tracking-wide text-primary">{t.when}</dt>
                    <dd className="text-base font-semibold leading-snug"><time dateTime={e.event_date}>{solDay(e.event_date, lang)}</time><span className="block font-display text-xl">{t.atTime(solTime(e.event_date, lang))}</span></dd>
                  </div>
                </div>
              )}
              {e.location && (
                <div className={`flex items-start gap-3 bg-card p-4 ${e.event_date ? "" : "sm:col-span-2"}`}>
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><MapPin className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <dt className="text-xs font-medium uppercase tracking-wide text-primary">{t.where}</dt>
                    <dd className="whitespace-pre-line break-words text-base font-semibold leading-snug">{e.location}</dd>
                  </div>
                </div>
              )}
            </dl>
          )}
        </header>

        {done && thanks ? (
          <section className="space-y-4 rounded-2xl border bg-card p-5">
            <h2 className="font-display text-2xl">{t.thanks(done.nickname)}</h2>
            <p>{thanks[0]}<strong>{thanks[1]}</strong>{thanks[2]}</p>
            {paymentBox}
            <p className="text-sm text-muted-foreground">{t.mailed}</p>
            <div className="flex flex-wrap gap-2">
              <Button asChild><Link to={PRIZES[lang]} params={{ slug }}><Gift className="mr-1.5 h-4 w-4" />{t.seePrizes}</Link></Button>
              <Button variant="outline" onClick={() => { setDone(null); setF({ ...f, amount: "", repeat: true, consent: false }); }}>{t.another}</Button>
            </div>
          </section>
        ) : (
          <>
            {e.description && <section className="rounded-2xl border bg-card p-5"><RichText text={e.description} className="leading-relaxed" /></section>}

            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-5">
              <div className="flex items-start gap-3">
                <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div><div className="font-medium">{t.raffle}</div><div className="text-sm text-muted-foreground">{describeRulesIn(e, lang)}</div></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm"><Link to={PRIZES[lang]} params={{ slug }}><Gift className="mr-1.5 h-4 w-4" />{t.prizesBtn(totalUnits(prizes), e.more_prizes_coming)}</Link></Button>
                {resultsPublished && <Button asChild size="sm"><Link to={PRIZES[lang]} params={{ slug }}><Trophy className="mr-1.5 h-4 w-4" />{t.winningNumbers}</Link></Button>}
              </div>
            </section>

            {e.status !== "open" ? (
              <section className="rounded-2xl border bg-muted p-5 text-center"><p className="font-medium">{t.closed}</p><p className="mt-1 text-sm text-muted-foreground">{t.closedThanks}</p></section>
            ) : (
              <form onSubmit={submit} className="space-y-4 rounded-2xl border bg-card p-5">
                <h2 className="font-display text-2xl">{t.formTitle}</h2>
                <div className="space-y-1.5"><Label htmlFor="sol-nick">{t.nickname}</Label><Input id="sol-nick" required minLength={2} maxLength={40} value={f.nickname} onChange={(x) => setF({ ...f, nickname: x.target.value })} placeholder={t.nicknamePh} autoComplete="nickname" /></div>
                <div className="space-y-1.5"><Label htmlFor="sol-email">{t.email}</Label><Input id="sol-email" type="email" required maxLength={200} value={f.email} onChange={(x) => setF({ ...f, email: x.target.value })} placeholder={t.emailPh} autoComplete="email" /></div>
                <div className="space-y-1.5">
                  <Label htmlFor="sol-amount">{t.amount}</Label>
                  <Input id="sol-amount" required inputMode="decimal" value={f.amount} onChange={(x) => setF({ ...f, amount: x.target.value })} placeholder="10" />
                  <p className="text-sm text-muted-foreground" aria-live="polite">
                    {willGet ? <>{willGet[0]}<strong className="text-foreground">{willGet[1]}</strong>{f.repeat ? t.plusPrevious : ""}.</> : describeRulesIn(e, lang)}
                  </p>
                </div>
                <fieldset className="space-y-1.5">
                  <legend className="text-sm font-medium leading-none">{t.method}</legend>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-2 pt-1.5">
                    {e.payment_methods.map((m) => (
                      <label key={m} className={`flex cursor-pointer items-center justify-center rounded-lg border px-2 py-3 text-center text-sm font-medium focus-within:ring-2 focus-within:ring-ring ${f.method === m ? "border-primary bg-primary/10 text-primary" : "bg-background hover:bg-muted"}`}>
                        <input type="radio" name="sol-method" value={m} required className="sr-only" checked={f.method === m} onChange={() => setF({ ...f, method: m })} />
                        {t.methods[m]}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="flex items-start gap-3 text-sm">
                  <Checkbox className="mt-0.5" checked={f.repeat} onCheckedChange={(v) => setF({ ...f, repeat: v === true })} />
                  <span>{t.repeat}{f.repeat && <span className="mt-1 block text-muted-foreground">{t.repeatHint}</span>}</span>
                </label>
                {paymentBox}
                <div className="rounded-xl border bg-muted/50 p-4 text-xs text-muted-foreground"><div className="mb-1 font-medium text-foreground">{t.legal}</div><RichText text={e.legal_info} /></div>
                <label className="flex items-start gap-3 text-sm"><Checkbox className="mt-0.5" checked={f.consent} onCheckedChange={(v) => setF({ ...f, consent: v === true })} /><span>{t.consent}</span></label>
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Button type="submit" size="lg" className="w-full" disabled={sending || !f.consent}>{sending ? t.sending : t.submit}</Button>
              </form>
            )}
          </>
        )}
        <Sponsors lang={lang} sponsors={sponsors} />
      </article>
    </SiteLayout>
  );
}

export function SolidarioPrizesPage({ lang, slug, data }: { lang: SolLang; slug: string; data: Data }) {
  const { event: e, prizes, resultsPublished, sponsors } = data;
  const t = solCopy[lang];
  return (
    <SiteLayout>
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 md:py-12">
        <header className="max-w-2xl space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-primary">{resultsPublished ? <Trophy className="h-3.5 w-3.5" /> : <Gift className="h-3.5 w-3.5" />}{resultsPublished ? t.winningNumbers : t.prizesBadge}</p>
            <LangPicker lang={lang} slug={slug} prizes />
          </div>
          <h1 className="font-display text-3xl md:text-4xl">{e.title}</h1>
          <RichText text={e.prizes_intro} className="text-muted-foreground" />
          {e.status === "open" && <Button asChild><Link to={FORM[lang]} params={{ slug }}><HeartHandshake className="mr-1.5 h-4 w-4" />{t.join}</Link></Button>}
        </header>
        {prizes.length || e.more_prizes_coming ? (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
            {prizes.map((p) => (
              <li key={p.id} className="relative flex flex-col overflow-hidden rounded-xl border bg-card">
                {p.units > 1 && <span className="absolute left-2 top-2 rounded-full bg-foreground px-2.5 py-1 text-xs font-semibold text-background shadow">{t.units(p.units)}</span>}
                {p.image_url ? <img src={getLudoyaImageUrl(p.image_url)} alt={p.title} width={600} height={600} loading="lazy" className="aspect-square w-full bg-muted object-contain" /> : <div className="flex aspect-square w-full items-center justify-center bg-muted"><Gift className="h-10 w-10 text-muted-foreground" /></div>}
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <h2 className="font-medium leading-snug">{p.title}</h2>
                  {p.donor && <p className="text-sm text-muted-foreground">{t.donatedBy} <span className="text-foreground">{p.donor}</span></p>}
                  <RichText text={p.description} className="text-sm text-muted-foreground" />
                  {p.winners.length > 0 && (
                    <ul className="mt-auto flex flex-col items-start gap-1 pt-1">
                      {p.winners.map((w) => <li key={w.number} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-2.5 py-1 text-sm font-medium text-primary-foreground"><Trophy className="h-3.5 w-3.5 shrink-0" />{ticketLabel(w.number)} · {w.nickname}</li>)}
                    </ul>
                  )}
                </div>
              </li>
            ))}
            {e.more_prizes_coming && (
              <li className="flex min-h-48 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 p-4 text-center">
                <PackagePlus className="h-9 w-9 text-primary" aria-hidden />
                <h2 className="font-display text-lg leading-snug">{t.moreTitle}</h2>
                <p className="text-sm text-muted-foreground">{t.moreText}</p>
              </li>
            )}
          </ul>
        ) : <p className="text-muted-foreground">{t.prizesSoon}</p>}
        <Sponsors lang={lang} sponsors={sponsors} />
      </div>
    </SiteLayout>
  );
}
