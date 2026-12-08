import { createFileRoute } from "@tanstack/react-router";
import { SolidarioPrizesPage, SolidarioNotFound, solidarioPrizesHead, solidarioLoader } from "@/components/solidario/SolidarioPages";

export const Route = createFileRoute("/solidario/$slug_/premios")({
  loader: solidarioLoader("es"),
  head: solidarioPrizesHead("es"),
  notFoundComponent: () => <SolidarioNotFound lang="es" page />,
  component: Page,
});

function Page() {
  return <SolidarioPrizesPage lang="es" slug={Route.useParams().slug} data={Route.useLoaderData()} />;
}
