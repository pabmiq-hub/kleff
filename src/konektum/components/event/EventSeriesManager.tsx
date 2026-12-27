// @ts-nocheck
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/konektum/ui/card";
import { Button } from "@/konektum/ui/button";
import { Input } from "@/konektum/ui/input";
import { Label } from "@/konektum/ui/label";
import { Switch } from "@/konektum/ui/switch";
import { Badge } from "@/konektum/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/konektum/ui/select";
import { Calendar } from "@/konektum/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/konektum/ui/popover";
import { CalendarPlus, Copy, Check, Link2, Repeat, Trash2, Loader2, Plus } from "lucide-react";
import { useToast } from "@/konektum/hooks/use-toast";
import {
  buildSeriesUrl,
  createSeries,
  createSeriesFromEvent,
  listPreviousSeriesEvents,
  createSeriesEventsFromBase,
  listSeries,
  slugifySeries,
  updateSeries,
  type EventSeries,
  type SeriesDateEntry,
} from "@/konektum/lib/eventSeries";
import { seriesError, type SeriesBaseEvent } from "@/konektum/lib/seriesRules";

interface EventSeriesManagerProps {
  /** auth user id of the organizer (events.organizer_id) */
  organizerUserId: string;
  organizerSlug?: string | null;
  /** currently linked series */
  seriesId?: string | null;
  /** base event used to clone future dates (omit when creating a new event) */
  eventId?: string | null;
  onSeriesChange: (seriesId: string | null, alreadySaved?: boolean) => void | Promise<void>;
  /** used only when there is no base event yet (creation flow) */
  pendingDates?: SeriesDateEntry[];
  onPendingDatesChange?: (dates: SeriesDateEntry[]) => void;
  compact?: boolean;
}

const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const formatDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12).toLocaleDateString("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const EventSeriesManager = ({
  organizerUserId,
  organizerSlug,
  seriesId,
  eventId,
  onSeriesChange,
  pendingDates,
  onPendingDatesChange,
  compact,
}: EventSeriesManagerProps) => {
  const { toast } = useToast();
  const [series, setSeries] = useState<EventSeries[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  const [mode, setMode] = useState<"existing" | "new" | "previous">(seriesId ? "existing" : eventId ? "previous" : "new");
  const [enabled, setEnabled] = useState(Boolean(seriesId));
  const [previousEvents, setPreviousEvents] = useState<SeriesBaseEvent[]>([]);
  const [previousId, setPreviousId] = useState("");
  const [previousQuery, setPreviousQuery] = useState("");
  const [previousLoading, setPreviousLoading] = useState(false);
  const [previousError, setPreviousError] = useState("");
  const [actionError, setActionError] = useState("");
  const previous = previousEvents.find((e) => e.id === previousId);
  const filteredPreviousEvents = previousEvents.filter((e) =>
    e.id === previousId || e.name.toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .includes(previousQuery.trim().toLocaleLowerCase("es").normalize("NFD").replace(/[\u0300-\u036f]/g, "")));
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [slugDraft, setSlugDraft] = useState("");

  const [dates, setDates] = useState<SeriesDateEntry[]>(pendingDates || []);
  const [selectedDay, setSelectedDay] = useState<Date | undefined>();
  const [selectedTime, setSelectedTime] = useState("19:30");
  const [creatingEvents, setCreatingEvents] = useState(false);

  const current = useMemo(() => series.find((s) => s.id === seriesId) || null, [series, seriesId]);
  const isRecurring = Boolean(seriesId);

  useEffect(() => {
    if (!organizerUserId) return;
    setLoading(true);
    listSeries(organizerUserId)
      .then(setSeries)
      .catch((error) => setActionError(seriesError(error, "No se pudieron cargar las series. Recarga la página.")))
      .finally(() => setLoading(false));
  }, [organizerUserId]);

  useEffect(() => {
    setSlugDraft(current?.slug || "");
    if (seriesId) { setMode("existing"); setEnabled(true); }
  }, [current?.slug, seriesId]);

  useEffect(() => {
    if (!eventId || mode !== "previous") return;
    let active = true;
    setPreviousLoading(true);
    setPreviousError("");
    listPreviousSeriesEvents(eventId)
      .then((rows) => { if (active) setPreviousEvents(rows); })
      .catch((error) => { if (active) setPreviousError(seriesError(error, "No se pudieron cargar los eventos anteriores. Recarga la página.")); })
      .finally(() => { if (active) setPreviousLoading(false); });
    return () => { active = false; };
  }, [eventId, mode]);

  const handleLink = async (value: string | null) => {
    setSaving(true);
    setActionError("");
    try {
      await onSeriesChange(value);
      if (!value) { setEnabled(false); updateDates([]); }
    } catch (error) {
      setActionError(seriesError(error, "No se pudo guardar la serie. No se ha cambiado la asociación."));
    } finally { setSaving(false); }
  };

  const updateDates = (next: SeriesDateEntry[]) => {
    setDates(next);
    onPendingDatesChange?.(next);
  };

  const handleCreateSeries = async () => {
    if (!newName.trim()) {
      toast({ title: "Falta el nombre", description: "Indica un nombre para la serie", variant: "destructive" });
      return;
    }
    if (mode === "previous" && !previousId) return;
    setSaving(true);
    setActionError("");
    try {
      const created = eventId
        ? await createSeriesFromEvent(eventId, mode === "previous" ? previousId : null, newName, newSlug || newName)
        : await createSeries(organizerUserId, newName, newSlug || newName);
      setSeries((prev) => [created, ...prev]);
      if (eventId) await onSeriesChange(created.id, true);
      else await onSeriesChange(created.id);
      setPreviousId("");
      setNewName("");
      setNewSlug("");
      toast({ title: "Serie creada", description: `${mode === "previous" ? "Ambos eventos han quedado vinculados. " : ""}Enlace compartido: /s/${created.slug}` });
    } catch (e: unknown) {
      setActionError(seriesError(e, "No se pudo crear la serie. Comprueba la conexión y recarga antes de reintentarlo."));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSlug = async () => {
    if (!current) return;
    const clean = slugifySeries(slugDraft);
    if (!clean) {
      toast({ title: "Enlace inválido", description: "Usa letras, números y guiones", variant: "destructive" });
      return;
    }
    setSaving(true);
    setActionError("");
    try {
      await updateSeries(current.id, { slug: clean });
      setSeries((prev) => prev.map((s) => (s.id === current.id ? { ...s, slug: clean } : s)));
      toast({ title: "Enlace actualizado", description: `/s/${clean}` });
    } catch (error) {
      setActionError(seriesError(error, "No se pudo guardar el enlace de la serie."));
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = () => {
    if (!current) return;
    navigator.clipboard.writeText(buildSeriesUrl(current.slug, organizerSlug));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddDate = () => {
    if (!selectedDay) return;
    const iso = toISO(selectedDay);
    if (dates.some((d) => d.date === iso && d.time === selectedTime)) return;
    updateDates([...dates, { date: iso, time: selectedTime }].sort((a, b) => a.date.localeCompare(b.date)));
    setSelectedDay(undefined);
  };

  const handleCreateFutureEvents = async () => {
    if (!eventId || !seriesId || dates.length === 0) return;
    setCreatingEvents(true);
    try {
      const ids = await createSeriesEventsFromBase(eventId, seriesId, dates);
      updateDates([]);
      toast({
        title: "Eventos creados",
        description: `Se han creado ${ids.length} evento(s) futuros de la serie con la misma configuración.`,
      });
    } catch {
      toast({ title: "Error", description: "No se pudieron crear los eventos", variant: "destructive" });
    } finally {
      setCreatingEvents(false);
    }
  };

  return (
    <Card>
      <CardHeader className={compact ? "pb-3" : undefined}>
        <CardTitle className="text-base flex items-center gap-2">
          <Repeat className="w-4 h-4" />
          Evento recurrente (serie)
        </CardTitle>
        <CardDescription>
          Reutiliza un mismo enlace para todas las ediciones. El enlace muestra la próxima fecha abierta,
          sin volver a abrir ediciones pasadas.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center justify-between rounded-lg border p-3">
          <div>
            <Label className="text-base">Marcar como evento recurrente</Label>
            <p className="text-xs text-muted-foreground">Asocia este evento a una serie con enlace compartido</p>
          </div>
          <Switch
            aria-label="Marcar como evento recurrente"
            checked={enabled || isRecurring}
            disabled={saving || creatingEvents}
            onCheckedChange={(checked) => {
              setActionError("");
              if (checked) setEnabled(true);
              else if (seriesId) void handleLink(null);
              else { setEnabled(false); updateDates([]); }
            }}
          />
        </div>

        {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
        <>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={mode === "existing" ? "default" : "outline"}
                onClick={() => { setMode("existing"); setEnabled(true); }}
                disabled={saving || loading || series.length === 0}
              >
                Asociar a serie existente
              </Button>
              <Button
                type="button"
                size="sm"
                variant={mode === "new" ? "default" : "outline"}
                onClick={() => { setMode("new"); setEnabled(true); setActionError(""); }}
                disabled={saving || isRecurring}
              >
                <Plus className="w-3 h-3 mr-1" />
                Nueva serie
              </Button>
              {eventId && !isRecurring && (
                <Button type="button" size="sm" variant={mode === "previous" ? "default" : "outline"}
                  disabled={saving} onClick={() => { setMode("previous"); setEnabled(true); setPreviousId(""); setPreviousQuery(""); setNewName(""); setNewSlug(""); setActionError(""); }}>
                  Crear serie desde un evento anterior
                </Button>
              )}
            </div>

            {mode === "existing" ? (
              <div className="space-y-2">
                <Label>Serie</Label>
                <Select value={seriesId || ""} disabled={saving} onValueChange={(v) => void handleLink(v)}>
                  <SelectTrigger aria-label="Serie">
                    <SelectValue placeholder={loading ? "Cargando..." : "Selecciona una serie"} />
                  </SelectTrigger>
                  <SelectContent>
                    {series.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} — /s/{s.slug}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {mode === "previous" && (
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="series-previous-search">Buscar evento anterior</Label>
                    <Input id="series-previous-search" type="search" value={previousQuery}
                      disabled={saving || previousLoading || !!previousError}
                      placeholder="Busca por nombre del evento"
                      onChange={(e) => setPreviousQuery(e.target.value)} />
                    <Label>Evento anterior</Label>
                    <Select value={previousId} disabled={saving || previousLoading || !!previousError} onValueChange={(id) => {
                      setPreviousId(id);
                      const selected = previousEvents.find((e) => e.id === id);
                      if (selected) { setNewName(selected.name); setNewSlug(selected.slug || slugifySeries(selected.name)); }
                    }}>
                      <SelectTrigger aria-label="Evento anterior"><SelectValue placeholder={previousLoading ? "Cargando eventos..." : "Selecciona un evento anterior"} /></SelectTrigger>
                      <SelectContent>{filteredPreviousEvents.map((e) => (
                        <SelectItem key={e.id} value={e.id}><span>{e.name} · {formatDate(e.date)}</span></SelectItem>
                      ))}</SelectContent>
                    </Select>
                    {previousError && <p role="alert" className="text-sm text-destructive">{previousError}</p>}
                    {!previousLoading && !previousError && previousEvents.length === 0 && <p className="text-sm text-muted-foreground">No hay eventos anteriores sin serie del mismo organizador.</p>}
                    {!previousLoading && !previousError && previousEvents.length > 0 && filteredPreviousEvents.length === 0 && <p className="text-sm text-muted-foreground">No hay eventos que coincidan con tu búsqueda.</p>}
                    <p className="text-xs text-muted-foreground">Selecciona una sola edición anterior. Se conservarán sus participantes, pagos, resultados y enlaces.</p>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="series-new-name">Nombre de la serie</Label>
                  <Input
                    id="series-new-name"
                    maxLength={200}
                    disabled={saving}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Slow Friending Barcelona"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="series-new-slug">URL compartida (opcional)</Label>
                  <Input
                    id="series-new-slug"
                    maxLength={100}
                    disabled={saving}
                    value={newSlug}
                    onChange={(e) => setNewSlug(e.target.value)}
                    placeholder="slow-friending-bcn"
                  />
                </div>
                <div className="md:col-span-2">
                  {mode === "previous" && previous && (
                    <p className="mb-3 text-sm">Al confirmar, «{previous.name}» y este evento quedarán en la nueva serie. No se crearán copias ni se mezclarán participantes.</p>
                  )}
                  <Button type="button" onClick={handleCreateSeries} disabled={saving || !newName.trim() || (mode === "previous" && !previousId)}>
                    {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Link2 className="w-4 h-4 mr-2" />}
                    {mode === "previous" ? "Crear serie y vincular ambos eventos" : "Crear serie"}
                  </Button>
                </div>
              </div>
            )}

            {current && (
              <div className="rounded-lg border p-3 space-y-3 bg-muted/30">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="secondary">{current.name}</Badge>
                  <span className="text-xs text-muted-foreground break-all">
                    {buildSeriesUrl(current.slug, organizerSlug)}
                  </span>
                  <Button type="button" size="sm" variant="outline" onClick={handleCopy} aria-label="Copiar enlace de la serie">
                    {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  </Button>
                </div>
                <div className="flex items-end gap-2">
                  <div className="space-y-1 flex-1">
                    <Label className="text-xs">Editar URL compartida</Label>
                    <Input value={slugDraft} onChange={(e) => setSlugDraft(e.target.value)} />
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={handleSaveSlug} disabled={saving}>
                    Guardar
                  </Button>
                </div>
              </div>
            )}

            {isRecurring && (
              <div className="space-y-3">
                <div>
                  <Label className="text-base">Próximas fechas de la serie</Label>
                  <p className="text-xs text-muted-foreground">
                    Añade varias fechas y horas para crear de golpe los próximos eventos con esta misma
                    configuración. Podrás editar después los detalles de cada uno.
                  </p>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button type="button" variant="outline" size="sm">
                        <CalendarPlus className="w-4 h-4 mr-2" />
                        {selectedDay ? formatDate(toISO(selectedDay)) : "Elegir fecha"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={selectedDay}
                        onSelect={setSelectedDay}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                  <Input
                    type="time"
                    className="w-28"
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value)}
                  />
                  <Button type="button" size="sm" variant="secondary" onClick={handleAddDate} disabled={!selectedDay}>
                    <Plus className="w-3 h-3 mr-1" />
                    Añadir fecha
                  </Button>
                </div>

                {dates.length > 0 && (
                  <div className="space-y-2">
                    {dates.map((d) => (
                      <div
                        key={`${d.date}-${d.time}`}
                        className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                      >
                        <span>
                          {formatDate(d.date)} {d.time && `· ${d.time}`}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => updateDates(dates.filter((x) => !(x.date === d.date && x.time === d.time)))}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                    {eventId ? (
                      <Button type="button" onClick={handleCreateFutureEvents} disabled={creatingEvents}>
                        {creatingEvents ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <CalendarPlus className="w-4 h-4 mr-2" />
                        )}
                        Crear {dates.length} evento(s) de la serie
                      </Button>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Estos eventos se crearán automáticamente al guardar el evento.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </>
      </CardContent>
    </Card>
  );
};

export default EventSeriesManager;
