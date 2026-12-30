import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { RENTAL_TERMS_VERSION, rentalTermsAccepted, type MemberStateRow } from "@/lib/member-area";

/**
 * Enlace de invitación al grupo privado de WhatsApp de socios. Vive solo en el
 * servidor: se entrega a socios con sesión y en el correo de bienvenida, nunca
 * en el código que descarga cualquier visitante.
 */
export const MEMBERS_WHATSAPP_URL = "https://chat.whatsapp.com/FcoSQF49IxUEWnQ1nK4Q2i";

const COLS = "onboarded_at, rental_terms_version, rental_terms_accepted_at";

export async function loadMemberState(userId: string): Promise<MemberStateRow | null> {
  const { data, error } = await supabaseAdmin
    .from("member_state")
    .select(COLS)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function isMember(userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from("profiles").select("id").eq("id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return !!data;
}

export async function saveMemberState(userId: string, patch: Partial<MemberStateRow>): Promise<void> {
  const { error } = await supabaseAdmin
    .from("member_state")
    .upsert({ user_id: userId, ...patch }, { onConflict: "user_id" });
  if (error) throw new Error(error.message);
}

/** El alquiler solo admite solicitudes de quien aceptó las condiciones vigentes. */
export async function assertRentalTermsAccepted(userId: string): Promise<void> {
  const state = await loadMemberState(userId);
  if (!rentalTermsAccepted(state, RENTAL_TERMS_VERSION)) {
    throw new Error("Debes aceptar las condiciones de alquiler antes de solicitar un juego.");
  }
}
