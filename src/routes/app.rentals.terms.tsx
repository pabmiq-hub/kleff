import { createFileRoute } from "@tanstack/react-router";
import { RentalTerms } from "@/components/app/RentalTerms";

export const Route = createFileRoute("/app/rentals/terms")({
  component: RentalTerms,
});
