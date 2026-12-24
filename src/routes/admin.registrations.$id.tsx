import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Save, Trash2, GripVertical, Loader2, Mail, X, Eye, Globe, EyeOff, Send, CalendarClock, Megaphone, CreditCard, UserRoundX } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  adminGetForm, adminUpdateForm, adminDuplicateEdition, adminUpsertQuestion, adminDeleteQuestion,
  adminReorderQuestions, adminListResponses, adminUpdateResponse, adminDeleteResponse,
  adminSendReminder, adminPreviewEmails, adminSendPaymentReminder,
  adminPreviewAnnouncement, adminSendAnnouncement, adminListAnnouncements,
  type RegistrationQuestion, type RegistrationForm, type RegistrationResponse,
  type RegistrationAnnouncement, type AnnouncementBlocks,
} from "@/lib/registrations.functions";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ImagePicker } from "@/components/cms/ImagePicker";
import { RichTextEditor } from "@/components/cms/RichTextEditor";
import { normalizeHighlights, plainTextToHtml, DEFAULT_LEGAL_HTML, HIGHLIGHT_PRESETS, type HighlightRow } from "@/lib/registrations-content";
import { useAdminAccess } from "@/hooks/useAdminAccess";
import { MAX_EXTRA_SESSIONS, normalizeExtraSessions, type ExtraSession } from "@/lib/registrations-sessions";
import { ExclusionDialog } from "@/components/registrations/ExclusionDialog";

export const Route = createFileRoute("/admin/registrations/$id")({
  head: () => ({ meta: [{ title: "Editar inscripción — Admin KLEFF" }, { name: "description", content: "Gestiona el formulario y los participantes de un evento de KLEFF." }, { property: "og:title", content: "Editar inscripción — Admin KLEFF" }, { property: "og:description", content: "Gestión de formularios y participantes de KLEFF." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: RegistrationEditor,
});

function RegistrationEditor() {
  const { id } = Route.useParams();
  const getForm = useServerFn(adminGetForm);
  const updateFn = useServerFn(adminUpdateForm);
  const { isSuperAdmin, access } = useAdminAccess();
  const [data, setData] = useState<{ form: RegistrationForm; questions: RegistrationQuestion[] } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [togglingPub, setTogglingPub] = useState(false);


  useEffect(() => {
    let cancelled = false;
    getForm({ data: { id } })
      .then((res) => { if (!cancelled) setData(res as { form: RegistrationForm; questions: RegistrationQuestion[] }); })
      .catch((e) => { if (!cancelled) setLoadError((e as Error).message); });
    return () => { cancelled = true; };
  }, [id, getForm]);

  if (loadError) return <div className="text-red-600 p-6">Error: {loadError}</div>;
  if (!data) return <div className="p-6 text-ink/60 flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Cargando…</div>;
  const { form, questions } = data;
  const isPublished = form.is_published;

  const togglePublish = async () => {
    setTogglingPub(true);
    try {
      await updateFn({ data: { id: form.id, patch: { is_published: !isPublished } } });
      setData((d) => d ? { ...d, form: { ...d.form, is_published: !isPublished } } : d);
      toast.success(!isPublished ? "Inscripción publicada" : "Despublicada (vuelve a borrador)");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setTogglingPub(false);
    }
  };

  const canEditResponses =
    isSuperAdmin ||
    (access?.permisos ?? []).some(
      (p) =>
        p.recurso === "inscripcion" &&
        (!p.recurso_id || p.recurso_id === id) &&
        (p.nivel === "escritura" || p.nivel === "completo"),
    );

  if (!isSuperAdmin) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <h1 className="text-2xl font-display font-semibold text-ink">{form.title || form.slug}</h1>
          <p className="text-sm text-ink/60 mt-1">
            {canEditResponses
              ? "Listado de personas inscritas. Puedes marcar pagos, editar invitados y guardar notas."
              : "Listado de personas inscritas (solo lectura)."}
          </p>
        </div>
        <ResponsesPanel form={form} questions={questions} readOnly={!canEditResponses} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/admin/registrations" className="inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><ArrowLeft className="h-4 w-4" /> Volver</Link>

      <div className="rounded-2xl border border-ink/10 bg-white p-5 flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${isPublished ? "bg-coral text-white" : "bg-ink/10 text-ink/70"}`}>
              {isPublished ? "Publicado" : "Borrador"}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-ink/5 text-ink/70">
              {form.kind === "external" ? "Enlace externo" : "Formulario nativo"}
            </span>
            <code className="text-xs text-ink/50">/{form.slug}</code>
          </div>
          <h1 className="text-2xl font-display font-semibold text-ink truncate">{form.title || form.slug}</h1>
          <p className="text-sm text-ink/60 mt-1">
            {isPublished
              ? "Visible para el público. Puedes seguir editando: los cambios se guardan al instante."
              : "Solo tú puedes verlo. Termina de configurarlo y publícalo cuando esté listo."}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isPublished && (
            <a href={`/${form.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg border border-ink/15 text-ink hover:bg-ink/5">
              <Eye className="h-4 w-4" /> Ver pública
            </a>
          )}
          {form.kind === "form" && (
            <Button
              variant="outline"
              disabled={togglingPub}
              onClick={async () => {
                const isClosed = !!form.closes_at && new Date(form.closes_at) < new Date();
                const next = isClosed ? null : new Date().toISOString();
                setTogglingPub(true);
                try {
                  await updateFn({ data: { id: form.id, patch: { closes_at: next } } });
                  setData((d) => d ? { ...d, form: { ...d.form, closes_at: next } } : d);
                  toast.success(isClosed ? "Inscripciones abiertas de nuevo" : "Inscripciones cerradas: nadie más podrá apuntarse");
                } catch (e) {
                  toast.error((e as Error).message);
                } finally {
                  setTogglingPub(false);
                }
              }}
            >
              {form.closes_at && new Date(form.closes_at) < new Date() ? "🔒 Cerradas · Abrir" : "Cerrar inscripciones"}
            </Button>
          )}
          <Button onClick={togglePublish} disabled={togglingPub} className={isPublished ? "bg-ink/10 hover:bg-ink/20 text-ink" : "bg-coral hover:bg-coral/90 text-white"}>
            {togglingPub ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : isPublished ? <EyeOff className="h-4 w-4 mr-2" /> : <Globe className="h-4 w-4 mr-2" />}
            {isPublished ? "Despublicar" : "Publicar"}
          </Button>
        </div>
      </div>

      {form.kind === "form" && (
        <EditionsPanel
          formId={form.id}
          editions={(data as { editions?: Array<{ id: string; slug: string; title: string; event_date: string | null; is_published: boolean }> }).editions ?? []}
        />
      )}

      <Tabs defaultValue="settings" className="w-full">
        <TabsList className="bg-ink/5 border border-ink/10">
          <TabsTrigger value="settings">Ajustes</TabsTrigger>
          {form.kind === "form" && <TabsTrigger value="comms">Comunicación</TabsTrigger>}
          {form.kind === "form" && <TabsTrigger value="announcements">Comunicados</TabsTrigger>}
          {form.kind === "form" && <TabsTrigger value="responses">Inscritos</TabsTrigger>}
        </TabsList>
        <TabsContent value="settings" className="mt-4">
          <FormSettings
            form={form}
            questions={questions}
            onSaved={(patched) => setData((d) => d ? { ...d, form: { ...d.form, ...patched } } : d)}
          />
        </TabsContent>
        {form.kind === "form" && (
          <>
            <TabsContent value="comms" className="mt-4">
              <CommunicationSettings form={form} onSaved={(patched) => setData((d) => d ? { ...d, form: { ...d.form, ...patched } } : d)} />
            </TabsContent>
            <TabsContent value="announcements" className="mt-4">
              <AnnouncementsPanel form={form} />
            </TabsContent>
            <TabsContent value="responses" className="mt-4">
              <ResponsesPanel form={form} questions={questions} />
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function FormSettings({ form, questions, onSaved }: { form: RegistrationForm; questions: RegistrationQuestion[]; onSaved: (patched: Partial<RegistrationForm>) => void }) {
  const updateFn = useServerFn(adminUpdateForm);
  const [state, setState] = useState(form);
  const [saving, setSaving] = useState(false);
  const [notifyInput, setNotifyInput] = useState(form.notify_emails.join(", "));

  const set = <K extends keyof RegistrationForm>(k: K, v: RegistrationForm[K]) => setState((s) => ({ ...s, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      const emails = notifyInput.split(",").map((e) => e.trim()).filter(Boolean);
      const res = await updateFn({
        data: {
          id: form.id,
          patch: {
            slug: state.slug,
            title: state.title,
            description: state.description,
            description_html: state.description_html,
            highlights: syncDateHighlight(normalizeHighlights(state.highlights), state.event_date, state.extra_sessions),
            legal_info_html: state.legal_info_html,
            legal_info_enabled: state.legal_info_enabled,
            cover_image_url: state.cover_image_url,
            cover_position: state.cover_position,
            external_iframe_height: state.external_iframe_height,
            external_mode: state.external_mode,
            external_url: state.external_url,
            payment_required: state.payment_required,
            payment_amount_cents: state.payment_amount_cents,
            payment_currency: state.payment_currency,
            payment_instructions: state.payment_instructions,
            payment_reminder_enabled: !!state.payment_reminder_enabled,
            payment_reminder_hours: state.payment_reminder_hours === 48 ? 48 : 24,
            max_responses: state.max_responses,
            closes_at: state.closes_at,
            confirmation_message: state.confirmation_message,
            notify_emails: emails,
            event_date: state.event_date,
            event_location: state.event_location,
            extra_sessions: (state.extra_sessions ?? []).filter((x) => x.starts_at),
            allow_guests: state.allow_guests,
            max_guests_per_response: state.max_guests_per_response,
          },
        },
      });
      const n = (res as { rescheduled?: number })?.rescheduled ?? 0;
      toast.success(n > 0 ? `Cambios guardados · ${n} recordatorios reprogramados con los nuevos datos` : "Cambios guardados");
      onSaved({ ...state, notify_emails: emails });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const isExternal = form.kind === "external";

  return (
    <div className="space-y-6">
      <Card title="URL pública">
        <Row label="Slug">
          <Input value={state.slug} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} className="bg-white border-ink/15 text-ink" />
          <p className="text-xs text-ink/50 mt-1">Disponible en <code className="text-coral">kleff.es/{state.slug}</code></p>
        </Row>
      </Card>

      <Card title="Contenido">
        <Row label="Título"><Input value={state.title} onChange={(e) => set("title", e.target.value)} className="bg-white border-ink/15 text-ink" /></Row>
        <Row label="Descripción">
          <RichTextEditor
            value={state.description_html ?? (state.description ? plainTextToHtml(state.description) : "")}
            onChange={(html) => set("description_html", html)}
            placeholder="Describe el evento: qué haremos, para quién es, qué incluye…"
          />
        </Row>
        <Row label="Categorías destacadas">
          <HighlightsEditor
            value={syncDateHighlight(normalizeHighlights(state.highlights), state.event_date, state.extra_sessions)}
            onChange={(rows) => set("highlights", rows as RegistrationForm["highlights"])}
            form={state}
            setField={set}
          />
        </Row>
        <Row label="Información legal">
          <LegalInfoEditor
            html={state.legal_info_html}
            enabled={state.legal_info_enabled !== false}
            onChangeHtml={(html) => set("legal_info_html", html)}
            onToggle={(v) => set("legal_info_enabled", v)}
          />
        </Row>
        {!isExternal && (
          <Row label="Mensaje de confirmación"><Textarea rows={2} value={state.confirmation_message ?? ""} onChange={(e) => set("confirmation_message", e.target.value || null)} className="bg-white border-ink/15 text-ink" placeholder="Te confirmamos tu plaza por email…" /></Row>
        )}
        <Row label="Imagen de cabecera">
          <ImagePicker
            url={state.cover_image_url ?? undefined}
            onChange={(url) => set("cover_image_url", url || null)}
            height="h-40"
            label="Subir cabecera"
          />
          <p className="text-xs text-ink/50 mt-2">
            Tamaño recomendado: <strong>1920 × 640 px</strong> (ratio 3:1, mínimo 1200 px de ancho, &lt; 500 KB).
          </p>
          {state.cover_image_url && (
            <CoverFocusPicker
              url={state.cover_image_url}
              position={state.cover_position || "center center"}
              onChange={(pos) => set("cover_position", pos)}
            />
          )}
        </Row>
      </Card>

      {isExternal && (
        <Card title="Enlace externo">
          <Row label="Modo">
            <Select value={state.external_mode ?? "redirect"} onValueChange={(v) => set("external_mode", v as "redirect" | "iframe")}>
              <SelectTrigger className="bg-white border-ink/15 text-ink"><SelectValue /></SelectTrigger>
              <SelectContent className="bg-white border-ink/15 text-ink">
                <SelectItem value="redirect">Redirigir a URL externa</SelectItem>
                <SelectItem value="iframe">Embeder en la página</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="URL externa"><Input value={state.external_url ?? ""} onChange={(e) => set("external_url", e.target.value || null)} placeholder="https://…" className="bg-white border-ink/15 text-ink" /></Row>
          {state.external_mode === "iframe" && (
            <Row label="Altura inicial del iframe (px)">
              <Input
                type="number"
                min={400}
                max={20000}
                step={100}
                value={state.external_iframe_height ?? 3200}
                onChange={(e) => set("external_iframe_height", e.target.value ? Number(e.target.value) : 3200)}
                className="bg-white border-ink/15 text-ink"
              />
              <p className="text-xs text-ink/50 mt-1">Altura inicial del iframe. El iframe crece automáticamente en formularios multi-paso al pasar de paso. Si aun así se corta, sube este valor (ej. 5000–8000). Valor típico Google Forms: 3200–4500 px.</p>
            </Row>
          )}
        </Card>
      )}

      {!isExternal && (
        <>
          <Card title="Pago e inscripciones">
            <div className="flex items-center gap-3">
              <Switch checked={!!state.payment_required} onCheckedChange={(v) => set("payment_required", v)} />
              <Label className="text-ink text-sm">Este evento requiere pago</Label>
            </div>
            <p className="text-xs text-ink/50 mt-1">
              Al activarlo aparece la columna «Pago» y el botón «Marcar pagado» en la pestaña Inscritos.
            </p>
            {state.payment_required && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Row label="Precio por persona (€)">
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      value={state.payment_amount_cents != null ? (state.payment_amount_cents / 100).toFixed(2) : ""}
                      onChange={(e) => set("payment_amount_cents", e.target.value === "" ? null : Math.max(0, Math.round(Number(e.target.value) * 100)))}
                      className="bg-white border-ink/15 text-ink"
                      placeholder="5.00"
                    />
                  </Row>
                  <Row label="Moneda">
                    <Select value={state.payment_currency || "EUR"} onValueChange={(v) => set("payment_currency", v)}>
                      <SelectTrigger className="bg-white border-ink/15 text-ink"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-white border-ink/15 text-ink">
                        <SelectItem value="EUR">EUR (€)</SelectItem>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="GBP">GBP (£)</SelectItem>
                      </SelectContent>
                    </Select>
                  </Row>
                </div>
                <Row label="Instrucciones de pago">
                  <Textarea
                    rows={3}
                    value={state.payment_instructions ?? ""}
                    onChange={(e) => set("payment_instructions", e.target.value || null)}
                    className="bg-white border-ink/15 text-ink"
                    placeholder="Bizum al 600 000 000 indicando tu nombre, o en efectivo al llegar."
                  />
                  <p className="text-xs text-ink/50 mt-1">Se muestran en la página pública y en el correo de confirmación.</p>
                </Row>
                <div className="rounded-lg border border-ink/10 p-3 space-y-3">
                  <label className="flex items-center justify-between gap-3">
                    <span className="text-sm text-ink">
                      Recordatorio automático de pago pendiente
                      <span className="block text-xs text-ink/50">Se envía solo a quien aún no haya pagado. Si lo marcas como pagado antes, se cancela.</span>
                    </span>
                    <Switch checked={!!state.payment_reminder_enabled} onCheckedChange={(v) => set("payment_reminder_enabled", v)} />
                  </label>
                  {state.payment_reminder_enabled && (
                    <Row label="Enviar tras la inscripción">
                      <Select value={String(state.payment_reminder_hours === 48 ? 48 : 24)} onValueChange={(v) => set("payment_reminder_hours", Number(v))}>
                        <SelectTrigger className="bg-white border-ink/15 text-ink"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-white border-ink/15 text-ink">
                          <SelectItem value="24">A las 24 horas</SelectItem>
                          <SelectItem value="48">A las 48 horas</SelectItem>
                        </SelectContent>
                      </Select>
                    </Row>
                  )}
                </div>
              </div>
            )}
          </Card>


          <Card title="Notificaciones">
            <Row label="Emails para notificar nuevas inscripciones (separados por coma)">
              <Input value={notifyInput} onChange={(e) => setNotifyInput(e.target.value)} placeholder="info@kleff.es, admin@kleff.es" className="bg-white border-ink/15 text-ink" />
              <p className="text-xs text-ink/50 mt-1 flex items-center gap-1"><Mail className="h-3 w-3" /> El envío automático requiere configurar Lovable Emails (lo añadiremos en una fase posterior).</p>
            </Row>
          </Card>
        </>
      )}

      {!isExternal && (
        <Card title="Preguntas del formulario">
          <QuestionsEditor formId={form.id} initial={questions} eventDate={state.event_date} allowGuests={state.allow_guests} />
        </Card>
      )}

      <div className="sticky bottom-4 flex justify-end">
        <Button onClick={save} disabled={saving} className="bg-coral hover:bg-coral/90">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />} Guardar cambios
        </Button>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-ink/10 bg-white p-5 space-y-4">
      <h3 className="font-display text-lg text-ink">{title}</h3>
      {children}
    </section>
  );
}
function Row({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      {label && <label className="text-xs uppercase tracking-wider text-ink/60 block">{label}</label>}
      {children}
    </div>
  );
}

// ----------------- Questions Editor -----------------

const QUESTION_TYPES = [
  { v: "text", l: "Texto corto" }, { v: "textarea", l: "Texto largo" },
  { v: "email", l: "Email" }, { v: "phone", l: "Teléfono" }, { v: "number", l: "Número" },
  { v: "select", l: "Desplegable" }, { v: "radio", l: "Opción única" }, { v: "checkbox", l: "Opción múltiple" },
  { v: "date", l: "Fecha" }, { v: "file", l: "Archivo" },
] as const;

function QuestionsEditor({ formId, initial, eventDate, allowGuests }: { formId: string; initial: RegistrationQuestion[]; eventDate: string | null; allowGuests: boolean }) {
  const [questions, setQuestions] = useState(initial);
  const upsertFn = useServerFn(adminUpsertQuestion);
  const deleteFn = useServerFn(adminDeleteQuestion);
  const reorderFn = useServerFn(adminReorderQuestions);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const creatingGuests = useRef(false);

  // The guests question is managed automatically by the "Permitir invitados" switch.
  useEffect(() => {
    if (creatingGuests.current) return;
    const all = questions.filter((q) => q.special === "guests");
    const existing = all[0];

    // Remove any duplicates that may have been created before.
    if (allowGuests && all.length > 1) {
      creatingGuests.current = true;
      const extra = all.slice(1);
      void (async () => {
        try {
          for (const q of extra) await deleteFn({ data: { id: q.id } });
          setQuestions((qs) => qs.filter((q) => !extra.some((e) => e.id === q.id)));
        } catch (e) { toast.error((e as Error).message); } finally { creatingGuests.current = false; }
      })();
      return;
    }

    if (!allowGuests) {
      if (all.length === 0) return;
      creatingGuests.current = true;
      void (async () => {
        try {
          for (const q of all) await deleteFn({ data: { id: q.id } });
          setQuestions((qs) => qs.filter((q) => q.special !== "guests"));
        } catch (e) { toast.error((e as Error).message); } finally { creatingGuests.current = false; }
      })();
      return;
    }
    if (existing) return;
    creatingGuests.current = true;
    void (async () => {
      try {
        const base = {
          form_id: formId, position: questions.length, type: "number" as const, required: true,
          label: "¿Vienes con alguien?", options: [], special: "guests" as const, hide_after_wednesday: false,
        };
        const { id } = await upsertFn({ data: base });
        setQuestions((qs) => qs.some((q) => q.special === "guests") ? qs : [...qs, { id, help: null, ...base }]);
      } catch (e) { toast.error((e as Error).message); } finally { creatingGuests.current = false; }
    })();
  }, [allowGuests, questions, formId, upsertFn, deleteFn]);



  const onDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const fixed = ["full_name", "contact_email", "phone"];
    const pinned = questions.filter((q) => fixed.includes(q.special ?? ""));
    const movable = questions.filter((q) => !fixed.includes(q.special ?? ""));
    const oldIndex = movable.findIndex((q) => q.id === active.id);
    const newIndex = movable.findIndex((q) => q.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    // Keep the local `position` in sync, otherwise a later save would resend a stale order.
    const reordered = arrayMove(movable, oldIndex, newIndex).map((q, idx) => ({ ...q, position: idx }));
    setQuestions([...pinned, ...reordered]);
    try {
      await reorderFn({ data: { form_id: formId, orderedIds: reordered.map((q) => q.id) } });
    } catch (e) { toast.error((e as Error).message); }
  };

  const addQuestion = async () => {
    try {
      const { id } = await upsertFn({
        data: {
          form_id: formId, position: questions.length, type: "text", required: false,
          label: "Nueva pregunta", options: [],
        },
      });
      setQuestions((qs) => [...qs, { id, form_id: formId, position: qs.length, type: "text", required: false, label: "Nueva pregunta", help: null, options: [], special: null, hide_after_wednesday: false }]);
    } catch (e) { toast.error((e as Error).message); }
  };

  const updateQuestion = async (q: RegistrationQuestion) => {
    setQuestions((qs) => qs.map((x) => x.id === q.id ? q : x));
    try {
      await upsertFn({
        data: {
          id: q.id, form_id: formId, position: q.position, type: q.type, required: q.required,
          label: q.label, help: q.help, options: q.options,
          special: q.special, hide_after_wednesday: q.hide_after_wednesday,
        },
      });
    } catch (e) { toast.error((e as Error).message); }
  };

  const removeQuestion = async (id: string) => {
    if (!confirm("¿Eliminar esta pregunta?")) return;
    try {
      await deleteFn({ data: { id } });
      setQuestions((qs) => qs.filter((q) => q.id !== id));
    } catch (e) { toast.error((e as Error).message); }
  };

  const coreOrder = ["full_name", "contact_email", "phone"];
  const core = coreOrder
    .map((s) => questions.find((q) => q.special === s))
    .filter(Boolean) as RegistrationQuestion[];
  const rest = questions.filter((q) => !coreOrder.includes(q.special ?? ""));

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-ink/10 bg-ink/[0.03] p-4 space-y-2">
        <p className="text-sm font-medium text-ink">Preguntas fijas (siempre las primeras, en este orden)</p>
        <ol className="text-sm text-ink/70 list-decimal pl-5 space-y-0.5">
          {core.map((q) => <li key={q.id}>{q.label}</li>)}
        </ol>
        <p className="text-xs text-ink/50">Se crean automáticamente en todos los formularios y no se pueden borrar ni reordenar.</p>
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={rest.map((q) => q.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-3">
            {rest.map((q) => (
              <SortableQuestion key={q.id} q={q} eventDate={eventDate} allowGuests={allowGuests} onChange={updateQuestion} onRemove={() => removeQuestion(q.id)} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <Button onClick={addQuestion} variant="outline" className="border-ink/20 text-ink hover:bg-ink/10 w-full">
        <Plus className="h-4 w-4 mr-2" /> Añadir pregunta
      </Button>
    </div>
  );
}

function SortableQuestion({ q, eventDate, allowGuests, onChange, onRemove }: { q: RegistrationQuestion; eventDate: string | null; allowGuests: boolean; onChange: (q: RegistrationQuestion) => void; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: q.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  const needsOptions = q.type === "select" || q.type === "radio" || q.type === "checkbox";

  if (q.special === "guests") {
    return (
      <div ref={setNodeRef} style={style} className="rounded-lg border border-ink/10 bg-ink/[0.03] p-4">
        <div className="flex items-start gap-3">
          <button {...attributes} {...listeners} className="cursor-grab touch-none text-ink/40 hover:text-ink mt-1"><GripVertical className="h-4 w-4" /></button>
          <div className="flex-1">
            <p className="text-sm font-medium text-ink">¿Vienes con alguien?</p>
            <p className="text-xs text-ink/60 mt-1">Pregunta automática con las opciones «Vengo solo/a», «+1», «+2»… Se muestra porque has permitido invitados y no se puede editar. Para quitarla, desactiva «Permitir invitados» en las categorías destacadas.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={setNodeRef} style={style} className="rounded-lg border border-ink/10 bg-white p-4">
      <div className="flex items-start gap-3">
        <button {...attributes} {...listeners} className="cursor-grab touch-none text-ink/40 hover:text-ink mt-2"><GripVertical className="h-4 w-4" /></button>
        <div className="flex-1 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="text-xs uppercase tracking-wider text-ink/60 mb-1 block">Etiqueta</label>
              <Input value={q.label} onChange={(e) => onChange({ ...q, label: e.target.value })} className="bg-white border-ink/15 text-ink" />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-ink/60 mb-1 block">Tipo</label>
              <Select value={q.type} onValueChange={(v) => onChange({ ...q, type: v as RegistrationQuestion["type"] })}>
                <SelectTrigger className="bg-white border-ink/15 text-ink"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-white border-ink/15 text-ink">
                  {QUESTION_TYPES.map((t) => <SelectItem key={t.v} value={t.v}>{t.l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Input placeholder="Ayuda (opcional)" value={q.help ?? ""} onChange={(e) => onChange({ ...q, help: e.target.value || null })} className="bg-white border-ink/15 text-ink" />
          {needsOptions && (
            <OptionsEditor value={q.options} onChange={(o) => onChange({ ...q, options: o })} />
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs uppercase tracking-wider text-ink/60 mb-1 block">Pregunta especial</label>
              <Select value={q.special ?? "none"} onValueChange={(v) => onChange({ ...q, special: v === "none" ? null : (v as RegistrationQuestion["special"]) })}>
                <SelectTrigger className="bg-white border-ink/15 text-ink"><SelectValue /></SelectTrigger>
                <SelectContent className="bg-white border-ink/15 text-ink">
                  <SelectItem value="none">Ninguna (normal)</SelectItem>
                  <SelectItem value="game_pick">Juegos solicitados (buscador del catálogo, hasta 5)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <div className="flex items-center gap-3 pb-2">
                <Switch checked={q.hide_after_wednesday} onCheckedChange={(v) => onChange({ ...q, hide_after_wednesday: v })} />
                <Label className="text-ink text-sm">Ocultar tras el miércoles previo (19:00)</Label>
              </div>
            </div>
          </div>
          {q.hide_after_wednesday && !eventDate && <p className="text-xs text-amber-600">Necesita una fecha de evento en Ajustes.</p>}
          <div className="flex items-center gap-3">
            <Switch checked={q.required} onCheckedChange={(v) => onChange({ ...q, required: v })} />
            <Label className="text-ink text-sm">Obligatoria</Label>
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={onRemove} className="text-ink/60 hover:text-red-400 hover:bg-red-500/10 h-8 w-8 p-0"><Trash2 className="h-3.5 w-3.5" /></Button>
      </div>
    </div>
  );
}

function OptionsEditor({ value, onChange }: { value: RegistrationQuestion["options"]; onChange: (v: RegistrationQuestion["options"]) => void }) {
  const add = () => onChange([...value, { value: `opt-${value.length + 1}`, label: "" }]);
  return (
    <div className="space-y-2 border-l-2 border-coral/30 pl-3">
      <p className="text-xs uppercase tracking-wider text-ink/60">Opciones</p>
      {value.map((o, idx) => (
        <div key={idx} className="grid grid-cols-12 gap-2">
          <Input placeholder="valor" value={o.value} onChange={(e) => { const c = [...value]; c[idx] = { ...o, value: e.target.value }; onChange(c); }} className="col-span-4 bg-white border-ink/15 text-ink text-xs" />
          <Input placeholder="Etiqueta" value={o.label} onChange={(e) => { const c = [...value]; c[idx] = { ...o, label: e.target.value }; onChange(c); }} className="col-span-7 bg-white border-ink/15 text-ink text-xs" />
          <Button size="sm" variant="ghost" onClick={() => onChange(value.filter((_, i) => i !== idx))} className="col-span-1 h-8 w-8 p-0 text-ink/60 hover:text-red-400"><X className="h-3 w-3" /></Button>
        </div>
      ))}
      <Button size="sm" variant="ghost" onClick={add} className="text-ink/70 hover:text-ink hover:bg-ink/10 text-xs"><Plus className="h-3 w-3 mr-1" /> Añadir opción</Button>
    </div>
  );
}

// ----------------- Responses Panel -----------------

function ResponsesPanel({ form, questions, readOnly }: { form: RegistrationForm; questions: RegistrationQuestion[]; readOnly?: boolean }) {
  const formId = form.id;
  const paymentRequired = !!form.payment_required;
  const maxGuests = form.allow_guests ? Math.max(1, form.max_guests_per_response ?? 1) : 0;
  const listFn = useServerFn(adminListResponses);
  const updateFn = useServerFn(adminUpdateResponse);
  const deleteFn = useServerFn(adminDeleteResponse);
  const [responses, setResponses] = useState<RegistrationResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [reminderTarget, setReminderTarget] = useState<{ responseId?: string; count: number } | null>(null);
  const payReminderFn = useServerFn(adminSendPaymentReminder);
  const [sendingPay, setSendingPay] = useState(false);

  const reload = async () => {
    setLoading(true);
    try {
      const res = await listFn({ data: { form_id: formId } });
      setResponses(res.responses);
    } finally { setLoading(false); }
  };
  useEffect(() => { void reload(); }, [formId]); // eslint-disable-line react-hooks/exhaustive-deps

  const downloadCsv = () => {
    const headers = ["fecha", "email", "invitados", "personas", "estado_pago", ...questions.map((q) => q.label || q.id)];
    const rows = responses.map((r) => [
      new Date(r.created_at).toLocaleString("es-ES"),
      r.email_contact ?? "",
      String(r.guests_count ?? 0),
      String(1 + (r.guests_count ?? 0)),
      r.payment_status,
      ...questions.map((q) => answerToText(r.data?.[q.id])),
    ]);
    const csv = [headers, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `inscripciones-${formId}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const exportHeaders = () => ["Fecha", "Email", "Invitados", "Personas", "Estado de pago", ...questions.map((q) => q.label || q.id)];
  const exportRows = () => responses.map((r) => [
    new Date(r.created_at).toLocaleString("es-ES"),
    r.email_contact ?? "",
    String(r.guests_count ?? 0),
    String(1 + (r.guests_count ?? 0)),
    r.payment_status,
    ...questions.map((q) => answerToText(r.data?.[q.id])),
  ]);
  const exportName = () => `inscritos-${(form.slug || formId).toLowerCase().replace(/\s+/g, "-")}`;

  const downloadExcel = async () => {
    const XLSX = await import("xlsx");
    const data = responses.map((r) => {
      const row: Record<string, string> = {
        "Fecha": new Date(r.created_at).toLocaleString("es-ES"),
        "Email": r.email_contact ?? "",
        "Invitados": String(r.guests_count ?? 0),
        "Personas": String(1 + (r.guests_count ?? 0)),
        "Estado de pago": r.payment_status,
      };
      questions.forEach((q) => { row[q.label || q.id] = answerToText(r.data?.[q.id]); });
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(data);
    ws["!cols"] = exportHeaders().map((h) => ({ wch: Math.max(12, Math.min(40, h.length + 4)) }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inscritos");
    XLSX.writeFile(wb, `${exportName()}.xlsx`);
  };

  const downloadPdf = async () => {
    const [{ jsPDF }, autoTableMod] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
    const autoTable = (autoTableMod as { default?: unknown }).default ?? autoTableMod;
    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(14);
    doc.text(`Inscritos — ${form.title || form.slug}`, 14, 14);
    doc.setFontSize(9);
    doc.text(`Generado el ${new Date().toLocaleString("es-ES")} · ${responses.length} inscripciones`, 14, 20);
    (autoTable as (d: unknown, o: unknown) => void)(doc, {
      startY: 24,
      head: [exportHeaders()],
      body: exportRows(),
      styles: { fontSize: 7, cellPadding: 1.5 },
      headStyles: { fillColor: [240, 110, 90] },
    });
    doc.save(`${exportName()}.pdf`);
  };

  if (loading) return <p className="text-ink/60 text-sm">Cargando respuestas…</p>;

  const active = responses.filter((r) => !r.cancelled_at && r.email_contact);
  const pendingPay = active.filter((r) => r.payment_status === "pending");
  const totalAttendees = responses.reduce((n, r) => n + (r.cancelled_at ? 0 : 1 + (r.guests_count ?? 0)), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="text-sm text-ink/70">
          {responses.length} respuesta{responses.length === 1 ? "" : "s"} · <strong>{totalAttendees} participante{totalAttendees === 1 ? "" : "s"}</strong>
        </p>
        <div className="flex gap-2">
          {!readOnly && (
            <Button
              size="sm"
              variant="outline"
              className="border-ink/20 text-ink hover:bg-ink/10"
              disabled={!active.length}
              onClick={() => setReminderTarget({ count: active.length })}
            >
              <Mail className="h-4 w-4 mr-2" /> Enviar recordatorio a todos
            </Button>
          )}
          {!readOnly && paymentRequired && (
            <Button
              size="sm"
              variant="outline"
              className="border-ink/20 text-ink hover:bg-ink/10"
              disabled={!pendingPay.length || sendingPay}
              onClick={async () => {
                if (!confirm(`¿Enviar recordatorio de pago a ${pendingPay.length} persona${pendingPay.length === 1 ? "" : "s"} con el pago pendiente?`)) return;
                setSendingPay(true);
                try {
                  const res = await payReminderFn({ data: { form_id: formId } });
                  toast.success(`Recordatorio de pago enviado a ${res.sent} persona${res.sent === 1 ? "" : "s"}`);
                } catch (e) { toast.error((e as Error).message); }
                finally { setSendingPay(false); }
              }}
            >
              <Mail className="h-4 w-4 mr-2" /> Recordar pago a pendientes ({pendingPay.length})
            </Button>
          )}
          <Button size="sm" onClick={downloadCsv} variant="outline" className="border-ink/20 text-ink hover:bg-ink/10" disabled={!responses.length}>CSV</Button>
          <Button size="sm" onClick={() => void downloadExcel()} variant="outline" className="border-ink/20 text-ink hover:bg-ink/10" disabled={!responses.length}>Excel</Button>
          <Button size="sm" onClick={() => void downloadPdf()} variant="outline" className="border-ink/20 text-ink hover:bg-ink/10" disabled={!responses.length}>PDF</Button>
        </div>
      </div>
      {responses.length === 0 ? (
        <p className="text-ink/60 text-sm">Aún no hay inscripciones recibidas.</p>
      ) : (
        <ResponsesTable
          responses={responses}
          questions={questions}
          paymentRequired={paymentRequired}
          maxGuests={maxGuests}
          readOnly={readOnly}
          onReminder={(id) => setReminderTarget({ responseId: id, count: 1 })}
          onUpdate={async (id, patch) => {
            try {
              await updateFn({ data: { id, ...patch } });
              setResponses((rs) => rs.map((x) => x.id === id ? { ...x, ...patch } as RegistrationResponse : x));
              return true;
            } catch (e) { toast.error((e as Error).message); return false; }
          }}
          onDelete={async (id) => {
            if (!confirm("¿Eliminar esta respuesta?")) return;
            try {
              await deleteFn({ data: { id } });
              setResponses((rs) => rs.filter((x) => x.id !== id));
            } catch (e) { toast.error((e as Error).message); }
          }}
        />
      )}

      <ReminderDialog
        formId={formId}
        target={reminderTarget}
        onClose={() => setReminderTarget(null)}
      />
    </div>
  );
}

function ReminderDialog({ formId, target, onClose }: {
  formId: string;
  target: { responseId?: string; count: number } | null;
  onClose: () => void;
}) {
  const previewFn = useServerFn(adminPreviewEmails);
  const sendFn = useServerFn(adminSendReminder);
  const [html, setHtml] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setHtml(null);
    if (!target) return;
    const payload: { form_id: string; response_id?: string } = { form_id: formId };
    if (target.responseId) payload.response_id = target.responseId;
    previewFn({ data: payload })
      .then((res) => setHtml((res as { reminder: { html: string } }).reminder.html))
      .catch((e) => toast.error((e as Error).message));
  }, [target, formId]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async () => {
    if (!target) return;
    setSending(true);
    try {
      const payload: { form_id: string; response_id?: string } = { form_id: formId };
      if (target.responseId) payload.response_id = target.responseId;
      const res = await sendFn({ data: payload });
      toast.success(`Recordatorio enviado a ${(res as { sent: number }).sent} persona(s)`);
      onClose();
    } catch (e) { toast.error((e as Error).message); } finally { setSending(false); }
  };

  return (
    <Dialog open={!!target} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="bg-white border-ink/15 text-ink max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {target?.responseId ? "Reenviar recordatorio a esta persona" : `Enviar recordatorio a ${target?.count ?? 0} participante(s)`}
          </DialogTitle>
        </DialogHeader>
        {html ? (
          <iframe title="Previsualización del recordatorio" srcDoc={html} className="w-full h-[460px] rounded-lg border border-ink/10 bg-white" />
        ) : (
          <p className="text-sm text-ink/60 flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Generando previsualización…</p>
        )}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={send} disabled={sending || !html} className="bg-coral hover:bg-coral/90">
            {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />} Enviar ahora
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function columnLabel(q: RegistrationQuestion) {
  if (q.special === "game_pick") return "Juegos solicitados";
  if (q.special === "guests") return "¿Viene con alguien?";
  return q.label;
}

function ResponsesTable({ responses, questions, paymentRequired, maxGuests, readOnly, onUpdate, onDelete, onReminder }: {
  responses: RegistrationResponse[];
  questions: RegistrationQuestion[];
  paymentRequired?: boolean;
  maxGuests: number;
  readOnly?: boolean;
  onUpdate: (id: string, patch: { payment_status?: RegistrationResponse["payment_status"]; internal_notes?: string | null; guests_count?: number }) => Promise<boolean>;
  onDelete: (id: string) => void;
  onReminder: (id: string) => void;
}) {
  const [notesFor, setNotesFor] = useState<string | null>(null);
  const { isSuperAdmin } = useAdminAccess();
  const [exclusionEmail, setExclusionEmail] = useState<string | null>(null);
  const cols = questions.filter((q) => q.special !== "contact_email");

  return (
    <div className="overflow-x-auto rounded-lg border border-ink/10 bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-ink/10 bg-ink/[0.03] text-left">
            <th className="px-3 py-2 text-xs uppercase tracking-wider text-ink/60 font-medium whitespace-nowrap">Fecha</th>
            <th className="px-3 py-2 text-xs uppercase tracking-wider text-ink/60 font-medium whitespace-nowrap">Email</th>
            <th className="px-3 py-2 text-xs uppercase tracking-wider text-ink/60 font-medium whitespace-nowrap">Personas</th>
            {cols.map((q) => (
              <th key={q.id} className="px-3 py-2 text-xs uppercase tracking-wider text-ink/60 font-medium">{columnLabel(q)}</th>
            ))}
            {paymentRequired && <th className="px-3 py-2 text-xs uppercase tracking-wider text-ink/60 font-medium whitespace-nowrap">Pago</th>}
            <th className="px-3 py-2" />
          </tr>
        </thead>
        <tbody>
          {responses.map((r) => {
            const data = (r.data ?? {}) as Record<string, unknown>;
            const guests = r.guests_count ?? 0;
            const cancelled = Boolean(r.cancelled_at);
            return (
              <>
                <tr key={r.id} className={`border-b border-ink/5 align-top ${cancelled ? "opacity-50" : ""}`}>
                  <td className="px-3 py-2 text-xs text-ink/60 whitespace-nowrap">{new Date(r.created_at).toLocaleString("es-ES")}</td>
                  <td className="px-3 py-2 text-ink font-medium whitespace-nowrap">{r.email_contact ?? "—"}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-ink/80">
                    {maxGuests > 0 && !cancelled && !readOnly ? (
                      <Select value={String(guests)} onValueChange={(v) => onUpdate(r.id, { guests_count: Number(v) })}>
                        <SelectTrigger className="bg-white border-ink/15 text-ink h-8 text-xs w-28"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-white border-ink/15 text-ink">
                          {Array.from({ length: maxGuests + 1 }, (_, n) => (
                            <SelectItem key={n} value={String(n)}>{n === 0 ? "1 (sola)" : `${1 + n} (+${n})`}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      guests > 0 ? `${1 + guests} (+${guests})` : "1"
                    )}
                  </td>
                  {cols.map((q) => (
                    <td key={q.id} className="px-3 py-2 text-ink/80">
                      {q.special === "game_pick"
                        ? <GameCell value={data[q.id]} />
                        : q.special === "guests"
                          ? (guests > 0 ? `+${guests}` : "Viene solo/a")
                          : (answerToText(data[q.id]) || <span className="text-ink/30">—</span>)}
                    </td>
                  ))}
                  {paymentRequired && (
                    <td className="px-3 py-2 whitespace-nowrap">
                      {r.payment_status === "refunded" ? (
                        <span className="text-xs text-ink/60">Reembolsado</span>
                      ) : (
                        <Button
                          size="sm"
                          disabled={readOnly || cancelled}
                          onClick={async () => {
                            const next = r.payment_status === "paid" ? "pending" : "paid";
                            if (await onUpdate(r.id, { payment_status: next })) toast.success(next === "paid" ? "Marcado como pagado" : "Marcado como pendiente");
                          }}
                          title={r.payment_status === "paid" ? "Haz clic para deshacer" : "Marcar como pagado"}
                          className={`h-8 text-xs gap-1 ${r.payment_status === "paid" ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "bg-white border border-ink/20 text-ink hover:bg-emerald-50"}`}
                        >
                          <CreditCard className="h-3.5 w-3.5" />
                          {r.payment_status === "paid" ? "Pagado" : "Marcar pagado"}
                        </Button>
                      )}
                    </td>
                  )}
                  <td className="px-3 py-2 whitespace-nowrap">
                    {!readOnly && (
                      <>
                        {!cancelled && r.email_contact && (
                          <Button size="sm" variant="ghost" onClick={() => onReminder(r.id)} title="Reenviar recordatorio" className="h-8 w-8 p-0 text-ink/60 hover:text-coral"><Mail className="h-3.5 w-3.5" /></Button>
                        )}
                        {isSuperAdmin && r.email_contact && <Button size="icon" variant="ghost" title="Excluir de invitaciones" aria-label={`Excluir de invitaciones a ${r.email_contact}`} onClick={() => setExclusionEmail(r.email_contact)}><UserRoundX className="h-4 w-4" /></Button>}
                        <Button size="sm" variant="ghost" onClick={() => setNotesFor((n) => n === r.id ? null : r.id)} className={`h-8 px-2 text-xs hover:text-ink ${r.internal_notes ? "text-coral font-semibold" : "text-ink/60"}`}>Notas{r.internal_notes ? " •" : ""}</Button>
                        <Button size="sm" variant="ghost" onClick={() => onDelete(r.id)} className="text-ink/60 hover:text-red-400 hover:bg-red-500/10 h-8 w-8 p-0"><Trash2 className="h-3.5 w-3.5" /></Button>
                      </>
                    )}
                  </td>
                </tr>
                {notesFor === r.id && (
                  <tr key={`${r.id}-notes`} className="border-b border-ink/5 bg-ink/[0.02]">
                    <td colSpan={cols.length + (paymentRequired ? 5 : 4)} className="px-3 py-2">
                      <NotesCell response={r} onSave={async (notes) => { if (await onUpdate(r.id, { internal_notes: notes })) toast.success("Notas guardadas"); }} />
                    </td>
                  </tr>
                )}
              </>
            );
          })}
        </tbody>
      </table>
      {isSuperAdmin && <ExclusionDialog open={exclusionEmail !== null} initialEmail={exclusionEmail ?? ""} onOpenChange={(open) => { if (!open) setExclusionEmail(null); }} />}
    </div>
  );
}

function NotesCell({ response, onSave }: { response: RegistrationResponse; onSave: (notes: string | null) => Promise<void> }) {
  const [notes, setNotes] = useState(response.internal_notes ?? "");
  const [saving, setSaving] = useState(false);
  const dirty = notes !== (response.internal_notes ?? "");
  const save = async () => {
    if (!dirty) return;
    setSaving(true);
    try { await onSave(notes.trim() ? notes : null); } finally { setSaving(false); }
  };
  return (
    <div className="flex gap-2 items-start">
      <Textarea
        rows={2}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Notas internas…"
        className="bg-white border-ink/15 text-ink text-sm flex-1"
      />
      <Button size="sm" onClick={save} disabled={!dirty || saving} className="h-9">
        {saving ? "Guardando…" : dirty ? "Guardar" : "Guardado"}
      </Button>
    </div>
  );
}

function GameCell({ value }: { value: unknown }) {
  const list = (Array.isArray(value) ? value : value ? [value] : []) as unknown[];
  if (!list.length) return <span className="text-ink/30">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {list.map((g, i) => {
        const obj = typeof g === "object" && g ? (g as Record<string, unknown>) : null;
        const name = obj ? String(obj.name ?? "") : String(g);
        const img = obj ? String(obj.imageUrl ?? "") : "";
        return (
          <span key={i} className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
            {img ? <img src={img} alt="" loading="lazy" className="h-4 w-4 rounded object-cover" /> : <span>🎲</span>}
            <span className="max-w-[180px] truncate">{name}</span>
          </span>
        );
      })}
    </div>
  );
}

function answerToText(v: unknown): string {
  if (v == null || v === "") return "";
  if (Array.isArray(v)) return v.map((x) => answerToText(x)).filter(Boolean).join(", ");
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    return String(o.name ?? o.label ?? o.title ?? JSON.stringify(o));
  }
  return String(v);
}

function CoverFocusPicker({ url, position, onChange }: { url: string; position: string; onChange: (pos: string) => void }) {
  const parsed = parsePosition(position);
  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    onChange(`${x.toFixed(0)}% ${y.toFixed(0)}%`);
  };
  return (
    <div className="mt-3 space-y-2">
      <p className="text-xs font-medium text-ink/70">Foco visible (haz clic en la zona que quieres que se vea siempre)</p>
      <div
        onClick={handleClick}
        className="relative w-full h-48 rounded-lg border border-ink/15 bg-cover cursor-crosshair overflow-hidden"
        style={{ backgroundImage: `url(${url})`, backgroundPosition: position }}
        title="Haz clic para fijar el foco"
      >
        <div
          className="absolute w-6 h-6 -ml-3 -mt-3 rounded-full border-2 border-white shadow-lg pointer-events-none"
          style={{ left: `${parsed.x}%`, top: `${parsed.y}%`, background: "rgba(225,90,80,0.7)" }}
        />
        <div className="absolute inset-0 ring-1 ring-inset ring-black/10" />
      </div>
      <div className="flex items-center gap-2 text-xs text-ink/60">
        <span>Posición: <code className="text-coral">{position}</code></span>
        <button type="button" onClick={() => onChange("center center")} className="ml-auto underline hover:text-ink">Centrar</button>
      </div>
    </div>
  );
}

function parsePosition(pos: string): { x: number; y: number } {
  if (!pos || pos === "center center" || pos === "center") return { x: 50, y: 50 };
  const m = pos.match(/(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%/);
  if (m) return { x: Number(m[1]), y: Number(m[2]) };
  return { x: 50, y: 50 };
}

// ----------------- Communication -----------------

const REMINDER_CHOICES: { hours: number; label: string }[] = [
  { hours: 168, label: "1 semana antes" },
  { hours: 72, label: "72 h antes" },
  { hours: 48, label: "48 h antes" },
  { hours: 24, label: "24 h antes" },
  { hours: 12, label: "12 h antes" },
  { hours: 4, label: "4 h antes" },
  { hours: 2, label: "2 h antes" },
];

function CommunicationSettings({ form, onSaved }: { form: RegistrationForm; onSaved: (patched: Partial<RegistrationForm>) => void }) {
  const updateFn = useServerFn(adminUpdateForm);
  const previewFn = useServerFn(adminPreviewEmails);
  const reminderFn = useServerFn(adminSendReminder);
  const [state, setState] = useState(form);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [preview, setPreview] = useState<{ confirmation: { html: string }; reminder: { html: string } } | null>(null);
  const [tab, setTab] = useState<"confirmation" | "reminder">("confirmation");

  const set = <K extends keyof RegistrationForm>(k: K, v: RegistrationForm[K]) => setState((s) => ({ ...s, [k]: v }));
  const offsets: number[] = Array.isArray(state.reminder_offsets_hours) && state.reminder_offsets_hours.length
    ? state.reminder_offsets_hours
    : [72, 48, 24];

  const loadPreview = async () => {
    try {
      const res = await previewFn({ data: { form_id: form.id } });
      setPreview(res as { confirmation: { html: string }; reminder: { html: string } });
    } catch (e) { toast.error((e as Error).message); }
  };
  useEffect(() => { void loadPreview(); }, [form.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    setSaving(true);
    try {
      const patch = {
        send_confirmation_email: state.send_confirmation_email,
        confirmation_email_subject: state.confirmation_email_subject,
        confirmation_email_body: state.confirmation_email_body,
        reminder_enabled: state.reminder_enabled,
        reminder_subject: state.reminder_subject,
        reminder_body: state.reminder_body,
        reminder_offsets_hours: offsets,
      };
      await updateFn({ data: { id: form.id, patch } });
      onSaved(patch);
      toast.success("Comunicación guardada");
      await loadPreview();
    } catch (e) { toast.error((e as Error).message); } finally { setSaving(false); }
  };

  const sendNow = async () => {
    if (!confirm("¿Enviar el recordatorio ahora a todos los inscritos activos?")) return;
    setSending(true);
    try {
      const res = await reminderFn({ data: { form_id: form.id } });
      toast.success(`Recordatorio enviado a ${(res as { sent: number }).sent} persona(s)`);
    } catch (e) { toast.error((e as Error).message); } finally { setSending(false); }
  };

  return (
    <div className="space-y-6">
      <Card title="Correo de confirmación">
        <Row>
          <div className="flex items-center gap-3">
            <Switch checked={state.send_confirmation_email} onCheckedChange={(v) => set("send_confirmation_email", v)} />
            <Label className="text-ink">Enviar correo de confirmación al inscribirse</Label>
          </div>
        </Row>
        <Row label="Asunto"><Input value={state.confirmation_email_subject ?? ""} onChange={(e) => set("confirmation_email_subject", e.target.value || null)} placeholder={`Inscripción confirmada · ${form.title}`} className="bg-white border-ink/15 text-ink" /></Row>
        <Row label="Texto">
          <Textarea rows={5} value={state.confirmation_email_body ?? ""} onChange={(e) => set("confirmation_email_body", e.target.value || null)} className="bg-white border-ink/15 text-ink" />
          <p className="text-xs text-ink/50 mt-1">Variables: {"{{nombre}}"}, {"{{titulo}}"}, {"{{fecha}}"}, {"{{ubicacion}}"}, {"{{invitados}}"}</p>
        </Row>
      </Card>

      <Card title="Recordatorio del evento">
        <Row>
          <div className="flex items-center gap-3">
            <Switch checked={state.reminder_enabled} onCheckedChange={(v) => set("reminder_enabled", v)} />
            <Label className="text-ink">Enviar recordatorio automático</Label>
          </div>
        </Row>
        {state.reminder_enabled && (
          <Row label="¿Cuándo se envía?">
            <div className="flex flex-wrap gap-2">
              {REMINDER_CHOICES.map((c) => {
                const active = offsets.includes(c.hours);
                return (
                  <Button
                    key={c.hours}
                    type="button"
                    size="sm"
                    variant={active ? "default" : "outline"}
                    className={active ? "bg-coral hover:bg-coral/90" : "border-ink/20 text-ink"}
                    onClick={() => {
                      const next = active ? offsets.filter((h) => h !== c.hours) : [...offsets, c.hours];
                      set("reminder_offsets_hours", next.sort((a, b) => b - a));
                    }}
                  >
                    {c.label}
                  </Button>
                );
              })}
            </div>
            <p className="text-xs text-ink/50 mt-2 flex items-center gap-1">
              <CalendarClock className="h-3 w-3" />
              {offsets.length
                ? `Se programa al inscribirse y llega ${offsets.map((h) => (h % 24 === 0 && h >= 24 ? `${h / 24} día(s)` : `${h} h`)).join(", ")} antes del evento.`
                : "Selecciona al menos un momento de envío."}
              {" "}Si la persona se da de baja, sus recordatorios se cancelan.
            </p>
          </Row>
        )}
        <Row label="Asunto"><Input value={state.reminder_subject ?? ""} onChange={(e) => set("reminder_subject", e.target.value || null)} placeholder={`Nos vemos pronto · ${form.title}`} className="bg-white border-ink/15 text-ink" /></Row>
        <Row label="Texto"><Textarea rows={5} value={state.reminder_body ?? ""} onChange={(e) => set("reminder_body", e.target.value || null)} className="bg-white border-ink/15 text-ink" /></Row>
        <Button onClick={sendNow} disabled={sending} variant="outline" className="border-ink/20 text-ink hover:bg-ink/10">
          {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />} Enviar recordatorio ahora
        </Button>
      </Card>

      <Card title="Previsualización">
        <div className="flex gap-2 mb-3">
          <Button size="sm" variant={tab === "confirmation" ? "default" : "outline"} onClick={() => setTab("confirmation")} className={tab === "confirmation" ? "bg-coral hover:bg-coral/90" : "border-ink/20 text-ink"}>Confirmación</Button>
          <Button size="sm" variant={tab === "reminder" ? "default" : "outline"} onClick={() => setTab("reminder")} className={tab === "reminder" ? "bg-coral hover:bg-coral/90" : "border-ink/20 text-ink"}>Recordatorio</Button>
          <Button size="sm" variant="ghost" onClick={loadPreview} className="text-ink/70">Actualizar</Button>
        </div>
        {preview ? (
          <iframe title="Previsualización del correo" srcDoc={preview[tab].html} className="w-full h-[560px] rounded-lg border border-ink/10 bg-white" />
        ) : (
          <p className="text-sm text-ink/60 flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Generando previsualización…</p>
        )}
        <p className="text-xs text-ink/50 mt-2 flex items-center gap-1"><Mail className="h-3 w-3" /> Guarda los cambios para ver la versión actualizada.</p>
      </Card>

      <div className="sticky bottom-4 flex justify-end">
        <Button onClick={save} disabled={saving} className="bg-coral hover:bg-coral/90">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />} Guardar cambios
        </Button>
      </div>
    </div>
  );
}

function fmtEventDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("es-ES", { dateStyle: "full", timeStyle: "short", timeZone: "Europe/Madrid" });
}

/** Mantiene el texto de la categoría «Fecha» siempre en sintonía con event_date. */
/** Every date of the event as one text: the first date and then the extra ones. */
function fmtAllDates(eventDate: string | null, extras: unknown) {
  return [eventDate, ...normalizeExtraSessions(extras).map((x) => x.starts_at)]
    .map((d) => fmtEventDate(d ?? null)).filter(Boolean).join(" · ");
}

function syncDateHighlight(rows: HighlightRow[], eventDate: string | null, extras?: unknown): HighlightRow[] {
  const text = fmtAllDates(eventDate, extras);
  return rows.map((r) =>
    r.label.trim().toLowerCase().startsWith("fecha") ? { ...r, text } : r
  );
}

/** Later dates of the same event; each may have its own place. */
function ExtraDatesEditor({ value, onChange, disabled, mainLocation }: {
  value: ExtraSession[];
  onChange: (list: ExtraSession[]) => void;
  disabled: boolean;
  mainLocation: string | null;
}) {
  const patch = (i: number, p: Partial<ExtraSession>) => onChange(value.map((x, idx) => (idx === i ? { ...x, ...p } : x)));
  return (
    <div className="pt-2 border-t border-ink/10 space-y-2">
      <p className="text-xs uppercase tracking-wider text-ink/60">Más fechas del mismo evento</p>
      {value.map((x, i) => (
        <div key={i} className="grid grid-cols-1 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] gap-2 items-center">
          <Input
            type="datetime-local"
            aria-label={`Fecha y hora ${i + 2}`}
            value={toLocalInput(x.starts_at || null)}
            onChange={(e) => patch(i, { starts_at: e.target.value ? new Date(e.target.value).toISOString() : "" })}
            className="bg-white border-ink/15 text-ink"
          />
          <Input
            aria-label={`Ubicación de la fecha ${i + 2}`}
            value={x.location ?? ""}
            onChange={(e) => patch(i, { location: e.target.value || null })}
            placeholder={mainLocation ? `Igual que la primera: ${mainLocation}` : "Ubicación de esta fecha"}
            className="bg-white border-ink/15 text-ink"
          />
          <Button type="button" variant="ghost" size="icon" aria-label={`Quitar fecha ${i + 2}`} onClick={() => onChange(value.filter((_, idx) => idx !== i))}>
            <Trash2 className="h-4 w-4 text-ink/50" />
          </Button>
        </div>
      ))}
      {value.length < MAX_EXTRA_SESSIONS && (
        <Button type="button" size="sm" variant="outline" disabled={disabled} onClick={() => onChange([...value, { starts_at: "", location: null }])}>
          <Plus className="h-4 w-4 mr-1" /> Añadir fecha
        </Button>
      )}
      <p className="text-xs text-ink/50">
        {disabled
          ? "Elige primero la fecha y hora del evento para poder añadir más fechas."
          : value.length
            ? "Una sola inscripción vale para todas las fechas. Los recordatorios salen antes de la primera y el correo de gracias y reseña, al día siguiente de la última."
            : "Para eventos de varios días: cada fecha puede tener su propia ubicación."}
      </p>
    </div>
  );
}

function HighlightsEditor({ value, onChange, form, setField }: {
  value: HighlightRow[];
  onChange: (rows: HighlightRow[]) => void;
  form: RegistrationForm;
  setField: <K extends keyof RegistrationForm>(k: K, v: RegistrationForm[K]) => void;
}) {
  const update = (i: number, patch: Partial<HighlightRow>) =>
    onChange(value.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  const kindOf = (label: string) => {
    const l = label.trim().toLowerCase();
    if (l.startsWith("fecha")) return "date" as const;
    if (l.startsWith("lugar") || l.startsWith("ubicaci")) return "place" as const;
    if (l.startsWith("plaza")) return "seats" as const;
    return "free" as const;
  };

  return (
    <div className="space-y-3">
      {value.map((row, i) => {
        const kind = kindOf(row.label);
        return (
          <div key={i} className="rounded-lg border border-ink/10 bg-ink/[0.02] p-3 space-y-2">
            <div className="flex gap-2 items-start">
              <Input value={row.emoji} onChange={(e) => update(i, { emoji: e.target.value })} className="w-16 text-center bg-white border-ink/15 text-ink" placeholder="📍" />
              <Input value={row.label} onChange={(e) => update(i, { label: e.target.value })} className="w-40 bg-white border-ink/15 text-ink" placeholder="Lugar" />
              <Input
                value={kind === "date" ? fmtAllDates(form.event_date, form.extra_sessions) : row.text}
                readOnly={kind === "date"}
                onChange={(e) => {
                  if (kind === "date") return;
                  update(i, { text: e.target.value });
                  if (kind === "place") setField("event_location", e.target.value || null);
                }}
                className={`flex-1 border-ink/15 text-ink ${kind === "date" ? "bg-ink/[0.06] cursor-not-allowed" : "bg-white"}`}
                placeholder={kind === "date" ? "Elige la fecha en el selector de abajo" : "Carrer Exemple 3, Barcelona"}
              />
              <Button type="button" variant="ghost" size="icon" onClick={() => onChange(value.filter((_, idx) => idx !== i))}>
                <Trash2 className="h-4 w-4 text-ink/50" />
              </Button>
            </div>

            {kind === "date" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <Row label="Fecha y hora del evento">
                  <Input
                    type="datetime-local"
                    value={toLocalInput(form.event_date)}
                    onChange={(e) => {
                      const iso = e.target.value ? new Date(e.target.value).toISOString() : null;
                      setField("event_date", iso);
                      update(i, { text: fmtEventDate(iso) });
                    }}
                    className="bg-white border-ink/15 text-ink"
                  />
                  <p className="text-xs text-ink/50 mt-1">Se usa en los correos, en el botón de calendario y en la pregunta con fecha límite.</p>
                </Row>
                <Row label="Cierre de inscripciones">
                  <Input
                    type="datetime-local"
                    value={toLocalInput(form.closes_at)}
                    onChange={(e) => setField("closes_at", e.target.value ? new Date(e.target.value).toISOString() : null)}
                    className="bg-white border-ink/15 text-ink"
                  />
                </Row>
              </div>
            )}

            {kind === "date" && (
              <ExtraDatesEditor
                value={form.extra_sessions ?? []}
                disabled={!form.event_date}
                mainLocation={form.event_location}
                onChange={(list) => setField("extra_sessions", list)}
              />
            )}

            {kind === "seats" && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <Row label="Número de plazas (vacío = sin límite)">
                    <Input
                      type="number"
                      min={1}
                      value={form.max_responses ?? ""}
                      onChange={(e) => {
                        const n = e.target.value ? Number(e.target.value) : null;
                        setField("max_responses", n);
                        update(i, { text: n ? `${n} plazas` : "" });
                      }}
                      className="bg-white border-ink/15 text-ink"
                    />
                  </Row>
                  {form.allow_guests && (
                    <Row label="Máximo de invitados por inscripción">
                      <Input type="number" min={1} max={20} value={form.max_guests_per_response} onChange={(e) => setField("max_guests_per_response", Number(e.target.value) || 1)} className="bg-white border-ink/15 text-ink" />
                    </Row>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <Switch checked={form.allow_guests} onCheckedChange={(v) => setField("allow_guests", v)} />
                  <Label className="text-ink text-sm">Permitir invitados (cuentan como plazas)</Label>
                </div>
                {form.allow_guests && (
                  <p className="text-xs text-ink/50">Se añade automáticamente la pregunta «¿Vienes con alguien?» (Vengo solo/a, +1, +2…). No se puede editar.</p>
                )}
              </div>
            )}
          </div>
        );
      })}
      <div className="flex flex-wrap gap-2 pt-1">
        {HIGHLIGHT_PRESETS.filter((p) => !value.some((v) => v.label.trim().toLowerCase() === p.label.toLowerCase())).map((p) => (
          <Button key={p.label} type="button" size="sm" variant="outline" onClick={() => onChange([...value, { emoji: p.emoji, label: p.label, text: p.label === "Fecha" ? fmtEventDate(form.event_date) : p.label === "Lugar" ? (form.event_location ?? "") : p.label === "Plazas" && form.max_responses ? `${form.max_responses} plazas` : "" }])}>
            <Plus className="h-3 w-3 mr-1" /> {p.emoji} {p.label}
          </Button>
        ))}
      </div>
      <p className="text-xs text-ink/50">Aparecen justo debajo de la descripción, en el orden de esta lista. Las categorías «Fecha» y «Plazas» incluyen los ajustes del evento.</p>
    </div>
  );
}

function LegalInfoEditor({ html, enabled, onChangeHtml, onToggle }: { html: string | null; enabled: boolean; onChangeHtml: (html: string) => void; onToggle: (v: boolean) => void }) {
  const [editing, setEditing] = useState(false);
  const current = html?.trim() ? html : DEFAULT_LEGAL_HTML;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <Switch checked={enabled} onCheckedChange={onToggle} />
        <span className="text-sm text-ink/70">Mostrar el bloque de información legal en la página pública</span>
      </div>
      {enabled && (
        <>
          {editing ? (
            <RichTextEditor value={current} onChange={onChangeHtml} />
          ) : (
            <div className="rounded-lg border border-ink/10 bg-white p-3 text-xs text-ink/70 blog-content" dangerouslySetInnerHTML={{ __html: current }} />
          )}
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => setEditing((v) => !v)}>
              {editing ? "Ver" : "✏️ Editar texto legal"}
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => { onChangeHtml(DEFAULT_LEGAL_HTML); toast.success("Texto legal restaurado"); }}>
              Restaurar predeterminado
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

// ----------------- Announcements (comunicados) -----------------

const ANNOUNCEMENT_BLOCKS: { key: keyof AnnouncementBlocks; label: string; hint: string }[] = [
  { key: "event_details", label: "Detalles del evento", hint: "Fecha, hora y ubicación actualizadas." },
  { key: "calendar", label: "Botones de calendario", hint: "Google Calendar e iCalendar." },
  { key: "cancel", label: "Enlace para darse de baja", hint: "Personalizado para cada participante." },
  { key: "form_link", label: "Enlace al formulario", hint: "Para responder preguntas nuevas o revisar datos." },
];

function AnnouncementsPanel({ form }: { form: RegistrationForm }) {
  const previewFn = useServerFn(adminPreviewAnnouncement);
  const sendFn = useServerFn(adminSendAnnouncement);
  const listFn = useServerFn(adminListAnnouncements);

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [blocks, setBlocks] = useState<AnnouncementBlocks>({ event_details: true, calendar: false, cancel: true, form_link: false });
  const [preview, setPreview] = useState<{ html: string; recipients: number } | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<RegistrationAnnouncement[]>([]);

  const loadHistory = async () => {
    try {
      const res = await listFn({ data: { form_id: form.id } });
      setHistory((res as { announcements: RegistrationAnnouncement[] }).announcements);
    } catch { /* ignore */ }
  };
  useEffect(() => { void loadHistory(); }, [form.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const openPreview = async () => {
    if (!subject.trim() || !body.trim()) { toast.error("Escribe un asunto y un mensaje"); return; }
    setLoadingPreview(true);
    try {
      const res = await previewFn({ data: { form_id: form.id, subject: subject.trim(), body_html: body, blocks } });
      setPreview(res as { html: string; recipients: number });
    } catch (e) { toast.error((e as Error).message); } finally { setLoadingPreview(false); }
  };

  const send = async () => {
    setSending(true);
    try {
      const res = await sendFn({ data: { form_id: form.id, subject: subject.trim(), body_html: body, blocks } }) as { sent: number; failed: number };
      toast.success(`Comunicado enviado a ${res.sent} persona(s)${res.failed ? ` · ${res.failed} fallo(s)` : ""}`);
      setPreview(null);
      setSubject(""); setBody("");
      await loadHistory();
    } catch (e) { toast.error((e as Error).message); } finally { setSending(false); }
  };

  return (
    <div className="space-y-6">
      <Card title="Nuevo comunicado">
        <Row label="Asunto">
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={`Información importante · ${form.title}`} className="bg-white border-ink/15 text-ink" />
        </Row>
        <Row label="Mensaje">
          <RichTextEditor value={body} onChange={setBody} placeholder="Escribe el comunicado…" />
          <p className="text-xs text-ink/50 mt-1">Variables: {"{{nombre}}"}, {"{{titulo}}"}, {"{{fecha}}"}, {"{{ubicacion}}"}, {"{{invitados}}"}</p>
        </Row>
        <Row label="Información adicional">
          <div className="grid sm:grid-cols-2 gap-3">
            {ANNOUNCEMENT_BLOCKS.map((b) => (
              <label key={b.key} className="flex items-start gap-3 rounded-lg border border-ink/10 p-3">
                <Switch checked={!!blocks[b.key]} onCheckedChange={(v) => setBlocks((s) => ({ ...s, [b.key]: v }))} />
                <span>
                  <span className="block text-sm text-ink font-medium">{b.label}</span>
                  <span className="block text-xs text-ink/55">{b.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </Row>
        <Button onClick={openPreview} disabled={loadingPreview} className="bg-coral hover:bg-coral/90">
          {loadingPreview ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Megaphone className="h-4 w-4 mr-2" />} Previsualizar y enviar
        </Button>
      </Card>

      <Card title="Comunicados enviados">
        {history.length === 0 ? (
          <p className="text-sm text-ink/60">Todavía no has enviado ningún comunicado.</p>
        ) : (
          <ul className="divide-y divide-ink/10">
            {history.map((a) => (
              <li key={a.id} className="py-2 flex items-center justify-between gap-3">
                <span className="text-sm text-ink">{a.subject}</span>
                <span className="text-xs text-ink/55 whitespace-nowrap">
                  {new Date(a.sent_at ?? a.created_at).toLocaleString("es-ES")} · {a.recipients_count} envío(s)
                  {a.failed_count ? ` · ${a.failed_count} fallo(s)` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog open={!!preview} onOpenChange={(v) => { if (!v) setPreview(null); }}>
        <DialogContent className="bg-white border-ink/15 text-ink max-w-3xl">
          <DialogHeader>
            <DialogTitle>Enviar comunicado a {preview?.recipients ?? 0} participante(s)</DialogTitle>
          </DialogHeader>
          {preview && (
            <iframe title="Previsualización del comunicado" srcDoc={preview.html} className="w-full h-[460px] rounded-lg border border-ink/10 bg-white" />
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPreview(null)}>Cancelar</Button>
            <Button onClick={send} disabled={sending || !preview?.recipients} className="bg-coral hover:bg-coral/90">
              {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />} Confirmar y enviar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EditionsPanel({ formId, editions }: { formId: string; editions: Array<{ id: string; slug: string; title: string; event_date: string | null; is_published: boolean }> }) {
  const dupFn = useServerFn(adminDuplicateEdition);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const now = Date.now();
  const create = async () => {
    if (!date) return;
    setBusy(true);
    try {
      const res = await dupFn({ data: { id: formId, event_date: new Date(date).toISOString() } });
      toast.success("Nueva edición creada en borrador. Revisa la descripción y publícala.");
      setOpen(false);
      navigate({ to: "/admin/registrations/$id", params: { id: res.id } });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-5 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="font-display font-semibold text-ink">Ediciones de este evento</h2>
          <p className="text-sm text-ink/60">Todas comparten el mismo enlace público. Si hay varias fechas abiertas, la persona elige; si ya pasaron todas, se muestra la última.</p>
        </div>
        <Button onClick={() => setOpen(true)} className="bg-coral hover:bg-coral/90 text-white"><Plus className="h-4 w-4 mr-2" /> Nueva edición</Button>
      </div>
      {editions.length > 0 && (
        <ul className="divide-y divide-ink/10">
          {editions.map((e) => {
            const past = e.event_date ? new Date(e.event_date).getTime() < now : false;
            return (
              <li key={e.id} className="py-2 flex items-center gap-3 text-sm">
                <span className={`text-xs px-2 py-0.5 rounded-full ${past ? "bg-ink/10 text-ink/60" : e.is_published ? "bg-coral text-white" : "bg-ink/5 text-ink/70"}`}>
                  {past ? "Histórico" : e.is_published ? "Abierta" : "Borrador"}
                </span>
                <span className="text-ink/80 capitalize">
                  {e.event_date ? new Date(e.event_date).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "Sin fecha"}
                </span>
                {e.id === formId ? (
                  <span className="text-xs text-ink/50">(estás aquí)</span>
                ) : (
                  <Link to="/admin/registrations/$id" params={{ id: e.id }} className="text-coral hover:underline ml-auto">Abrir</Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nueva edición</DialogTitle></DialogHeader>
          <p className="text-sm text-ink/70">Se copian la configuración, las preguntas, el pago y los correos. No se copian los inscritos. Queda en borrador para que cambies la descripción antes de publicarla.</p>
          <Label>Fecha y hora</Label>
          <Input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={create} disabled={!date || busy} className="bg-coral hover:bg-coral/90 text-white">
              {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Crear edición
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
