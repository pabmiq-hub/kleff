import { createFileRoute } from "@tanstack/react-router";
import { SolidarioNotFound, solidarioLoader } from "@/components/solidario/SolidarioPages";
import { SolidarioLookupPage, solidarioLookupHead } from "@/components/solidario/SolidarioLookup";

export const Route = createFileRoute("/solidario/$slug_/consulta")({
  loader: solidarioLoader("es"),
  head: solidarioLookupHead("es"),
  notFoundComponent: () => <SolidarioNotFound lang="es" page />,
  component: Page,
});

function Page() {
  return <SolidarioLookupPage lang="es" slug={Route.useParams().slug} data={Route.useLoaderData()} />;
}
