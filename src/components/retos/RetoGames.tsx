import { konGamesAdminSearchGames, konGamesAdminAddGame, konGamesAdminDeleteGame, konGamesAdminLibrary, konGamesAdminSetMontaje } from "@/lib/kon-games.functions";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { AlertTriangle, Check, Clock, Copy, Dices, Download, KeyRound, LayoutGrid, MapPin, RefreshCw, Plus, Search, Share2, Trash2, Users } from "lucide-react";
import {
  retosAdminSearchGames, retosAdminAddGame, retosAdminDeleteGame, retosAdminLibrary, retosAdminSetMontaje,
  type RetoGame, type RetoLibraryGame,
} from "@/lib/retos.functions";
import {
  DURATION_BUCKETS, MONTAJE_PASSWORD_MIN, PLAYER_BUCKETS, WEIGHT_BUCKETS, gameKey, gamesChecklist, gamesCsv, matchesLibraryFilters,
  playersLabel, shelfGroup, type ChecklistRow,
} from "@/lib/retos";
import { getLudoyaImageUrl } from "@/lib/ludoya-image";
import { describeLocation, type LocationFields } from "@/components/ludoteca/LocationBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const err = (e: unknown) => toast.error((e as Error).message);
const locationText = (g: RetoLibraryGame) => describeLocation(g as unknown as LocationFields, "es");
const minutes = (g: RetoLibraryGame) => g.duration_minutes || g.max_playtime || null;
const httpUrl = (u: string | null | undefined) => (u && /^https?:\/\//.test(u) ? u : null);

type GameHit = Awaited<ReturnType<typeof retosAdminSearchGames>>[number];
type AddInput = { library_id?: string | null; title: string; image_url?: string | null; year?: number | null; min_players?: number | null; max_players?: number | null; duration_minutes?: number | null };

function Meta({ min, max, duration }: { min: number | null; max: number | null; duration: number | null }) {
  const players = playersLabel(min, max);
  return (
    <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
      {players && <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{players}</span>}
      {!!duration && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{duration} min</span>}
    </span>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted"}`}>
      {children}
    </button>
  );
}

type Montaje = { enabled: boolean; password: string | null; token: string | null };

export function RetoGames({ eventId, eventTitle, slug, montaje, games, reload, konektum = false }: { eventId: string; eventTitle: string; slug: string; montaje: Montaje; games: RetoGame[]; reload: () => Promise<unknown> | void; konektum?: boolean }) {
  const search = useServerFn(konektum ? konGamesAdminSearchGames : retosAdminSearchGames);
  const add = useServerFn(konektum ? konGamesAdminAddGame : retosAdminAddGame);
  const del = useServerFn(konektum ? konGamesAdminDeleteGame : retosAdminDeleteGame);
  const loadLibrary = useServerFn(konektum ? konGamesAdminLibrary : retosAdminLibrary);
  const [library, setLibrary] = useState<RetoLibraryGame[] | null>(null);
  const [explore, setExplore] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<GameHit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<Set<string>>(new Set());

  useEffect(() => { loadLibrary().then(setLibrary).catch((e) => { setLibrary([]); err(e); }); }, [loadLibrary]);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setHits(null); setLoading(false); return; }
    let live = true;
    setLoading(true);
    const id = setTimeout(() => {
      search({ data: { q: term } }).then((r) => { if (live) setHits(r); }).catch((e) => { if (live) { setHits([]); err(e); } }).finally(() => { if (live) setLoading(false); });
    }, 350);
    return () => { live = false; clearTimeout(id); };
  }, [q, search]);

  const libByKey = useMemo(() => new Map((library ?? []).map((g) => [gameKey(g.title), g])), [library]);
  const selectedByKey = useMemo(() => new Map(games.map((g) => [gameKey(g.title), g])), [games]);
  const missing = library ? games.filter((g) => konektum ? !library.some(l => l.id === (g as RetoGame & {library_id?:string|null}).library_id) : !libByKey.has(gameKey(g.title))).length : 0;

  const withBusy = async (key: string, fn: () => Promise<unknown>) => {
    if (busy.has(key)) return;
    setBusy((s) => new Set(s).add(key));
    try { await fn(); await reload(); } catch (e) { err(e); } finally { setBusy((s) => { const n = new Set(s); n.delete(key); return n; }); }
  };
  const addGame = (g: AddInput) => withBusy(gameKey(g.title), () => add({ data: { eventId, ...g, image_url: httpUrl(g.image_url) } }));
  const toggleLibrary = (g: RetoLibraryGame) => {
    const existing = selectedByKey.get(gameKey(g.title));
    return withBusy(gameKey(g.title), () => existing
      ? del({ data: { id: existing.id } })
      : add({ data: { eventId, ...(konektum ? {library_id:g.id} : {}), title: g.title, image_url: httpUrl(g.image_url), year: g.year_published, min_players: g.min_players, max_players: g.max_players, duration_minutes: minutes(g) } }));
  };

  const rows = (): ChecklistRow[] => games.map((g) => {
    const lib = konektum ? library?.find(l => l.id === (g as RetoGame & {library_id?:string|null}).library_id) : libByKey.get(gameKey(g.title));
    const detail = lib ? locationText(lib) : null;
    return { title: g.title, group: lib ? shelfGroup(lib.shelf, detail!) : null, detail, players: playersLabel(g.min_players, g.max_players), duration: g.duration_minutes };
  });
  const share = async () => {
    const text = gamesChecklist(eventTitle, rows());
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: `Juegos · ${eventTitle}`, text }); return; } catch { /* cancelado */ }
    }
    try { await navigator.clipboard.writeText(text); toast.success("Lista copiada, ordenada por ubicación"); } catch { window.prompt("Copia la lista", text); }
  };
  const downloadCsv = () => {
    const url = URL.createObjectURL(new Blob(["\ufeff" + gamesCsv(rows())], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `juegos-${gameKey(eventTitle).replace(/ /g, "-") || "reto"}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{konektum ? "Los participantes ven solo los juegos seleccionados, por orden alfabético y sin ubicaciones, cuando activas el catálogo." : "Los juegos que añadas aquí aparecen en la pestaña «Juegos» del panel de cada participante, por orden alfabético y sin ubicación. Si la lista está vacía, la pestaña no se muestra."}</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setExplore(true)}><LayoutGrid className="mr-1 h-4 w-4" />Explorar la ludoteca</Button>
        <Button variant="outline" disabled={!games.length || !library} onClick={share}><Share2 className="mr-1 h-4 w-4" />Compartir lista</Button>
        <Button variant="outline" disabled={!games.length || !library} onClick={downloadCsv}><Download className="mr-1 h-4 w-4" />Excel (CSV)</Button>
      </div>

      <MontajeLink konektum={konektum} eventId={eventId} slug={slug} montaje={montaje} reload={reload} />

      <div className="space-y-2 rounded-lg border bg-muted/40 p-3">
        <Label htmlFor="reto-game-search">Buscar un juego por nombre (ludoteca y Ludoya)</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="reto-game-search" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Catan, Wingspan, Dixit…" autoComplete="off" />
        </div>
        {loading && <p className="text-xs text-muted-foreground">Buscando…</p>}
        {!loading && hits && (
          <ul className="max-h-80 divide-y overflow-y-auto rounded-md border bg-background">
            {hits.map((g) => {
              const lib = konektum ? library?.find(l => l.id === (g as GameHit & {library_id?:string|null}).library_id) : libByKey.get(gameKey(g.title));
              const inLibrary = library ? !!lib : g.source === "club";
              const added = selectedByKey.has(gameKey(g.title));
              return (
                <li key={`${g.source}-${g.title}-${g.year ?? ""}-${g.image_url}`}>
                  <button type="button" disabled={added} className="flex w-full items-center gap-3 p-2 text-left hover:bg-muted disabled:opacity-60" onClick={() => { void addGame(g).then(() => setQ("")); }}>
                    <img src={getLudoyaImageUrl(g.image_url)} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded bg-muted object-contain" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{g.title}{g.year ? <span className="ml-2 text-xs font-normal text-muted-foreground">{g.year}</span> : null}</span>
                      {inLibrary
                        ? <Badge variant="secondary" className="mt-1 gap-1 font-normal"><MapPin className="h-3 w-3" />En la ludoteca{lib ? ` · ${locationText(lib)}` : ""}</Badge>
                        : <Badge variant="outline" className="mt-1 gap-1 border-destructive/50 font-normal text-destructive"><AlertTriangle className="h-3 w-3" />No está en la ludoteca</Badge>}
                    </span>
                    {added ? <Check className="h-4 w-4 shrink-0 text-primary" /> : <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />}
                  </button>
                </li>
              );
            })}
            <li>
              <button type="button" className="flex w-full items-center gap-3 p-2 text-left text-sm hover:bg-muted" onClick={() => { void addGame({ title: q.trim() }).then(() => setQ("")); }}>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded bg-muted"><Dices className="h-5 w-5 text-muted-foreground" /></span>
                <span className="min-w-0 flex-1">{hits.length ? "¿No está? " : "No hay juegos con ese nombre. "}Añadir «{q.trim()}» sin imagen</span>
                <Plus className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            </li>
          </ul>
        )}
      </div>

      {missing > 0 && (
        <p className="flex items-center gap-2 rounded-md border border-destructive/40 p-2 text-sm"><AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />{missing === 1 ? "1 juego de la lista no está en la ludoteca: habrá que traerlo." : `${missing} juegos de la lista no están en la ludoteca: habrá que traerlos.`}</p>
      )}

      <div className="divide-y rounded-lg border bg-card">
        {!games.length && <p className="p-4 text-sm text-muted-foreground">Aún no hay juegos en este reto.</p>}
        {games.map((g) => {
          const lib = konektum ? library?.find(l => l.id === (g as RetoGame & {library_id?:string|null}).library_id) : libByKey.get(gameKey(g.title));
          return (
            <div key={g.id} className="flex items-center gap-3 p-3">
              {g.image_url ? <img src={getLudoyaImageUrl(g.image_url)} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded bg-muted object-contain" /> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded bg-muted"><Dices className="h-5 w-5 text-muted-foreground" /></span>}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="truncate font-medium">{g.title}{g.year_published ? <span className="ml-2 text-xs font-normal text-muted-foreground">{g.year_published}</span> : null}</div>
                <Meta min={g.min_players} max={g.max_players} duration={g.duration_minutes} />
                {library && (lib
                  ? <Badge variant="secondary" className="gap-1 font-normal"><MapPin className="h-3 w-3" />{locationText(lib)}</Badge>
                  : <Badge variant="outline" className="gap-1 border-destructive/50 font-normal text-destructive"><AlertTriangle className="h-3 w-3" />No está en la ludoteca</Badge>)}
              </div>
              <Button size="icon" variant="ghost" title="Quitar" onClick={() => { if (confirm(`¿Quitar «${g.title}» de este reto?`)) void withBusy(gameKey(g.title), () => del({ data: { id: g.id } })); }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          );
        })}
      </div>

      <Explorer open={explore} onOpenChange={setExplore} library={library} selected={selectedByKey} busy={busy} onToggle={toggleLibrary} />
    </div>
  );
}

function MontajeLink({ eventId, slug, montaje, reload, konektum }: { eventId: string; slug: string; montaje: Montaje; reload: () => Promise<unknown> | void; konektum?: boolean }) {
  const setMontaje = useServerFn(konektum ? konGamesAdminSetMontaje : retosAdminSetMontaje);
  const [password, setPassword] = useState(montaje.password ?? "");
  const [saving, setSaving] = useState(false);
  useEffect(() => { setPassword(montaje.password ?? ""); }, [montaje.password]);
  const url = `https://kleff.es/${konektum ? "konektum" : "retos"}/${slug}/montaje`;
  const run = async (data: { enabled: boolean; password?: string; rotate?: boolean }, done: string) => {
    setSaving(true);
    try { await setMontaje({ data: { eventId, ...data } }); await reload(); toast.success(done); } catch (e) { err(e); } finally { setSaving(false); }
  };
  const copy = async (text: string, done: string) => {
    try { await navigator.clipboard.writeText(text); toast.success(done); } catch { window.prompt("Copia el texto", text); }
  };
  const changed = password.trim() !== (montaje.password ?? "");
  return (
    <div className="space-y-3 rounded-lg border p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-medium"><KeyRound className="h-4 w-4" />Enlace privado de montaje</div>
          <p className="text-sm text-muted-foreground">Una página para el equipo con estos juegos y su ubicación en la ludoteca, para ir marcando los que ya están preparados. Solo se abre con la contraseña.</p>
        </div>
        <Switch checked={montaje.enabled} disabled={saving} aria-label="Activar el enlace privado de montaje"
          onCheckedChange={(on) => void run({ enabled: on }, on ? "Enlace de montaje activado" : "Enlace de montaje apagado")} />
      </div>
      {montaje.enabled && (
        <>
          <div className="space-y-1">
            <Label htmlFor="reto-montaje-pass">Contraseña</Label>
            <div className="flex gap-2">
              <Input id="reto-montaje-pass" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={40} autoComplete="off" className="font-mono" />
              <Button variant="outline" disabled={saving || !changed || password.trim().length < MONTAJE_PASSWORD_MIN} onClick={() => void run({ enabled: true, password: password.trim() }, "Contraseña cambiada")}>Guardar</Button>
            </div>
            <p className="text-xs text-muted-foreground">Mínimo {MONTAJE_PASSWORD_MIN} caracteres. Al cambiarla, quien ya había entrado tendrá que escribir la nueva.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => void copy(`Juegos y ubicaciones del reto: ${url}\nContraseña: ${montaje.password}`, "Enlace y contraseña copiados")}><Copy className="mr-1 h-4 w-4" />Copiar enlace y contraseña</Button>
            <Button variant="outline" size="sm" onClick={() => void copy(`${url}#k=${montaje.token}`, "Enlace de acceso directo copiado")}><Copy className="mr-1 h-4 w-4" />Copiar acceso directo</Button>
            <Button variant="ghost" size="sm" disabled={saving} onClick={() => { if (confirm("Los enlaces de acceso directo ya compartidos dejarán de funcionar. ¿Renovar?")) void run({ enabled: true, rotate: true }, "Acceso directo renovado"); }}><RefreshCw className="mr-1 h-4 w-4" />Renovar acceso directo</Button>
          </div>
          <p className="text-xs text-muted-foreground">{url} · El acceso directo abre la lista sin pedir contraseña: compártelo solo con el equipo.</p>
        </>
      )}
    </div>
  );
}

const PAGE = 60;
function Explorer({ open, onOpenChange, library, selected, busy, onToggle }: {
  open: boolean; onOpenChange: (o: boolean) => void; library: RetoLibraryGame[] | null;
  selected: Map<string, RetoGame>; busy: Set<string>; onToggle: (g: RetoLibraryGame) => void;
}) {
  const [q, setQ] = useState("");
  const [players, setPlayers] = useState<string[]>([]);
  const [duration, setDuration] = useState<string[]>([]);
  const [weight, setWeight] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [onlyAdded, setOnlyAdded] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const flip = (set: (fn: (v: string[]) => string[]) => void, k: string) => set((v) => (v.includes(k) ? v.filter((x) => x !== k) : [...v, k]));
  const allTypes = useMemo(() => [...new Set((library ?? []).map((g) => g.bgg_type).filter((t): t is string => !!t))].sort((a, b) => a.localeCompare(b, "es")), [library]);
  const filtered = useMemo(() => (library ?? []).filter((g) =>
    matchesLibraryFilters({ ...g, duration_minutes: minutes(g) }, { q, players, duration, weight, types }) && (!onlyAdded || selected.has(gameKey(g.title)))),
    [library, q, players, duration, weight, types, onlyAdded, selected]);
  useEffect(() => { setLimit(PAGE); }, [q, players, duration, weight, types, onlyAdded]);
  const active = players.length + duration.length + weight.length + types.length + (onlyAdded ? 1 : 0) + (q.trim() ? 1 : 0);
  const clear = () => { setQ(""); setPlayers([]); setDuration([]); setWeight([]); setTypes([]); setOnlyAdded(false); };
  const group = (label: string, children: React.ReactNode) => (
    <div className="flex flex-wrap items-center gap-1.5"><span className="w-20 shrink-0 text-xs font-medium text-muted-foreground">{label}</span>{children}</div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[92dvh] max-w-5xl flex-col gap-3 p-4 sm:p-6">
        <DialogHeader><DialogTitle>Ludoteca KLEFF · {selected.size} {selected.size === 1 ? "juego elegido" : "juegos elegidos"}</DialogTitle></DialogHeader>
        <div className="space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre…" autoComplete="off" />
          </div>
          {group("Jugadores", PLAYER_BUCKETS.map((b) => <Chip key={b.key} active={players.includes(b.key)} onClick={() => flip(setPlayers, b.key)}>{b.label}</Chip>))}
          {group("Duración", DURATION_BUCKETS.map((b) => <Chip key={b.key} active={duration.includes(b.key)} onClick={() => flip(setDuration, b.key)}>{b.label}</Chip>))}
          {group("Dificultad", WEIGHT_BUCKETS.map((b) => <Chip key={b.key} active={weight.includes(b.key)} onClick={() => flip(setWeight, b.key)}>{b.label}</Chip>))}
          {allTypes.length > 0 && group("Tipo", allTypes.map((t) => <Chip key={t} active={types.includes(t)} onClick={() => flip(setTypes, t)}>{t}</Chip>))}
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Chip active={onlyAdded} onClick={() => setOnlyAdded((v) => !v)}>Solo elegidos</Chip>
            <span>{library ? `${filtered.length} ${filtered.length === 1 ? "juego" : "juegos"}` : "Cargando la ludoteca…"}</span>
            {active > 0 && <button type="button" className="underline" onClick={clear}>Quitar filtros</button>}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto rounded-md border bg-muted/30 p-2">
          {library && !filtered.length && <p className="p-4 text-sm text-muted-foreground">Ningún juego de la ludoteca coincide. Si no está en el club, búscalo por nombre fuera de esta ventana para añadirlo desde Ludoya.</p>}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {filtered.slice(0, limit).map((g) => {
              const key = gameKey(g.title);
              const on = selected.has(key);
              return (
                <button key={g.id} type="button" aria-pressed={on} disabled={busy.has(key)} onClick={() => onToggle(g)}
                  className={`relative flex flex-col rounded-lg border bg-card p-2 text-left transition-shadow hover:shadow-md disabled:opacity-60 ${on ? "border-primary ring-2 ring-primary" : ""}`}>
                  <span className={`absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full border ${on ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground"}`}>
                    {on ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </span>
                  {g.image_url ? <img src={getLudoyaImageUrl(g.image_url)} alt="" loading="lazy" className="aspect-square w-full rounded bg-muted object-contain" /> : <span className="grid aspect-square w-full place-items-center rounded bg-muted"><Dices className="h-6 w-6 text-muted-foreground" /></span>}
                  <span className="mt-2 line-clamp-2 text-sm font-medium leading-tight">{g.title}</span>
                  <span className="mt-1"><Meta min={g.min_players} max={g.max_players} duration={minutes(g)} /></span>
                  <span className="mt-1 flex items-start gap-1 text-[11px] text-muted-foreground"><MapPin className="mt-0.5 h-3 w-3 shrink-0" />{locationText(g)}</span>
                </button>
              );
            })}
          </div>
          {filtered.length > limit && <div className="pt-3 text-center"><Button variant="outline" size="sm" onClick={() => setLimit((n) => n + PAGE)}>Ver más ({filtered.length - limit})</Button></div>}
        </div>
        <div className="flex justify-end"><Button onClick={() => onOpenChange(false)}>Hecho</Button></div>
      </DialogContent>
    </Dialog>
  );
}
