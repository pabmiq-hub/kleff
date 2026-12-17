import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/fer-se-soci")({
  beforeLoad: () => {
    throw redirect({ to: "/ca/fer-se-soci", statusCode: 301 });
  },
});