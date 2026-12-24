import { paymentMethod, type PaymentMethod } from "./solidario";

export type DonationMethodFilter = PaymentMethod | "unspecified" | "all";
export const donationMethodFilter = (value: unknown): DonationMethodFilter => value === "unspecified" ? value : paymentMethod(value) ?? "all";

export function matchesDonationFilters(
  donation: { method: PaymentMethod | null; status: string; nickname: string; email: string },
  filters: { method: DonationMethodFilter; status: string; query: string },
) {
  return (filters.method === "all" || (paymentMethod(donation.method) ?? "unspecified") === filters.method)
    && (filters.status === "all" || donation.status === filters.status)
    && (!filters.query || `${donation.nickname} ${donation.email}`.toLowerCase().includes(filters.query.toLowerCase()));
}