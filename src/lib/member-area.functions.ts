import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  RENTAL_TERMS_VERSION,
  needsOnboarding,
  rentalTermsAccepted,
  type MemberArea,
} from "@/lib/member-area";

/** Estado de la zona de socios del usuario con sesión. */
export const getMemberArea = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MemberArea> => {
    const { loadMemberState, isMember, MEMBERS_WHATSAPP_URL } = await import("@/lib/member-area.server");
    const [state, member] = await Promise.all([loadMemberState(context.userId), isMember(context.userId)]);
    const accepted = rentalTermsAccepted(state);
    return {
      // Una cuenta sin ficha de socio (por ejemplo, solo administración) no ve la guía.
      onboarded: member ? !needsOnboarding(state) : true,
      rentalTermsAccepted: accepted,
      rentalTermsAcceptedAt: accepted ? (state?.rental_terms_accepted_at ?? null) : null,
      whatsappUrl: member ? MEMBERS_WHATSAPP_URL : null,
    };
  });

export const completeMemberOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { saveMemberState } = await import("@/lib/member-area.server");
    await saveMemberState(context.userId, { onboarded_at: new Date().toISOString() });
    return { success: true as const };
  });

export const acceptRentalTerms = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ version: z.number().int().positive() }).parse(input))
  .handler(async ({ data, context }) => {
    // Quien tenga abierta una versión antigua debe releer la vigente antes de aceptar.
    if (data.version !== RENTAL_TERMS_VERSION) {
      throw new Error("Las condiciones han cambiado. Recarga la página para leer la versión actual.");
    }
    const { saveMemberState, isMember } = await import("@/lib/member-area.server");
    if (!(await isMember(context.userId))) throw new Error("Solo los socios pueden aceptar las condiciones.");
    const acceptedAt = new Date().toISOString();
    await saveMemberState(context.userId, {
      rental_terms_version: RENTAL_TERMS_VERSION,
      rental_terms_accepted_at: acceptedAt,
    });
    return { success: true as const, acceptedAt };
  });
