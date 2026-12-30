import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  findLudoyaUserByUsername,
  inviteToKleffGroup,
  searchLudoyaUsers,
  searchLudoyaBoardgames,
  listLudoyaMatches,
  listLudoyaPastMatches,
  createLudoyaMatch,
} from "@/lib/ludoya.server";

// -------- Public (no auth): validate username during invite acceptance --------

const usernameSchema = z
  .string()
  .min(2)
  .max(60)
  .regex(/^[a-zA-Z0-9_.-]+$/);

export const checkLudoyaUsername = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ username: usernameSchema }).parse(input))
  .handler(async ({ data }) => {
    const user = await findLudoyaUserByUsername(data.username);
    if (!user) return { exists: false as const };
    return {
      exists: true as const,
      user: { id: user.id, username: user.username, name: user.name, avatarUrl: user.avatarUrl },
    };
  });

// -------- Authenticated: search Ludoya users (for profile linking helper) --------

export const searchLudoyaUsersFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ query: z.string().min(2).max(60) }).parse(input),
  )
  .handler(async ({ data }) => {
    const results = await searchLudoyaUsers(data.query, 10, 0);
    return { results };
  });

// -------- Authenticated: link my Ludoya account + invite to KLEFF --------

export const linkLudoyaAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ username: usernameSchema.nullable() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    // Unlink
    if (data.username === null) {
      const { error } = await context.supabase
        .from("profiles")
        .update({ ludoya_username: null })
        .eq("id", context.userId);
      if (error) throw new Error(error.message);
      return { linked: false as const };
    }

    const found = await findLudoyaUserByUsername(data.username);
    if (!found) throw new Error("No existe ese usuario en Ludoya");

    const { error } = await context.supabase
      .from("profiles")
      .update({ ludoya_username: found.username })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);

    // Send an invite to the KLEFF group. If already a member the API responds
    // 409 which we surface as "already"; not_found shouldn't happen here.
    const invite = await inviteToKleffGroup(found.username);

    return {
      linked: true as const,
      user: found,
      invite: { status: invite.status, httpStatus: invite.httpStatus, message: invite.message ?? null },
    };
  });

// -------- Authenticated: send/re-send a KLEFF group invite --------

export const inviteMeToKleff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("ludoya_username")
      .eq("id", context.userId)
      .maybeSingle();
    if (!profile?.ludoya_username) throw new Error("Vincula primero tu cuenta de Ludoya");
    const result = await inviteToKleffGroup(profile.ludoya_username);
    return result;
  });

// -------- Authenticated: search boardgames from Ludoya --------

export const searchLudoyaBoardgamesFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ query: z.string().min(2).max(80) }).parse(input),
  )
  .handler(async ({ data }) => {
    const results = await searchLudoyaBoardgames(data.query, 20, 0);
    return { results };
  });

// -------- Authenticated: list & create partidas in KLEFF group --------

export const listKleffMatches = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    return await listLudoyaMatches();
  });

/** Actividad ya celebrada (solo la usa el calendario). */
export const listKleffPastMatches = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => ({ matches: await listLudoyaPastMatches() }));

const createMatchSchema = z.object({
  title: z.string().min(2).max(120),
  scheduledAt: z.string().min(4),
  boardgameId: z.string().nullable().optional(),
  boardgameSlug: z.string().nullable().optional(),
  boardgameName: z.string().nullable().optional(),
  minPlayers: z.number().int().min(1).max(50).nullable().optional(),
  maxPlayers: z.number().int().min(1).max(50).nullable().optional(),
  location: z.string().max(200).nullable().optional(),
  notes: z.string().max(2000).nullable().optional(),
  parentEventId: z.string().max(120).nullable().optional(),
  claimKarma: z.boolean().optional(), // deprecado: el karma se reclama siempre
});

export const createKleffMatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => createMatchSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("ludoya_username")
      .eq("id", context.userId)
      .maybeSingle();

    const result = await createLudoyaMatch({
      title: data.title,
      scheduledAt: data.scheduledAt,
      boardgameId: data.boardgameId ?? null,
      boardgameSlug: data.boardgameSlug ?? null,
      minPlayers: data.minPlayers ?? null,
      maxPlayers: data.maxPlayers ?? null,
      location: data.location ?? null,
      notes: data.notes ?? null,
      hostUsername: profile?.ludoya_username ?? null,
      parentId: data.parentEventId ?? null,
    });

    if (!result.ok) throw new Error(result.message ?? "No se pudo crear la partida");

    const karma = await claimLudoyaMatchKarma(context.userId, data.title);

    return { match: result.match ?? null, karma };
  });

/** Registra (pendiente de validación) la contribución de karma por crear una partida en Ludoya. */
async function claimLudoyaMatchKarma(
  userId: string,
  title: string,
): Promise<{ claimed: boolean; points?: number; reason?: string }> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { activeSeasonId, categoryUsage } = await import("@/lib/karma.server");

    const { data: categories } = await supabaseAdmin
      .from("karma_categories")
      .select("id, points, limit_period, limit_count, is_active, code, name_es")
      .eq("is_active", true);

    const category = (categories ?? []).find((c) => {
      const hay = `${c.code} ${c.name_es}`.toLowerCase();
      return hay.includes("ludoya") && hay.includes("partida");
    });
    if (!category) return { claimed: false, reason: "Sin categoría de karma configurada" };

    if (category.limit_period !== "none" && category.limit_count) {
      const used = await categoryUsage(userId, category.id, category.limit_period);
      if (used >= category.limit_count) {
        return { claimed: false, reason: "Has alcanzado el límite de esta categoría" };
      }
    }

    const seasonId = await activeSeasonId();
    const { error } = await supabaseAdmin.from("karma_entries").insert({
      user_id: userId,
      category_id: category.id,
      season_id: seasonId,
      points: category.points,
      status: "pending",
      description: `Partida creada en Ludoya: ${title}`,
      created_by: userId,
    });
    if (error) return { claimed: false, reason: error.message };
    return { claimed: true, points: category.points };
  } catch (e) {
    return { claimed: false, reason: (e as Error).message };
  }
}
