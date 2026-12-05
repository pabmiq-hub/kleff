import { createFileRoute } from "@tanstack/react-router";
import { getSlowFriendingHub } from "@/lib/kon-guide.functions";
import { SlowFriendingGamesPage } from "@/components/pages/SlowFriendingGamesPage";
import { guideCopy } from "@/components/pages/slowFriendingGuideCopy";

const meta = guideCopy.en.meta;
const url = "https://kleff.es/en/slow-friending-games";

export const Route = createFileRoute("/en/slow-friending-games")({
  // ?evento=<slug> shows the games of one event.
  validateSearch: (search: Record<string, unknown>): { evento?: string } => {
    const evento = typeof search["evento"] === "string" ? search["evento"].trim() : "";
    return evento ? { evento } : {};
  },
  loaderDeps: ({ search }) => ({ evento: search.evento ?? "" }),
  loader: ({ deps }) => getSlowFriendingHub({ data: { event: deps.evento } }),
  head: () => ({
    meta: [
      { title: meta.gamesTitle },
      { name: "description", content: meta.gamesDescription },
      { property: "og:title", content: meta.gamesTitle },
      { property: "og:description", content: meta.gamesDescription },
      { property: "og:type", content: "website" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }],
  }),
  component: GamesRoute,
});

function GamesRoute() {
  return <SlowFriendingGamesPage hub={Route.useLoaderData()} />;
}
