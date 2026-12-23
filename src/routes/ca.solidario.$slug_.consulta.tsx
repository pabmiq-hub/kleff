import { createFileRoute } from "@tanstack/react-router";
import { SolidarioNotFound, solidarioLoader } from "@/components/solidario/SolidarioPages";
import { SolidarioLookupPage, solidarioLookupHead } from "@/components/solidario/SolidarioLookup";

export const Route = createFileRoute("/ca/solidario/$slug_/consulta")({
  loader: solidarioLoader("ca"),
  head: solidarioLookupHead("ca"),
  notFoundComponent: () => <SolidarioNotFound lang="ca" page />,
  component: Page,
});

function Page() {
  return <SolidarioLookupPage lang="ca" slug={Route.useParams().slug} data={Route.useLoaderData()} />;
}
