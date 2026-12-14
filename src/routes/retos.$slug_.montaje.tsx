import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Check, Clock, Dices, KeyRound, Search, Users } from "lucide-react";
import { retosMontaje, type MontajeGame, type MontajeResult } from "@/lib/retos.functions";
import { NOT_IN_LIBRARY, checklistGroups, gameKey, playersLabel, shelfGroup } from "@/lib/retos";
import { getLudoyaImageUrl } from "@/lib/ludoya-image";
import { LocationBadge, describeLocation, type LocationFields } from "@/components/ludoteca/LocationBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

export const Route = createFileRoute("/retos/$slug_/montaje")({
  head: () => ({ meta: [
    { title: "Montaje de juegos · KLEFF" },
    { name: "description", content: "Lista privada del equipo de KLEFF con los juegos del reto y dónde encontrarlos." },
    { property: "og:title", content: "Montaje de juegos · KLEFF" },
    { property: "og:description", content: "Lista privada del equipo de KLEFF." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" },
  ] }),
  component: MontajePage,
});

type Ok = Extract<MontajeResult, { status: "ok" }>;
const MESSAGES: Record<string, string> = {
  wrong: "La contraseña no es correcta.",
  blocked: "Demasiados intentos. Espera 15 minutos o pide el acceso directo a quien organiza.",
  off: "Esta lista no está disponible. Pide el enlace a quien organiza el reto.",
};

function MontajePage() {
  const { slug } = Route.useParams();
  const load = useServerFn(retosMontaje);
  const keyStore = `kleff-reto-montaje-${slug}`;
  const [data, setData] = useState<Ok | null>(null);
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const open = useCallback(async (attempt: { key?: string | null; password?: string }, silent = false) => {
    setBusy(true);
    try {
      const r = await load({ data: { slug, ...attempt } });
      if (r.status === "ok") { localStorage.setItem(keyStore, r.key); setData(r); setMessage(null); return; }
      localStorage.removeItem(keyStore);
      setMessage(silent && r.status === "locked" ? null : MESSAGES[r.status] ?? null);
    } catch {
      setMessage("No se ha podido cargar la lista. Comprueba la conexión e inténtalo de nuevo.");
    } finally { setBusy(false); setReady(true); }
  }, [load, slug, keyStore]);

  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.hash.slice(1)).get("k");
    if (fromLink) window.history.replaceState(null, "", window.location.pathname);
    const key = fromLink || localStorage.getItem(keyStore);
    if (key) void open({ key }, true); else setReady(true);
  }, [open, keyStore]);

  return (
    <div className="mx-auto min-h-[100dvh] w-full max-w-md bg-background">
      {!ready ? <p className="p-6 text-center text-muted-foreground">Cargando…</p>
        : data ? <List slug={slug} data={data} onLogout={() => { localStorage.removeItem(keyStore); setData(null); setPassword(""); }} />
        : (
          <form className="space-y-4 p-6 pt-16" noValidate onSubmit={(e) => { e.preventDefault(); if (password.trim()) void open({ password }); else setMessage("Escribe la contraseña."); }}>
            <div className="grid h-12 w-12 place-items-center rounded-full bg-muted"><KeyRound className="h-5 w-5" /></div>
            <div>
              <h1 className="font-display text-2xl">Montaje de juegos</h1>
              <p className="mt-1 text-sm text-muted-foreground">Lista privada del equipo: los juegos del reto y dónde encontrarlos en la ludoteca.</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="montaje-pass">Contraseña</Label>
              <PasswordInput id="montaje-pass" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" autoCapitalize="characters" aria-describedby={message ? "montaje-msg" : undefined} />
            </div>
            {message && <p id="montaje-msg" role="alert" className="flex items-start gap-2 text-sm text-destructive"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{message}</p>}
            <Button type="submit" className="w-full" disabled={busy}>{busy ? "Comprobando…" : "Ver la lista"}</Button>
          </form>
        )}
    </div>
  );
}

function List({ slug, data, onLogout }: { slug: string; data: Ok; onLogout: () => void }) {
  const doneStore = `kleff-reto-montaje-done-${slug}`;
  const [done, setDone] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => { try { setDone(new Set(JSON.parse(localStorage.getItem(doneStore) ?? "[]") as string[])); } catch { /* lista vacía */ } }, [doneStore]);
  const save = (next: Set<string>) => { setDone(next); localStorage.setItem(doneStore, JSON.stringify([...next])); };
  const toggle = (id: string) => { const n = new Set(done); if (n.has(id)) n.delete(id); else n.add(id); save(n); };

  const groups = useMemo(() => {
    const term = gameKey(q);
    const rows = data.games
      .filter((g) => (!term || gameKey(g.title).includes(term)) && (!pending || !done.has(g.id)))
      .map((g) => ({ ...g, group: g.location ? shelfGroup(g.location.shelf, describeLocation(g.location as LocationFields, "es")) : null }));
    return checklistGroups(rows);
  }, [data.games, q, pending, done]);
  const ready = data.games.filter((g) => done.has(g.id)).length;

  return (
    <div className="pb-10">
      <header className="sticky top-0 z-10 space-y-3 border-b bg-background p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Montaje de juegos</p>
            <h1 className="truncate font-display text-xl">{data.title}</h1>
          </div>
          <Button variant="ghost" size="sm" onClick={onLogout}>Salir</Button>
        </div>
        <div>
          <div className="flex justify-between text-sm"><span>{ready} de {data.games.length} preparados</span>{ready > 0 && <button type="button" className="text-muted-foreground underline" onClick={() => { if (confirm("¿Desmarcar todos los juegos?")) save(new Set()); }}>Desmarcar todo</button>}</div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${data.games.length ? (ready / data.games.length) * 100 : 0}%` }} /></div>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar un juego…" autoComplete="off" aria-label="Buscar un juego" />
          </div>
          <Button variant={pending ? "default" : "outline"} aria-pressed={pending} onClick={() => setPending((v) => !v)}>Pendientes</Button>
        </div>
      </header>

      {!data.games.length && <p className="p-6 text-center text-sm text-muted-foreground">Este reto todavía no tiene juegos elegidos.</p>}
      {data.games.length > 0 && !groups.length && <p className="p-6 text-center text-sm text-muted-foreground">{pending && !q.trim() ? "Todo preparado." : "Ningún juego coincide."}</p>}
      {groups.map(([name, list]) => (
        <section key={name}>
          <h2 className={`flex items-center gap-2 bg-muted px-4 py-2 text-sm font-semibold ${name === NOT_IN_LIBRARY ? "text-destructive" : ""}`}>
            {name === NOT_IN_LIBRARY && <AlertTriangle className="h-4 w-4" />}{name} <span className="font-normal text-muted-foreground">({list.length})</span>
          </h2>
          <ul className="divide-y">
            {list.map((g) => <Row key={g.id} g={g} on={done.has(g.id)} onToggle={() => toggle(g.id)} />)}
          </ul>
        </section>
      ))}
      <p className="px-4 pt-6 text-center text-xs text-muted-foreground">Las marcas se guardan solo en este móvil.</p>
    </div>
  );
}

function Row({ g, on, onToggle }: { g: MontajeGame; on: boolean; onToggle: () => void }) {
  const players = playersLabel(g.min_players, g.max_players);
  return (
    <li>
      <button type="button" role="checkbox" aria-checked={on} onClick={onToggle} className={`flex w-full items-center gap-3 px-4 py-3 text-left ${on ? "opacity-60" : ""}`}>
        <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md border-2 ${on ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50"}`}>{on && <Check className="h-4 w-4" />}</span>
        {g.image_url ? <img src={getLudoyaImageUrl(g.image_url)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded bg-muted object-contain" /> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded bg-muted"><Dices className="h-5 w-5 text-muted-foreground" /></span>}
        <span className="min-w-0 flex-1 space-y-1">
          <span className={`block font-medium leading-tight ${on ? "line-through" : ""}`}>{g.title}</span>
          <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
            {players && <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{players}</span>}
            {!!g.duration_minutes && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{g.duration_minutes} min</span>}
          </span>
          {g.location
            ? <span className="block"><LocationBadge loc={g.location as LocationFields} size="md" locale="es" /></span>
            : <span className="block text-xs font-medium text-destructive">Hay que traerlo: no está en la ludoteca</span>}
        </span>
      </button>
    </li>
  );
}
