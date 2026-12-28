import { createServerFn } from "@tanstack/react-start";
import { accountEventStatus, accountEventVisible, readAccountSession, type AccountEventStatus } from "@/konektum/lib/account";
import { mutualMatches } from "@/konektum/lib/matches";
import { buildRecoveredProfile } from "@/konektum/lib/profileRecovery";
import { participantDisplayName } from "@/konektum/lib/participantNames";

type Db = { from: (t: string) => any };

export interface AccountConnection {
  name: string;
  contact: string;
  friendship: boolean;
  dating: boolean;
  isSuperMatch: boolean;
}

export interface AccountEvent {
  id: string;
  name: string;
  date: string | null;
  location: string | null;
  status: AccountEventStatus;
  /** Participant panel of an upcoming event. */
  link: string | null;
  /** null = results not sent yet; [] = sent, nobody matched. */
  connections: AccountConnection[] | null;
}

export interface KonAccount {
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  avatarConfig: Record<string, string> | null;
  events: AccountEvent[];
}

const AVATAR_RE = /^data:image\/(png|jpeg|webp|svg\+xml)[;,]/;
const likeExact = (email: string) => email.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Every account call re-checks the signed session; the email never comes from the browser. */
async function authorize(session: unknown): Promise<{ email: string; client: Db }> {
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!secret) throw new Error("Sesiones no configuradas");
  const email = await readAccountSession(session, secret);
  if (!email) throw new Error("SESSION_EXPIRED");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return { email, client: supabaseAdmin as unknown as Db };
}

function rows<T = any>(res: { data: T[] | null; error: unknown }): T[] {
  if (res.error) throw new Error("No se pudo cargar tu cuenta");
  return res.data ?? [];
}

export const getKonAccount = createServerFn({ method: "POST" })
  .inputValidator((data: { session: string }) => ({ session: String(data?.session ?? "").slice(0, 600) }))
  .handler(async ({ data }): Promise<KonAccount> => {
    const { email, client } = await authorize(data.session);

    const profiles = rows(
      await client.from("kon_global_participants").select("id, avatar_url, avatar_config").ilike("email", likeExact(email)),
    );
    const cols =
      "id, event_id, name, first_name, last_name, phone, birth_date, gender, preference, dating_preference, created_at, is_fake, checked_in, cancelled_at, exclude_from_matches, registration_variant";
    const query = client.from("kon_participants").select(cols).eq("is_fake", false).limit(500);
    const mine = rows(
      await (profiles.length > 0
        ? query.in("global_participant_id", profiles.map((p: any) => p.id))
        : query.ilike("email", likeExact(email))),
    );

    const eventIds = [...new Set(mine.map((p: any) => p.event_id as string))];
    const events = eventIds.length
      ? rows(
          await client
            .from("kon_events")
            .select("id, name, secondary_event_name, date, event_location, slug, status, is_test_event")
            .in("id", eventIds),
        ).filter(accountEventVisible)
      : [];

    const myIds = mine.map((p: any) => p.id as string);
    // Connections are shown only for events whose results email already reached this person.
    const released = new Set<string>(
      myIds.length
        ? rows(
            await client
              .from("kon_email_logs")
              .select("event_id")
              .in("participant_id", myIds)
              .eq("email_type", "match")
              .eq("status", "sent"),
          ).map((l: any) => l.event_id as string)
        : [],
    );
    const releasedIds = events.map((e: any) => e.id as string).filter((id: string) => released.has(id));

    const connectionsByEvent = new Map<string, AccountConnection[]>();
    if (releasedIds.length > 0) {
      const idList = `(${myIds.join(",")})`;
      const [selections, crushes] = await Promise.all([
        client
          .from("kon_participant_selections")
          .select("event_id, selector_id, selected_id, selection_type, is_super_like")
          .in("event_id", releasedIds)
          .or(`selector_id.in.${idList},selected_id.in.${idList}`),
        client
          .from("kon_crush_requests")
          .select("event_id, requester_id, target_id")
          .in("event_id", releasedIds)
          .eq("status", "accepted")
          .or(`requester_id.in.${idList},target_id.in.${idList}`),
      ]);
      const sel = rows(selections);
      const cr = rows(crushes);
      const mineSet = new Set(myIds);
      const otherIds = new Set<string>();
      for (const s of sel) for (const id of [s.selector_id, s.selected_id]) if (!mineSet.has(id)) otherIds.add(id);
      for (const c of cr) for (const id of [c.requester_id, c.target_id]) if (!mineSet.has(id)) otherIds.add(id);
      const others = otherIds.size
        ? rows(
            await client
              .from("kon_participants")
              .select("id, name, first_name, last_name, phone, email, exclude_from_matches")
              .in("id", [...otherIds]),
          )
        : [];
      const byId = new Map<string, any>(others.map((o: any) => [o.id, o]));
      const excluded = new Set<string>([
        ...others.filter((o: any) => o.exclude_from_matches).map((o: any) => o.id as string),
        ...mine.filter((p: any) => p.exclude_from_matches).map((p: any) => p.id as string),
      ]);
      for (const eventId of releasedIds) {
        const list: AccountConnection[] = [];
        const pairs = mutualMatches(
          sel.filter((s: any) => s.event_id === eventId),
          cr.filter((c: any) => c.event_id === eventId),
          excluded,
        );
        for (const pair of pairs) {
          if (!pair.friendship && !pair.dating) continue;
          const otherId = mineSet.has(pair.a) ? pair.b : pair.a;
          const other = byId.get(otherId);
          if (!other || mineSet.has(otherId)) continue;
          list.push({
            name: participantDisplayName(other),
            contact: other.phone || other.email || "",
            friendship: pair.friendship,
            dating: pair.dating,
            isSuperMatch: pair.isSuperMatch,
          });
        }
        connectionsByEvent.set(eventId, list);
      }
    }

    const history: AccountEvent[] = events
      .map((e: any) => {
        const signups = mine.filter((p: any) => p.event_id === e.id);
        const status = accountEventStatus(signups, e);
        const secondary = signups.every((p: any) => p.registration_variant === "secondary") && e.secondary_event_name?.trim();
        return {
          id: e.id as string,
          name: (secondary || e.name || "") as string,
          date: (e.date ?? null) as string | null,
          location: (e.event_location ?? null) as string | null,
          status,
          link: status === "upcoming" ? `/event/${e.slug || e.id}/access` : null,
          connections: status === "attended" ? (connectionsByEvent.get(e.id) ?? null) : null,
        };
      })
      .sort((a: AccountEvent, b: AccountEvent) => String(b.date ?? "").localeCompare(String(a.date ?? "")));

    const profile = buildRecoveredProfile(mine);
    const saved = profiles.find((p: any) => p.avatar_url) as any;
    return {
      email,
      firstName: profile?.firstName ?? "",
      lastName: profile?.lastName ?? "",
      avatarUrl: saved?.avatar_url ?? null,
      avatarConfig: saved?.avatar_config ?? null,
      events: history,
    };
  });

export const saveKonAccountAvatar = createServerFn({ method: "POST" })
  .inputValidator((data: { session: string; avatar: string; config?: Record<string, string> | null }) => {
    const config: Record<string, string> = {};
    for (const [k, v] of Object.entries(data?.config ?? {}).slice(0, 20)) {
      if (typeof v === "string" && k.length <= 30 && v.length <= 40) config[k] = v;
    }
    return {
      session: String(data?.session ?? "").slice(0, 600),
      avatar: String(data?.avatar ?? ""),
      config: data?.config ? config : null,
    };
  })
  .handler(async ({ data }): Promise<{ ok: true }> => {
    if (data.avatar.length >= 300_000 || !AVATAR_RE.test(data.avatar)) throw new Error("Imagen no válida");
    const { email, client } = await authorize(data.session);
    const res = await client
      .from("kon_global_participants")
      .update({ avatar_url: data.avatar, avatar_config: data.config })
      .ilike("email", likeExact(email))
      .select("id");
    if (res.error || (res.data ?? []).length === 0) throw new Error("No se pudo guardar el avatar");
    return { ok: true };
  });
