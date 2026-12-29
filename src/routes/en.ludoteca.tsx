import { createFileRoute } from "@tanstack/react-router";
import { getPageContent } from "@/lib/content.functions";
import { LudotecaPage } from "@/components/pages/LudotecaPage";

export const Route = createFileRoute("/en/ludoteca")({
  loader: () => getPageContent({ data: { pageKey: "ludoteca", locale: "en" } }).then((pageContent) => ({ pageContent })),
  head: () => ({
    meta: [
      { title: "KLEFF Library — Our board game collection" },
      {
        name: "description",
        content:
          "Browse the 700+ board games in KLEFF's library: filter by players, length, weight and mechanics. Synced with BoardGameGeek.",
      },
      { property: "og:title", content: "KLEFF Library" },
      { property: "og:description", content: "700+ games waiting for you at KLEFF Barcelona." },
      { property: "og:url", content: "https://kleff.es/en/ludoteca" },
    ],
    links: [{ rel: "canonical", href: "https://kleff.es/en/ludoteca" }],
  }),
  component: LudotecaPage,
});
