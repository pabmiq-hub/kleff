import { supabaseAdmin } from "@/integrations/supabase/client.server";

/**
 * El alquiler está publicado solo si el interruptor está activado. Ante
 * cualquier duda (columna sin crear, error de lectura) se considera en standby.
 */
export async function rentalsEnabled(): Promise<boolean> {
  const { data, error } = await (supabaseAdmin.from("rental_settings") as any)
    .select("enabled")
    .eq("id", true)
    .maybeSingle();
  if (error) {
    console.error("[rentals] status:", error.message);
    return false;
  }
  return data?.enabled === true;
}
