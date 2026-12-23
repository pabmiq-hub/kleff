// Consulta privada de Solidario: cada persona ve solo sus números y el premio de cada uno.
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { solidarioLookup, solidarioPublic } from "@/lib/solidario.functions";
import { ticketLabel } from "@/lib/solidario";
import { solCopy, type SolLang } from "@/lib/solidario-i18n";
import { LangPicker } from "@/components/solidario/SolidarioPages";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Gift, Search, Ticket } from "lucide-react";

type Data = NonNullable<Awaited<ReturnType<typeof solidarioPublic>>>;
type Result = Awaited<ReturnType<typeof solidarioLookup>>;

export const solidarioLookupHead = (lang: SolLang) => ({ loaderData }: { loaderData?: Data }) => ({
  meta: [
    { title: loaderData ? solCopy[lang].lookupMeta(loaderData.event.title) : "No disponible · KLEFF" },
    { name: "description", content: solCopy[lang].lookupIntro },
    { name: "robots", content: "noindex" },
  ],
});

export function SolidarioLookupPage({ lang, slug, data }: { lang: SolLang; slug: string; data: Data }) {
  const t = solCopy[lang];
  const lookup = useServerFn(solidarioLookup);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Extract<Result, { status: "found" }> | null>(null);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (query.trim().length < 2) return;
    setBusy(true); setError(""); setResult(null);
    try {
      const r = await lookup({ data: { slug, query, lang } });
      if (r.status === "found") setResult(r);
      else setError(r.status === "ambiguous" ? t.lookupAmbiguous : t.lookupNone);
    } catch { setError(t.lookupError); } finally { setBusy(false); }
  };
  const won = result?.numbers.filter((n) => n.prize).length ?? 0;

  return (
    <SiteLayout>
      <article className="mx-auto max-w-xl space-y-6 px-4 py-8 md:py-12">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-primary"><Ticket className="h-3.5 w-3.5" />{t.lookupBadge}</p>
            <LangPicker lang={lang} slug={slug} lookup />
          </div>
          <p className="text-sm font-medium text-muted-foreground">{data.event.title}</p>
          <h1 className="font-display text-3xl md:text-4xl">{t.lookupTitle}</h1>
          <p className="text-muted-foreground">{t.lookupIntro}</p>
        </header>

        <form onSubmit={submit} className="space-y-3 rounded-2xl border bg-card p-5">
          <div className="space-y-1.5">
            <Label htmlFor="sol-lookup">{t.lookupLabel}</Label>
            <Input id="sol-lookup" required minLength={2} maxLength={200} value={query} onChange={(x) => setQuery(x.target.value)} autoComplete="email" autoCapitalize="none" spellCheck={false} className="h-12 text-base" />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" size="lg" className="w-full" disabled={busy}><Search className="mr-1.5 h-4 w-4" />{busy ? t.lookupBusy : t.lookupBtn}</Button>
        </form>

        {result && (
          <section aria-live="polite" aria-labelledby="sol-lookup-result" className="space-y-4">
            <div>
              <h2 id="sol-lookup-result" className="font-display text-2xl">{t.lookupOf(result.nickname)}</h2>
              {result.numbers.length > 0 && <p className="text-sm text-muted-foreground">{t.lookupSummary(result.numbers.length, won)}</p>}
            </div>
            {result.pending && <p className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">{t.lookupPending}</p>}
            {result.numbers.length === 0 && !result.pending && <p className="text-muted-foreground">{t.lookupNoNumbers}</p>}
            {won > 0 && <p className="text-sm font-medium">{t.lookupCollect}</p>}
            {result.numbers.length > 0 && (
              <ul className="space-y-2">
                {result.numbers.map((n) => (
                  <li key={n.number} className={`grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-xl border p-4 ${n.prize ? "border-primary bg-primary/10" : "bg-card"}`}>
                    <span className="font-display text-2xl tabular-nums">{ticketLabel(n.number)}</span>
                    {n.prize ? (
                      <span className="min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-primary"><Gift className="h-3.5 w-3.5" />{t.lookupWon}{n.prize.box != null && <> · {t.lookupPrizeNo(n.prize.box)}</>}</span>
                        <span className="block break-words font-medium leading-snug">{n.prize.title}</span>
                      </span>
                    ) : <span className="text-sm text-muted-foreground">{t.lookupNoPrize}</span>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </article>
    </SiteLayout>
  );
}
