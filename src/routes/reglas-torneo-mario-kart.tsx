import { createFileRoute } from "@tanstack/react-router";
import { MarioKartRulesPage } from "@/components/pages/MarioKartRulesPage";
import rulesImage from "@/assets/mario-kart-share.webp.asset.json";

const title = "Reglas Torneo Mario Kart — KLEFF";
const description = "Consulta el reglamento del torneo de Mario Kart de KLEFF: copas a 100cc, grupos de 4 participantes, clasificación, repesca y desempates.";

export const Route = createFileRoute("/reglas-torneo-mario-kart")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://kleff.es/reglas-torneo-mario-kart" },
      { property: "og:image", content: `https://kleff.es${rulesImage.url}` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `https://kleff.es${rulesImage.url}` },
    ],
    links: [{ rel: "canonical", href: "https://kleff.es/reglas-torneo-mario-kart" }],
  }),
  component: MarioKartRulesPage,
});