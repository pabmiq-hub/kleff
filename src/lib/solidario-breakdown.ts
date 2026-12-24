import { paymentMethod, type PaymentMethod } from "./solidario";

export type BreakdownStatus = "confirmed" | "pending" | "all";
export type BreakdownDonation = { amount: number; status: "confirmed" | "pending" | "cancelled"; method: PaymentMethod | null };
export type BreakdownMethod = PaymentMethod | "unspecified";
export const METHOD_LABELS: Record<BreakdownMethod, string> = {
  transfer: "Transferencia", bizum: "Bizum", cash: "Efectivo", paypal: "PayPal", other: "Otros", unspecified: "Sin especificar",
};
export const METHOD_COLORS: Record<BreakdownMethod, string> = {
  transfer: "var(--chart-1)", bizum: "var(--chart-2)", cash: "var(--chart-3)", paypal: "var(--chart-4)", other: "var(--chart-5)", unspecified: "var(--muted-foreground)",
};

/** Separa las formas declaradas de abono; las canceladas nunca forman parte del bote. */
export function donationBreakdown(donations: readonly BreakdownDonation[], status: BreakdownStatus) {
  const groups = new Map<BreakdownMethod, { cents: number; count: number }>();
  for (const donation of donations) {
    if (donation.status === "cancelled" || (status !== "all" && donation.status !== status)) continue;
    const method = paymentMethod(donation.method) ?? "unspecified";
    const group = groups.get(method) ?? { cents: 0, count: 0 };
    group.cents += Math.round(donation.amount * 100);
    group.count++;
    groups.set(method, group);
  }
  const totalCents = [...groups.values()].reduce((sum, group) => sum + group.cents, 0);
  const rows = [...groups].map(([method, group]) => ({
    method, amount: group.cents / 100, count: group.count,
    percent: totalCents > 0 ? group.cents / totalCents * 100 : 0,
  })).sort((a, b) => b.amount - a.amount || METHOD_LABELS[a.method].localeCompare(METHOD_LABELS[b.method], "es"));
  return { rows, total: totalCents / 100, count: rows.reduce((sum, row) => sum + row.count, 0) };
}