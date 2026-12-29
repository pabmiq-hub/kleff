import { createFileRoute } from "@tanstack/react-router";
import { getPageContent } from "@/lib/content.functions";
import { HowItWorksPage } from "@/components/pages/HowItWorksPage";

export const Route = createFileRoute("/en/how-it-works")({
  loader: () => getPageContent({ data: { pageKey: "how", locale: "en" } }).then((pageContent) => ({ pageContent })),
  head: () => ({
    meta: [
      { title: "How it works — KLEFF" },
      {
        name: "description",
        content:
          "How KLEFF works: free activities, a drink or food order when you arrive, communities for Blood on the Clocktower, Catan, Unmatched and more. Become a member and unlock exclusive perks.",
      },
      { property: "og:title", content: "How it works — KLEFF" },
      {
        property: "og:description",
        content:
          "Come alone or with friends — the #TeamKLEFF helps you find a table. 300+ games waiting for you every week.",
      },
      { property: "og:url", content: "https://kleff.es/en/how-it-works" },
    ],
    links: [{ rel: "canonical", href: "https://kleff.es/en/how-it-works" }],
  }),
  component: HowItWorksPage,
});
