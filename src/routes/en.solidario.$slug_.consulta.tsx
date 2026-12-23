import { createFileRoute } from "@tanstack/react-router";
import { SolidarioNotFound, solidarioLoader } from "@/components/solidario/SolidarioPages";
import { SolidarioLookupPage, solidarioLookupHead } from "@/components/solidario/SolidarioLookup";

export const Route = createFileRoute("/en/solidario/$slug_/consulta")({
  loader: solidarioLoader("en"),
  head: solidarioLookupHead("en"),
  notFoundComponent: () => <SolidarioNotFound lang="en" page />,
  component: Page,
});

function Page() {
  return <SolidarioLookupPage lang="en" slug={Route.useParams().slug} data={Route.useLoaderData()} />;
}
