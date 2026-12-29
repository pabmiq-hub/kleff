import { createFileRoute } from "@tanstack/react-router";
import { MontajePage } from "@/components/retos/MontajePage";
export const Route = createFileRoute("/konektum/$slug_/montaje")({
  head: () => ({ meta: [
    { title: "Montaje de juegos · KLEFF" },
    { name: "description", content: "Lista privada del equipo de KLEFF con los juegos del evento y dónde encontrarlos." },
    { property: "og:title", content: "Montaje de juegos · KLEFF" },
    { property: "og:description", content: "Lista privada del equipo de KLEFF." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" },
  ] }),
  component: Page,
});
function Page(){const {slug}=Route.useParams();return <MontajePage slug={slug} konektum/>;}
