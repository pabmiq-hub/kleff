import { konGamesMontaje, konGamesMontajeSave, konGamesMontajeSearch } from "@/lib/kon-games.functions";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Check, Clock, Dices, KeyRound, Plus, Save, Search, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { retosMontaje, retosMontajeSave, retosMontajeSearch, type MontajeGame, type MontajeHit, type MontajeResult } from "@/lib/retos.functions";
import { NEW_GAME_PREFIX, NOT_IN_LIBRARY, applyMontajeDraft, checklistGroups, emptyMontajeDraft, gameKey, montajeDraftCount, playersLabel, shelfGroup, type MontajeDraft } from "@/lib/retos";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getLudoyaImageUrl } from "@/lib/ludoya-image";
import { LocationBadge, describeLocation, type LocationFields } from "@/components/ludoteca/LocationBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

type Ok = Extract<MontajeResult, { status: "ok" }>;
const MESSAGES: Record<string, string> = {
  wrong: "La contraseña no es correcta.",
  blocked: "Demasiados intentos. Espera 15 minutos o pide el acceso directo a quien organiza.",
  off: "Esta lista no está disponible. Pide el enlace a quien organiza el evento.",
};

export function MontajePage({slug, konektum = false}: {slug: string; konektum?: boolean}) {
  const load = useServerFn(konektum ? konGamesMontaje : retosMontaje);
  const keyStore = `kleff-${konektum ? "kon" : "reto"}-montaje-${slug}`;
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
        : data ? <List konektum={konektum} slug={slug} data={data} onSaved={setData} onLogout={() => { localStorage.removeItem(keyStore); setData(null); setPassword(""); }} />
        : (
          <form className="space-y-4 p-6 pt-16" noValidate onSubmit={(e) => { e.preventDefault(); if (password.trim()) void open({ password }); else setMessage("Escribe la contraseña."); }}>
            <div className="grid h-12 w-12 place-items-center rounded-full bg-muted"><KeyRound className="h-5 w-5" /></div>
            <div>
              <h1 className="font-display text-2xl">Montaje de juegos</h1>
              <p className="mt-1 text-sm text-muted-foreground">Lista privada del equipo: los juegos del evento y dónde encontrarlos en la ludoteca.</p>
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

type Draft = MontajeDraft<MontajeHit>;
type Shown = Pick<MontajeGame, "id" | "title" | "image_url" | "min_players" | "max_players" | "duration_minutes" | "montaje_done" | "location"> & { unsaved: boolean };

function List({ slug, data, onSaved, onLogout, konektum }: { slug: string; data: Ok; onSaved: (d: Ok) => void; onLogout: () => void; konektum: boolean }) {
  const draftStore = `kleff-${konektum ? "kon" : "reto"}-montaje-draft-${slug}`;
  const saveFn = useServerFn(konektum ? konGamesMontajeSave : retosMontajeSave);
  const [draft, setDraftState] = useState<Draft>(emptyMontajeDraft<MontajeHit>());
  const [q, setQ] = useState("");
  const [pending, setPending] = useState(false);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  // Los cambios sin guardar sobreviven a una recarga o a que el móvil cierre la pestaña.
  useEffect(() => { try { const d = JSON.parse(localStorage.getItem(draftStore) ?? "null") as Draft | null; if (d && Array.isArray(d.removed) && Array.isArray(d.added) && d.marks) setDraftState(d); } catch { /* sin cambios pendientes */ } }, [draftStore]);
  const setDraft = (d: Draft) => { setDraftState(d); localStorage.setItem(draftStore, JSON.stringify(d)); };

  const games = useMemo(() => applyMontajeDraft(data.games, draft) as Shown[], [data.games, draft]);
  const changes = useMemo(() => montajeDraftCount(data.games, draft), [data.games, draft]);
  useEffect(() => {
    if (!changes) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changes]);

  const toggle = (g: Shown) => setDraft({ ...draft, marks: { ...draft.marks, [g.id]: !g.montaje_done } });
  const remove = (g: Shown) => {
    const { [g.id]: _m, ...marks } = draft.marks;
    setDraft(g.unsaved
      ? { ...draft, marks, added: draft.added.filter((a) => NEW_GAME_PREFIX + gameKey(a.title) !== g.id) }
      : { ...draft, marks, removed: [...draft.removed, g.id] });
  };
  const add = (h: MontajeHit) => setDraft({ ...draft, added: [...draft.added, h] });
  const save = async () => {
    setSaving(true);
    try {
      const shown = new Map(games.map((g) => [g.id, g]));
      const r = await saveFn({ data: {
        slug, key: data.key, remove: draft.removed,
        marks: data.games.filter((g) => shown.has(g.id) && shown.get(g.id)!.montaje_done !== g.montaje_done).map((g) => ({ id: g.id, done: !g.montaje_done })),
        add: games.filter((g) => g.unsaved).map((g) => { const h = draft.added.find((a) => NEW_GAME_PREFIX + gameKey(a.title) === g.id)!; return { title: h.title, image_url: h.image_url || null, year: h.year, min_players: h.min_players, max_players: h.max_players, duration_minutes: h.duration_minutes, ...(konektum ? {library_id:(h as MontajeHit & {library_id?:string|null}).library_id} : {}), done: g.montaje_done }; }),
      } });
      if (r.status !== "ok") { toast.error("El acceso ya no es válido. Pide el enlace de nuevo; tus cambios siguen en este móvil."); return; }
      setDraft(emptyMontajeDraft<MontajeHit>());
      onSaved(r);
      toast.success("Selección guardada");
    } catch (e) { toast.error((e as Error).message || "No se ha podido guardar. Inténtalo de nuevo."); } finally { setSaving(false); }
  };

  const groups = useMemo(() => {
    const term = gameKey(q);
    const rows = games
      .filter((g) => (!term || gameKey(g.title).includes(term)) && (!pending || !g.montaje_done))
      .map((g) => ({ ...g, group: g.location ? shelfGroup(g.location.shelf, describeLocation(g.location as LocationFields, "es")) : null }));
    return checklistGroups(rows);
  }, [games, q, pending]);
  const ready = games.filter((g) => g.montaje_done).length;

  return (
    <div className={changes ? "pb-28" : "pb-10"}>
      <header className="sticky top-0 z-10 space-y-3 border-b bg-background p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Montaje de juegos</p>
            <h1 className="truncate font-display text-xl">{data.title}</h1>
          </div>
          <Button variant="ghost" size="sm" onClick={() => { if (!changes || confirm("Tienes cambios sin guardar. ¿Salir igualmente?")) onLogout(); }}>Salir</Button>
        </div>
        <div>
          <div className="flex justify-between text-sm"><span>{ready} de {games.length} preparados</span>{ready > 0 && <button type="button" className="text-muted-foreground underline" onClick={() => { if (confirm("¿Desmarcar todos los juegos?")) setDraft({ ...draft, marks: Object.fromEntries(games.map((g) => [g.id, false])) }); }}>Desmarcar todo</button>}</div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${games.length ? (ready / games.length) * 100 : 0}%` }} /></div>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en la lista…" autoComplete="off" aria-label="Buscar en la lista" />
          </div>
          <Button variant={pending ? "default" : "outline"} aria-pressed={pending} onClick={() => setPending((v) => !v)}>Pendientes</Button>
        </div>
        <Button variant="outline" className="w-full" onClick={() => setAdding(true)}><Plus className="mr-1.5 h-4 w-4" />Añadir un juego</Button>
      </header>

      {!games.length && <p className="p-6 text-center text-sm text-muted-foreground">Este evento todavía no tiene juegos elegidos.</p>}
      {games.length > 0 && !groups.length && <p className="p-6 text-center text-sm text-muted-foreground">{pending && !q.trim() ? "Todo preparado." : "Ningún juego coincide."}</p>}
      {groups.map(([name, list]) => (
        <section key={name}>
          <h2 className={`flex items-center gap-2 bg-muted px-4 py-2 text-sm font-semibold ${name === NOT_IN_LIBRARY ? "text-destructive" : ""}`}>
            {name === NOT_IN_LIBRARY && <AlertTriangle className="h-4 w-4" />}{name} <span className="font-normal text-muted-foreground">({list.length})</span>
          </h2>
          <ul className="divide-y">
            {list.map((g) => <Row key={g.id} g={g} onToggle={() => toggle(g)} onRemove={() => remove(g)} />)}
          </ul>
        </section>
      ))}
      <p className="px-4 pt-6 text-center text-xs text-muted-foreground">Al guardar, los juegos y las casillas quedan igual para todo el equipo, y los participantes ven la selección actualizada.</p>

      {changes > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex w-full max-w-md items-center gap-2">
            <p className="min-w-0 flex-1 text-sm" aria-live="polite"><strong>{changes}</strong> {changes === 1 ? "cambio" : "cambios"} sin guardar</p>
            <Button variant="ghost" disabled={saving} onClick={() => { if (confirm("¿Descartar los cambios sin guardar?")) setDraft(emptyMontajeDraft<MontajeHit>()); }}>Descartar</Button>
            <Button disabled={saving} onClick={save}><Save className="mr-1.5 h-4 w-4" />{saving ? "Guardando…" : "Guardar"}</Button>
          </div>
        </div>
      )}
      <AddGame konektum={konektum} open={adding} onOpenChange={setAdding} slug={slug} accessKey={data.key} taken={new Set(games.map((g) => gameKey(g.title)))} onAdd={add} />
    </div>
  );
}

function AddGame({ open, onOpenChange, slug, accessKey, taken, onAdd, konektum }: { open: boolean; onOpenChange: (v: boolean) => void; slug: string; accessKey: string; taken: Set<string>; onAdd: (h: MontajeHit) => void; konektum: boolean }) {
  const search = useServerFn(konektum ? konGamesMontajeSearch : retosMontajeSearch);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<MontajeHit[] | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const turn = useRef(0);
  useEffect(() => {
    const term = q.trim();
    if (!open || term.length < 2) { setHits(null); setState("idle"); return; }
    const mine = ++turn.current;
    setState("loading");
    const timer = setTimeout(async () => {
      try {
        const r = await search({ data: { slug, key: accessKey, q: term } });
        if (mine !== turn.current) return;
        setHits(r ?? []); setState(r ? "idle" : "error");
      } catch { if (mine === turn.current) setState("error"); }
    }, 350);
    return () => clearTimeout(timer);
  }, [q, open, search, slug, accessKey]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] max-w-md flex-col gap-3">
        <DialogHeader><DialogTitle>Añadir un juego</DialogTitle></DialogHeader>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre del juego…" autoComplete="off" aria-label="Nombre del juego" />
        </div>
        <div className="min-h-24 flex-1 overflow-y-auto" aria-live="polite">
          {state === "error" && <p className="p-3 text-sm text-destructive">No se ha podido buscar. Inténtalo de nuevo.</p>}
          {state === "loading" && !hits && <p className="p-3 text-sm text-muted-foreground">Buscando…</p>}
          {state === "idle" && !hits && <p className="p-3 text-sm text-muted-foreground">Busca en la ludoteca del club y en Ludoya. Se añade a la lista al pulsarlo y queda guardado cuando pulses «Guardar».</p>}
          {hits && !hits.length && state !== "error" && <p className="p-3 text-sm text-muted-foreground">No hay juegos con ese nombre.</p>}
          <ul className="divide-y">
            {(hits ?? []).map((h) => {
              const has = taken.has(gameKey(h.title));
              const players = playersLabel(h.min_players, h.max_players);
              return (
                <li key={`${h.source}-${h.title}-${h.year ?? ""}`} className="flex items-center gap-3 py-2">
                  <img src={getLudoyaImageUrl(h.image_url)} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded bg-muted object-contain" />
                  <span className="min-w-0 flex-1 space-y-1">
                    <span className="block text-sm font-medium leading-tight">{h.title}{h.year ? <span className="font-normal text-muted-foreground"> ({h.year})</span> : null}</span>
                    {players && <span className="block text-xs text-muted-foreground">{players}</span>}
                    {h.location ? <span className="block"><LocationBadge loc={h.location as LocationFields} size="sm" locale="es" /></span> : <span className="block text-xs font-medium text-destructive">No está en la ludoteca</span>}
                  </span>
                  <Button size="sm" variant={has ? "ghost" : "default"} disabled={has} onClick={() => onAdd(h)}>{has ? <><Check className="mr-1 h-4 w-4" />En la lista</> : <><Plus className="mr-1 h-4 w-4" />Añadir</>}</Button>
                </li>
              );
            })}
            {konektum && q.trim().length >= 2 && !taken.has(gameKey(q)) && (
              <li><Button variant="outline" className="my-2 w-full" onClick={()=>onAdd({title:q.trim(),image_url:"",year:null,min_players:null,max_players:null,duration_minutes:null,source:"ludoya",location:null})}>Añadir «{q.trim()}» sin imagen</Button></li>
            )}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Row({ g, onToggle, onRemove }: { g: Shown; onToggle: () => void; onRemove: () => void }) {
  const players = playersLabel(g.min_players, g.max_players);
  const on = g.montaje_done;
  return (
    <li className="flex items-center">
      <button type="button" role="checkbox" aria-checked={on} onClick={onToggle} className={`flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left ${on ? "opacity-60" : ""}`}>
        <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md border-2 ${on ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50"}`}>{on && <Check className="h-4 w-4" />}</span>
        {g.image_url ? <img src={getLudoyaImageUrl(g.image_url)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded bg-muted object-contain" /> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded bg-muted"><Dices className="h-5 w-5 text-muted-foreground" /></span>}
        <span className="min-w-0 flex-1 space-y-1">
          <span className={`block font-medium leading-tight ${on ? "line-through" : ""}`}>{g.title}</span>
          <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
            {g.unsaved && <span className="font-medium text-primary">Nuevo, sin guardar</span>}
            {players && <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{players}</span>}
            {!!g.duration_minutes && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{g.duration_minutes} min</span>}
          </span>
          {g.location
            ? <span className="block"><LocationBadge loc={g.location as LocationFields} size="md" locale="es" /></span>
            : <span className="block text-xs font-medium text-destructive">Hay que traerlo: no está en la ludoteca</span>}
        </span>
      </button>
      <Button variant="ghost" size="icon" className="mx-1 h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive" aria-label={`Quitar ${g.title} de la lista`} title="Quitar de la lista" onClick={onRemove}><Trash2 className="h-5 w-5" /></Button>
    </li>
  );
}
