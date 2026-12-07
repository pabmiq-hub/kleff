import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { solidarioPublic } from "@/lib/solidario.functions";
import { ticketLabel } from "@/lib/solidario";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Gift, HeartHandshake, Trophy } from "lucide-react";

export const Route = createFileRoute("/solidario/$slug_/premios")({
  loader: async ({ params }) => {
    const data = await solidarioPublic({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return { meta: [{ title: "No disponible · KLEFF" }, { name: "robots", content: "noindex" }] };
    const title = `Premios de ${loaderData.event.title} · KLEFF`;
    const description = (loaderData.event.prizes_intro || `Juegos y regalos donados para la rifa solidaria ${loaderData.event.title}.`).replace(/\s+/g, " ").slice(0, 155);
    return {
      meta: [
        { title }, { name: "description", content: description },
        { property: "og:title", content: title }, { property: "og:description", content: description },
        { property: "og:type", content: "website" }, { property: "og:url", content: `https://kleff.es/solidario/${params.slug}/premios` },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: `https://kleff.es/solidario/${params.slug}/premios` }],
    };
  },
  notFoundComponent: () => (
    <SiteLayout><div className="mx-auto max-w-xl px-4 py-24 text-center"><h1 className="font-display text-3xl">Esta página no existe</h1></div></SiteLayout>
  ),
  component: PrizesPage,
});

function PrizesPage() {
  const { event: e, prizes, resultsPublished } = Route.useLoaderData();
  const { slug } = Route.useParams();
  return (
    <SiteLayout>
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 md:py-12">
        <header className="max-w-2xl space-y-3">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-primary">{resultsPublished ? <Trophy className="h-3.5 w-3.5" /> : <Gift className="h-3.5 w-3.5" />}{resultsPublished ? "Números premiados" : "Premios de la rifa"}</p>
          <h1 className="font-display text-3xl md:text-4xl">{e.title}</h1>
          {e.prizes_intro && <p className="whitespace-pre-line text-muted-foreground">{e.prizes_intro}</p>}
          {e.status === "open" && <Button asChild><Link to="/solidario/$slug" params={{ slug }}><HeartHandshake className="mr-1.5 h-4 w-4" />Quiero participar</Link></Button>}
        </header>
        {prizes.length ? (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
            {prizes.map((p) => (
              <li key={p.id} className="flex flex-col overflow-hidden rounded-xl border bg-card">
                {p.image_url ? <img src={p.image_url} alt={p.title} width={600} height={600} loading="lazy" className="aspect-square w-full object-cover" /> : <div className="flex aspect-square w-full items-center justify-center bg-muted"><Gift className="h-10 w-10 text-muted-foreground" /></div>}
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <h2 className="font-medium leading-snug">{p.title}</h2>
                  {p.donor && <p className="text-sm text-muted-foreground">Donado por <span className="text-foreground">{p.donor}</span></p>}
                  {p.description && <p className="whitespace-pre-line text-sm text-muted-foreground">{p.description}</p>}
                  {p.winner && <p className="mt-auto inline-flex items-center gap-1.5 self-start rounded-full bg-primary px-2.5 py-1 text-sm font-medium text-primary-foreground"><Trophy className="h-3.5 w-3.5" />{ticketLabel(p.winner.number)} · {p.winner.nickname}</p>}
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted-foreground">Muy pronto publicaremos aquí los premios.</p>}
      </div>
    </SiteLayout>
  );
}
