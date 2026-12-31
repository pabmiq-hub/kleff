import { CUOTA_ANUAL } from "@/lib/member-dues";

/** Cuenta de la asociación donde se ingresa la cuota. Solo se entrega a socios. */
export function duesPayment(username: string) {
  return {
    iban: "ES24 2100 0870 6302 0104 1154",
    holder: "Associació Lúdica KLEFF",
    bank: "CaixaBank",
    amount: CUOTA_ANUAL,
    concept: `KLEFF ${username}`,
  };
}
