import { createFileRoute } from "@tanstack/react-router";
import { getSlowFriendingHub } from "@/lib/kon-guide.functions";
import { SlowFriendingGuidePage } from "@/components/pages/SlowFriendingGuidePage";
import { guideCopy } from "@/components/pages/slowFriendingGuideCopy";

const meta = guideCopy.en.meta;
const url = "https://kleff.es/en/slow-friending-guide";

export const Route = createFileRoute("/en/slow-friending-guide")({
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
