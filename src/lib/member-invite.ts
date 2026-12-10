/**
 * Reglas de invitación de socios cuando el correo ya tiene cuenta de acceso.
 * Una cuenta "a medias" (sin ficha de socio y sin ningún rol) no es un socio:
 * se puede volver a invitar y la invitación completa esa misma cuenta.
 */
export type ExistingAccount = { hasProfile: boolean; roleCount: number } | null;

export type InviteDecision = "new" | "complete_existing" | "blocked";

export function inviteDecision(account: ExistingAccount): InviteDecision {
  if (!account) return "new";
  if (account.hasProfile || account.roleCount > 0) return "blocked";
  return "complete_existing";
}
