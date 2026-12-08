import { createFileRoute } from "@tanstack/react-router";
import { SolidarioPrizesPage, SolidarioNotFound, solidarioPrizesHead, solidarioLoader } from "@/components/solidario/SolidarioPages";

export const Route = createFileRoute("/en/solidario/$slug_/premios")({
  loader: solidarioLoader("en"),
  head: solidarioPrizesHead("en"),
  notFoundComponent: () => <SolidarioNotFound lang="en" page />,
  component: Page,
});

function Page() {
  return <SolidarioPrizesPage lang="en" slug={Route.useParams().slug} data={Route.useLoaderData()} />;
}
