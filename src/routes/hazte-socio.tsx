import { createFileRoute } from "@tanstack/react-router";
import { listActivePartnerDiscounts } from "@/lib/membership.functions";
import { BecomeMemberPage } from "@/components/pages/BecomeMemberPage";

export const Route = createFileRoute("/hazte-socio")({
  loader: async () => ({
    partners: await listActivePartnerDiscounts(),
  }),
  head: () => ({
    meta: [
      { title: "Hazte socio — KLEFF Barcelona" },
      {
        name: "description",
        content:
          "Sé parte del club de juegos de mesa más grande de Barcelona. Cuota anual de 25 € de fecha a fecha, descuentos en tiendas colaboradoras, alquiler de juegos, sorteos y comunidad.",
      },
      { property: "og:title", content: "Hazte socio — KLEFF Barcelona" },
      {
        property: "og:description",
        content:
          "Conviértete en kleffer por 25 €/año sin renovaciones automáticas: descuentos en tiendas, alquiler de juegos, WhatsApp privado y acceso prioritario.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://kleff.es/hazte-socio" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700;9..144,900&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap",
      },
      { rel: "canonical", href: "https://kleff.es/hazte-socio" },
      { rel: "alternate", hrefLang: "es", href: "https://kleff.es/hazte-socio" },
      { rel: "alternate", hrefLang: "ca", href: "https://kleff.es/ca/fer-se-soci" },
      { rel: "alternate", hrefLang: "en", href: "https://kleff.es/en/become-member" },
      { rel: "alternate", hrefLang: "x-default", href: "https://kleff.es/hazte-socio" },
    ],
  }),
  component: HazteSocioRoute,
});

function HazteSocioRoute() {
  const { partners } = Route.useLoaderData();
  return <BecomeMemberPage partners={partners} localeOverride="es" />;
}