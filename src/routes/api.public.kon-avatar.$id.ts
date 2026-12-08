import { createFileRoute } from "@tanstack/react-router";

// Avatar a participant saved in "Mi cuenta", served as an image so the event panel
// can show it next to tablemates without shipping image data in its polled payload.
// Public by design (an <img> cannot send credentials): it is addressed by the
// unguessable participant id that tablemates already receive, and returns the picture only.
const DATA_URL = /^data:(image\/(?:png|jpeg|webp|svg\+xml))((?:;[^;,]+)*?)(;base64)?,(.*)$/s;

export const Route = createFileRoute("/api/public/kon-avatar/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const none = new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(params.id)) return none;
        try {
          const { createClient } = await import("@/lib/kon-fn/client.server");
          const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
          const { data: p } = await supabase.from("participants").select("global_participant_id").eq("id", params.id).maybeSingle();
          if (!p?.global_participant_id) return none;
          const { data: g } = await supabase.from("global_participants").select("avatar_url").eq("id", p.global_participant_id).maybeSingle();
          const m = DATA_URL.exec(String(g?.avatar_url ?? ""));
          if (!m) return none;
          const body = m[3] ? Uint8Array.from(atob(m[4]!), (c) => c.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(m[4]!));
          return new Response(body, {
            headers: {
              "Content-Type": m[1]!,
              "Cache-Control": "public, max-age=300",
              "X-Content-Type-Options": "nosniff",
              // An SVG opened directly must not be able to run anything.
              "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
            },
          });
        } catch (err) {
          console.error("[kon-avatar]", err);
          return none;
        }
      },
    },
  },
});
