import { createFileRoute } from "@tanstack/react-router";
import { listActivePartnerDiscounts } from "@/lib/membership.functions";
import { BecomeMemberPage } from "@/components/pages/BecomeMemberPage";

export const Route = createFileRoute("/en/become-member")({
  loader: async () => ({
    partners: await listActivePartnerDiscounts(),
  }),
  head: () => ({
    meta: [
      { title: "Become a member — KLEFF Barcelona" },
      {
        name: "description",
        content:
          "Be part of Barcelona's largest board game club. €25 annual membership with no automatic renewals, partner store discounts, board game rentals, raffles and community.",
      },
      { property: "og:title", content: "Become a member — KLEFF Barcelona" },
      {
        property: "og:description",
        content:
          "Become a kleffer for €25/year: store discounts, game rentals, private WhatsApp chat and priority access to special events.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://kleff.es/en/become-member" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700;9..144,900&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap",
      },
      { rel: "canonical", href: "https://kleff.es/en/become-member" },
      { rel: "alternate", hrefLang: "es", href: "https://kleff.es/hazte-socio" },
      { rel: "alternate", hrefLang: "ca", href: "https://kleff.es/ca/fer-se-soci" },
      { rel: "alternate", hrefLang: "en", href: "https://kleff.es/en/become-member" },
      { rel: "alternate", hrefLang: "x-default", href: "https://kleff.es/hazte-socio" },
    ],
  }),
  component: BecomeMemberRoute,
});

function BecomeMemberRoute() {
  const { partners } = Route.useLoaderData();
  return <BecomeMemberPage partners={partners} localeOverride="en" />;
}