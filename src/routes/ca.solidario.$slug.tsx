import { createFileRoute } from "@tanstack/react-router";
import { SolidarioPage, SolidarioNotFound, solidarioHead, solidarioLoader } from "@/components/solidario/SolidarioPages";

export const Route = createFileRoute("/ca/solidario/$slug")({
  loader: solidarioLoader("ca"),
  head: solidarioHead("ca"),
  notFoundComponent: () => <SolidarioNotFound lang="ca" />,
  component: Page,
});

function Page() {
  return <SolidarioPage lang="ca" slug={Route.useParams().slug} data={Route.useLoaderData()} />;
}
