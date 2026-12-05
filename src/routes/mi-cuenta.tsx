import { createFileRoute } from "@tanstack/react-router";
import { MiCuentaPage } from "@/konektum/pages/MiCuentaPage";

const title = "Mi cuenta · KLEFF";
const description = "Entra con tu correo para ver tus eventos de KLEFF, tus conexiones y personalizar tu avatar.";

export const Route = createFileRoute("/mi-cuenta")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MiCuentaPage,
});
