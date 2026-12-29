import { createFileRoute } from "@tanstack/react-router";
import { listActivePartnerDiscounts } from "@/lib/membership.functions";
import { BecomeMemberPage } from "@/components/pages/BecomeMemberPage";

export const Route = createFileRoute("/ca/fer-se-soci")({
  loader: async () => ({
    partners: await listActivePartnerDiscounts(),
  }),
  head: () => ({
    meta: [
      { title: "Fes-te soci — KLEFF Barcelona" },
      {
        name: "description",
        content:
          "Forma part del club de jocs de taula més gran de Barcelona. Quota anual de 25 € de data a data, descomptes en botigues col·laboradores, lloguer de jocs, sortejos i comunitat.",
      },
      { property: "og:title", content: "Fes-te soci — KLEFF Barcelona" },
      {
        property: "og:description",
        content:
          "Converteix-te en kleffer per 25 €/any sense renovacions automàtiques: descomptes en botigues, lloguer de jocs, WhatsApp privat i accés prioritari.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://kleff.es/ca/fer-se-soci" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700;9..144,900&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap",
      },
      { rel: "canonical", href: "https://kleff.es/ca/fer-se-soci" },
      { rel: "alternate", hrefLang: "es", href: "https://kleff.es/hazte-socio" },
      { rel: "alternate", hrefLang: "ca", href: "https://kleff.es/ca/fer-se-soci" },
      { rel: "alternate", hrefLang: "en", href: "https://kleff.es/en/become-member" },
      { rel: "alternate", hrefLang: "x-default", href: "https://kleff.es/hazte-socio" },
    ],
  }),
  component: FerSeSociRoute,
});

function FerSeSociRoute() {
  const { partners } = Route.useLoaderData();
  return <BecomeMemberPage partners={partners} localeOverride="ca" />;
}