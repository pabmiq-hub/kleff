import { createFileRoute } from "@tanstack/react-router";
import { getSlowFriendingHub } from "@/lib/kon-guide.functions";
import { SlowFriendingGuidePage } from "@/components/pages/SlowFriendingGuidePage";
import { guideCopy } from "@/components/pages/slowFriendingGuideCopy";

const meta = guideCopy.ca.meta;
const url = "https://kleff.es/ca/guia-slow-friending";

export const Route = createFileRoute("/ca/guia-slow-friending")({
  loader: () => getSlowFriendingHub({ data: {} }),
  head: () => ({
    meta: [
      { title: meta.guideTitle },
      { name: "description", content: meta.guideDescription },
      { property: "og:title", content: meta.guideTitle },
      { property: "og:description", content: meta.guideDescription },
      { property: "og:type", content: "article" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }],
  }),
  component: GuideRoute,
});

function GuideRoute() {
  return <SlowFriendingGuidePage hub={Route.useLoaderData()} />;
}
