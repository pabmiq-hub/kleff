// @ts-nocheck
// Per-event games catalogue: the organizer picks games from the KLEFF library
// and decides whether participants can see them at /juegos-slow-friending.
// Saves on its own so it never interferes with the rest of the settings form.
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, Copy, Dices, Loader2, Plus, Search, X } from "lucide-react";
import { Button } from "@/konektum/ui/button";
import { Input } from "@/konektum/ui/input";
import { Label } from "@/konektum/ui/label";
import { Switch } from "@/konektum/ui/switch";
import { Textarea } from "@/konektum/ui/textarea";
import { useToast } from "@/konektum/hooks/use-toast";
import { supabase } from "@/konektum/supabase";
import { listLudoteca } from "@/lib/ludoteca.functions";
import { getLudoyaImageUrl } from "@/lib/ludoya-image";
import { MAX_EVENT_GAMES, gamesPath, normalizeGameIds } from "@/konektum/lib/eventGames";

const fold = (s: string) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function EventGamesCatalogEditor({ eventId }: { eventId: string }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [ref, setRef] = useState(eventId);
  const [language, setLanguage] = useState("es");
  const [library, setLibrary] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [{ data }, lib] = await Promise.all([
        supabase.from("events").select("slug, language, games_catalog_enabled, games_catalog, games_catalog_note").eq("id", eventId).single(),
        listLudoteca().catch(() => ({ games: [] })),
      ]);
      if (!alive) return;
      setEnabled(data?.games_catalog_enabled === true);
      setIds(normalizeGameIds(data?.games_catalog));
      setNote(data?.games_catalog_note || "");
      setRef(data?.slug || eventId);
      setLanguage(data?.language || "es");
      setLibrary(lib.games ?? []);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [eventId]);

  const byId = useMemo(() => new Map(library.map((g) => [String(g.id).toLowerCase(), g])), [library]);
  const results = useMemo(() => {
    const q = fold(query.trim());
    if (q.length < 2) return [];
    return library.filter((g) => !ids.includes(String(g.id).toLowerCase()) && fold(g.title).includes(q)).slice(0, 8);
  }, [query, library, ids]);

  const change = (fn: () => void) => { fn(); setDirty(true); };
  const add = (id: string) => change(() => setIds((prev) => normalizeGameIds([...prev, id])));
  const remove = (id: string) => change(() => setIds((prev) => prev.filter((x) => x !== id)));
  const move = (index: number, delta: number) => change(() => setIds((prev) => {
    const next = [...prev];
    const target = index + delta;
    if (target < 0 || target >= next.length) return prev;
    [next[index], next[target]] = [next[target], next[index]];
    return next;
  }));

  const publicUrl = `https://kleff.es${gamesPath(language, ref)}`;

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from("events").update({
      games_catalog_enabled: enabled,
      games_catalog: ids,
      games_catalog_note: note.trim() || null,
    }).eq("id", eventId);
    setSaving(false);
    if (error) {
      toast({ title: "No se pudo guardar el catálogo", description: error.message, variant: "destructive" });
      return;
    }
    setDirty(false);
    toast({ title: "Catálogo de juegos guardado" });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: "No se pudo copiar el enlace", variant: "destructive" });
    }
  };

  return (
    <div className="p-4 border rounded-lg space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex-1 pr-4">
          <Label className="text-base flex items-center gap-2">
            <Dices className="w-4 h-4" /> Mostrar los juegos de este evento
          </Label>
          <p className="text-sm text-muted-foreground">
            Los participantes verán solo los juegos que elijas aquí, en la página de juegos y en los correos de confirmación y recordatorio.
          </p>
        </div>
        <Switch checked={enabled} disabled={loading} onCheckedChange={(v) => change(() => setEnabled(v))} />
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Cargando…</p>
      ) : (
        <>
          <div className="space-y-2">
            <Label htmlFor="games-search">Añadir juegos de la ludoteca</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                id="games-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Busca por nombre…"
                className="pl-9"
                disabled={ids.length >= MAX_EVENT_GAMES}
              />
            </div>
            {query.trim().length >= 2 && (
              <ul className="border rounded-md divide-y max-h-72 overflow-y-auto">
                {results.length === 0 && <li className="p-3 text-sm text-muted-foreground">Sin resultados.</li>}
                {results.map((g) => (
                  <li key={g.id}>
                    <button
                      type="button"
                      onClick={() => add(String(g.id))}
                      className="w-full flex items-center gap-3 p-2 text-left hover:bg-muted min-h-11"
                    >
                      {g.thumbnail_url || g.image_url ? (
                        <img src={getLudoyaImageUrl(g.thumbnail_url ?? g.image_url)} alt="" loading="lazy" className="w-9 h-9 rounded object-contain bg-muted shrink-0" />
                      ) : <span className="w-9 h-9 rounded bg-muted shrink-0" />}
                      <span className="flex-1 min-w-0 text-sm font-medium truncate">{g.title}</span>
                      <Plus className="w-4 h-4 shrink-0" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <Label>Juegos seleccionados ({ids.length})</Label>
            {ids.length === 0 ? (
              <p className="text-sm text-muted-foreground">Todavía no has elegido ningún juego. Sin juegos, la página no se muestra.</p>
            ) : (
              <ul className="space-y-2">
                {ids.map((id, i) => {
                  const g = byId.get(id);
                  return (
                    <li key={id} className="flex items-center gap-2 border rounded-md p-2">
                      {g && (g.thumbnail_url || g.image_url) ? (
                        <img src={getLudoyaImageUrl(g.thumbnail_url ?? g.image_url)} alt="" loading="lazy" className="w-9 h-9 rounded object-contain bg-muted shrink-0" />
                      ) : <span className="w-9 h-9 rounded bg-muted shrink-0" />}
                      <span className="flex-1 min-w-0 text-sm font-medium truncate">{g ? g.title : "Juego no disponible en la ludoteca"}</span>
                      <Button type="button" variant="ghost" size="icon" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="w-4 h-4" /></Button>
                      <Button type="button" variant="ghost" size="icon" aria-label="Bajar" disabled={i === ids.length - 1} onClick={() => move(i, 1)}><ArrowDown className="w-4 h-4" /></Button>
                      <Button type="button" variant="ghost" size="icon" aria-label="Quitar" onClick={() => remove(id)}><X className="w-4 h-4" /></Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="games-note">Nota para los participantes (opcional)</Label>
            <Textarea
              id="games-note"
              value={note}
              maxLength={600}
              rows={3}
              onChange={(e) => change(() => setNote(e.target.value))}
              placeholder="Ej.: Estaremos en la primera planta. Incluye una consumición."
            />
            <p className="text-xs text-muted-foreground">Se muestra tal cual la escribas, encima de los juegos.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={save} disabled={saving || !dirty}>
              {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Guardar juegos
            </Button>
            <Button type="button" variant="outline" onClick={copy}>
              {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
              Copiar enlace
            </Button>
            <a href={gamesPath(language, ref)} target="_blank" rel="noopener noreferrer" className="text-sm underline underline-offset-4 break-all">
              {publicUrl.replace("https://", "")}
            </a>
          </div>
          {dirty && <p className="text-xs text-amber-600">Hay cambios sin guardar en los juegos.</p>}
        </>
      )}
    </div>
  );
}
