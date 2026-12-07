import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { solidarioDonate, solidarioPublic } from "@/lib/solidario.functions";
import { describeRules, euros, parseAmount, ticketsFor } from "@/lib/solidario";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { CalendarDays, Gift, HeartHandshake, MapPin, Ticket, Trophy } from "lucide-react";

export const Route = createFileRoute("/solidario/$slug")({
  loader: async ({ params }) => {
    const data = await solidarioPublic({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return { meta: [{ title: "No disponible · KLEFF" }, { name: "robots", content: "noindex" }] };
    const e = loaderData.event;
    const title = `${e.title} · Rifa solidaria de KLEFF`;
    const description = (e.description || "Haz tu aportación y consigue números para la rifa solidaria de KLEFF.").replace(/\s+/g, " ").slice(0, 155);
    const image = e.cover_url?.startsWith("https://") ? [{ property: "og:image", content: e.cover_url }, { name: "twitter:image", content: e.cover_url }] : [];
    return {
      meta: [
        { title }, { name: "description", content: description },
        { property: "og:title", content: title }, { property: "og:description", content: description },
        { property: "og:type", content: "website" }, { property: "og:url", content: `https://kleff.es/solidario/${params.slug}` },
        { name: "twitter:card", content: image.length ? "summary_large_image" : "summary" }, ...image,
      ],
      links: [{ rel: "canonical", href: `https://kleff.es/solidario/${params.slug}` }],
    };
  },
  notFoundComponent: () => (
    <SiteLayout><div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="font-display text-3xl">Este evento solidario no existe</h1><p className="mt-3 text-muted-foreground">Puede que el enlace haya cambiado o que aún no esté publicado.</p></div></SiteLayout>
  ),
  component: SolidarioPage,
});

const fmtDate = (d: string) => new Date(d).toLocaleString("es-ES", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Madrid" });

function SolidarioPage() {
  const { event: e, prizes, resultsPublished } = Route.useLoaderData();
  const { slug } = Route.useParams();
  const donate = useServerFn(solidarioDonate);
  const [f, setF] = useState({ nickname: "", email: "", amount: "", repeat: false, consent: false });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ nickname: string; amount: number } | null>(null);
  const amount = parseAmount(f.amount);
  const tickets = amount ? ticketsFor(amount, e) : 0;

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError("");
    if (!amount) { setError("Escribe un importe en euros."); return; }
    setSending(true);
    try {
      await donate({ data: { slug, nickname: f.nickname, email: f.email, amount, repeat: f.repeat, consent: f.consent as true } });
      setDone({ nickname: f.nickname.trim(), amount });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (x) { setError((x as Error).message); } finally { setSending(false); }
  };

  const paymentBox = (
    <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
      <div className="mb-1 font-medium">Cómo hacer el abono</div>
      <p className="whitespace-pre-line text-muted-foreground">{e.payment_info || "Por Bizum o transferencia."}</p>
      <p className="mt-2">Indica tu pseudónimo en el concepto, igual que en el formulario{done ? <>: <strong>{done.nickname}</strong></> : "."}</p>
    </div>
  );

  return (
    <SiteLayout>
      <article className="mx-auto max-w-2xl space-y-6 px-4 py-8 md:py-12">
        {e.cover_url && <img src={e.cover_url} alt="" width={1280} height={720} fetchPriority="high" className="aspect-video w-full rounded-2xl border object-cover" />}
        <header className="space-y-3">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-primary"><HeartHandshake className="h-3.5 w-3.5" />Evento solidario</p>
          <h1 className="font-display text-3xl md:text-4xl">{e.title}</h1>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            {e.event_date && <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" />{fmtDate(e.event_date)}</span>}
            {e.location && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" />{e.location}</span>}
          </div>
        </header>

        {done ? (
          <section className="space-y-4 rounded-2xl border bg-card p-5">
            <h2 className="font-display text-2xl">¡Gracias, {done.nickname}!</h2>
            <p>Hemos anotado tu aportación de <strong>{euros(done.amount)}</strong>. Solo falta el abono: cuando lo validemos te enviaremos por correo tus números para la rifa.</p>
            {paymentBox}
            <p className="text-sm text-muted-foreground">Te hemos enviado estas mismas instrucciones por correo.</p>
            <div className="flex flex-wrap gap-2">
              <Button asChild><Link to="/solidario/$slug/premios" params={{ slug }}><Gift className="mr-1.5 h-4 w-4" />Ver los premios</Link></Button>
              <Button variant="outline" onClick={() => { setDone(null); setF({ ...f, amount: "", repeat: true, consent: false }); }}>Hacer otra aportación</Button>
            </div>
          </section>
        ) : (
          <>
            {e.description && <section className="rounded-2xl border bg-card p-5"><p className="whitespace-pre-line leading-relaxed">{e.description}</p></section>}

            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-5">
              <div className="flex items-start gap-3">
                <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div><div className="font-medium">Rifa solidaria</div><div className="text-sm text-muted-foreground">{describeRules(e)}</div></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm"><Link to="/solidario/$slug/premios" params={{ slug }}><Gift className="mr-1.5 h-4 w-4" />{prizes.length ? `Ver los ${prizes.length} premios` : "Premios"}</Link></Button>
                {resultsPublished && <Button asChild size="sm"><Link to="/solidario/$slug/premios" params={{ slug }}><Trophy className="mr-1.5 h-4 w-4" />Números premiados</Link></Button>}
              </div>
            </section>

            {e.status !== "open" ? (
              <section className="rounded-2xl border bg-muted p-5 text-center"><p className="font-medium">Las aportaciones para este evento están cerradas.</p><p className="mt-1 text-sm text-muted-foreground">¡Gracias a todas las personas que habéis participado!</p></section>
            ) : (
              <form onSubmit={submit} className="space-y-4 rounded-2xl border bg-card p-5">
                <h2 className="font-display text-2xl">Haz tu aportación</h2>
                <div className="space-y-1.5"><Label htmlFor="sol-nick">Pseudónimo</Label><Input id="sol-nick" required minLength={2} maxLength={40} value={f.nickname} onChange={(x) => setF({ ...f, nickname: x.target.value })} placeholder="Como quieres aparecer en la rifa" autoComplete="nickname" /></div>
                <div className="space-y-1.5"><Label htmlFor="sol-email">Correo electrónico</Label><Input id="sol-email" type="email" required maxLength={200} value={f.email} onChange={(x) => setF({ ...f, email: x.target.value })} placeholder="Aquí recibirás tus números" autoComplete="email" /></div>
                <div className="space-y-1.5">
                  <Label htmlFor="sol-amount">Importe (€)</Label>
                  <Input id="sol-amount" required inputMode="decimal" value={f.amount} onChange={(x) => setF({ ...f, amount: x.target.value })} placeholder="10" />
                  <p className="text-sm text-muted-foreground" aria-live="polite">
                    {amount ? <>Con {euros(amount)} recibirás <strong className="text-foreground">{tickets} {tickets === 1 ? "número" : "números"}</strong>{f.repeat ? " (más lo que sume con tus aportaciones anteriores)" : ""}.</> : describeRules(e)}
                  </p>
                </div>
                <label className="flex items-start gap-3 text-sm">
                  <Checkbox className="mt-0.5" checked={f.repeat} onCheckedChange={(v) => setF({ ...f, repeat: v === true })} />
                  <span>Ya he hecho antes una aportación para este evento{f.repeat && <span className="mt-1 block text-muted-foreground">Usa el mismo correo que la otra vez y tus nuevos números se sumarán a los que ya tienes.</span>}</span>
                </label>
                {paymentBox}
                <div className="rounded-xl border bg-muted/50 p-4 text-xs text-muted-foreground"><div className="mb-1 font-medium text-foreground">Información legal</div><p className="whitespace-pre-line">{e.legal_info}</p></div>
                <label className="flex items-start gap-3 text-sm"><Checkbox className="mt-0.5" checked={f.consent} onCheckedChange={(v) => setF({ ...f, consent: v === true })} /><span>He leído y acepto la información legal.</span></label>
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Button type="submit" size="lg" className="w-full" disabled={sending || !f.consent}>{sending ? "Enviando…" : "Enviar mi aportación"}</Button>
              </form>
            )}
          </>
        )}
      </article>
    </SiteLayout>
  );
}
