import { createFileRoute } from "@tanstack/react-router";
import { SolidarioPrizesPage, SolidarioNotFound, solidarioPrizesHead, solidarioLoader } from "@/components/solidario/SolidarioPages";

export const Route = createFileRoute("/ca/solidario/$slug_/premios")({
  loader: solidarioLoader("ca"),
  head: solidarioPrizesHead("ca"),
  notFoundComponent: () => <SolidarioNotFound lang="ca" page />,
  component: Page,
});

function Page() {
  return <SolidarioPrizesPage lang="ca" slug={Route.useParams().slug} data={Route.useLoaderData()} />;
}
