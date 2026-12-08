import { createFileRoute } from "@tanstack/react-router";
import { SolidarioPage, SolidarioNotFound, solidarioHead, solidarioLoader } from "@/components/solidario/SolidarioPages";

export const Route = createFileRoute("/en/solidario/$slug")({
  loader: solidarioLoader("en"),
  head: solidarioHead("en"),
  notFoundComponent: () => <SolidarioNotFound lang="en" />,
  component: Page,
});

function Page() {
  return <SolidarioPage lang="en" slug={Route.useParams().slug} data={Route.useLoaderData()} />;
}
