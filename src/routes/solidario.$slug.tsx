import { createFileRoute } from "@tanstack/react-router";
import { SolidarioPage, SolidarioNotFound, solidarioHead, solidarioLoader } from "@/components/solidario/SolidarioPages";

export const Route = createFileRoute("/solidario/$slug")({
  loader: solidarioLoader("es"),
  head: solidarioHead("es"),
  notFoundComponent: () => <SolidarioNotFound lang="es" />,
  component: Page,
});

function Page() {
  return <SolidarioPage lang="es" slug={Route.useParams().slug} data={Route.useLoaderData()} />;
}
