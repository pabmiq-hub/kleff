import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/become-member")({
  beforeLoad: () => {
    throw redirect({ to: "/en/become-member", statusCode: 301 });
  },
});