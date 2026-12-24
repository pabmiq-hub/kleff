import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ClipboardList, Plus, ExternalLink, Trash2, Users, Loader2, Pencil, Settings, FileText, Link2, Copy } from "lucide-react";
import { adminListForms, adminCreateForm, adminDeleteForm, adminCopyForm } from "@/lib/registrations.functions";
import { toast } from "sonner";
import { lastEventDate } from "@/lib/registrations-sessions";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useAdminAccess } from "@/hooks/useAdminAccess";
import { InviteDialog } from "@/components/registrations/InviteDialog";
import { ExclusionDialog } from "@/components/registrations/ExclusionDialog";
import { Mail, UserRoundX } from "lucide-react";

export const Route = createFileRoute("/admin/registrations/")({
  head: () => ({ meta: [{ title: "Inscripciones — Admin KLEFF" }, { name: "description", content: "Gestiona eventos, invitaciones y exclusiones de KLEFF." }, { property: "og:title", content: "Inscripciones — Admin KLEFF" }, { property: "og:description", content: "Gestión de eventos, invitaciones y exclusiones de KLEFF." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminRegistrations,
});

type FormRow = {
  id: string; slug: string; title: string; kind: "form" | "external";
  is_published: boolean; external_mode: string | null;
  created_at: string; max_responses: number | null; closes_at: string | null; event_date: string | null; event_location: string | null; extra_sessions?: unknown; participants: number;
};

type DateRow = { when: string; location: string };

function AdminRegistrations() {
  const router = useRouter();
  const { isSuperAdmin } = useAdminAccess();
  const listFn = useServerFn(adminListForms);
  const createFn = useServerFn(adminCreateForm);
  const deleteFn = useServerFn(adminDeleteForm);
  const copyFn = useServerFn(adminCopyForm);
  const [copyingId, setCopyingId] = useState<string | null>(null);
  const [forms, setForms] = useState<FormRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<"form" | "external">("form");
  const [when, setWhen] = useState<"upcoming" | "past" | "all">("upcoming");
  const [search, setSearch] = useState("");

  // Two-step dialog state
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [kind, setKind] = useState<"form" | "external">("form");
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [externalMode, setExternalMode] = useState<"redirect" | "iframe">("redirect");
  const [dates, setDates] = useState<DateRow[]>([]);
  const [creating, setCreating] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [exclusionsOpen, setExclusionsOpen] = useState(false);

  const reload = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await listFn();
      setForms(res.forms as FormRow[]);
    } catch (e) {
      setLoadError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reload();
  }, []);

  const resetDialog = () => {
    setStep(1); setKind("form"); setSlug(""); setTitle(""); setExternalUrl(""); setExternalMode("redirect"); setDates([]);
  };

  const handleCreate = async () => {
    setCreating(true);
    try {
      const payload: { slug: string; title: string; kind: "form" | "external"; external_mode?: "redirect" | "iframe"; external_url?: string; sessions?: Array<{ starts_at: string; location: string | null }> } = {
        slug: slug.trim(),
        title: title.trim(),
        kind,
      };
      if (kind === "external") {
        payload.external_mode = externalMode;
        payload.external_url = externalUrl.trim();
      } else {
        const sessions = dates
          .filter((d) => d.when)
          .map((d) => ({ starts_at: new Date(d.when).toISOString(), location: d.location.trim() || null }));
        if (sessions.length) payload.sessions = sessions;
      }
      const { id } = await createFn({ data: payload });
      toast.success("Inscripción creada");
      setOpen(false);
      resetDialog();
      router.navigate({ to: "/admin/registrations/$id", params: { id } });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async (id: string) => {
    setCopyingId(id);
    try {
      const { id: newId } = await copyFn({ data: { id } });
      toast.success("Evento copiado como borrador");
      router.navigate({ to: "/admin/registrations/$id", params: { id: newId } });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setCopyingId(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`¿Eliminar la inscripción "${name}"? Se borrarán también sus respuestas.`)) return;
    try {
      await deleteFn({ data: { id } });
      toast.success("Inscripción eliminada");
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const now = Date.now();
  const isPast = (f: FormRow) => {
    // An event with several dates is only past once its last date is over.
    const d = lastEventDate(f) ?? (f.closes_at ? new Date(f.closes_at) : null);
    return d ? d.getTime() < now - 12 * 3600_000 : false;
  };
  const nativeCount = forms.filter((f) => f.kind === "form").length;
  const externalCount = forms.length - nativeCount;
  const q = search.trim().toLowerCase();
  const visible = forms
    .filter((f) => f.kind === tab)
    .filter((f) => tab !== "form" || when === "all" || (when === "past" ? isPast(f) : !isPast(f)))
    .filter((f) => !q || `${f.title} ${f.slug}`.toLowerCase().includes(q))
    .sort((a, b) => {
      if (tab !== "form") return 0;
      const ta = a.event_date ? new Date(a.event_date).getTime() : Infinity;
      const tb = b.event_date ? new Date(b.event_date).getTime() : Infinity;
      return when === "past" ? tb - ta : ta - tb;
    });


  if (loadError) {
    return <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-200">{loadError}</div>;
  }

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-display font-semibold flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-coral" /> Inscripciones
          </h1>
          <p className="text-sm text-ink/70 mt-1">
            Crea formularios de inscripción accesibles en <code className="text-coral">kleff.es/&lt;slug&gt;</code>.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
        {isSuperAdmin && (
          <Button variant="outline" onClick={() => setInviteOpen(true)} className="border-ink/20"><Mail className="h-4 w-4 mr-2" /> Invitar participantes</Button>
        )}
        <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} forms={forms} />
        {isSuperAdmin && <Button variant="outline" onClick={() => setExclusionsOpen(true)}><UserRoundX className="h-4 w-4 mr-2" /> Lista de exclusión</Button>}
        {isSuperAdmin && <ExclusionDialog open={exclusionsOpen} onOpenChange={setExclusionsOpen} />}
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetDialog(); }}>
          {isSuperAdmin && (
            <DialogTrigger asChild>
              <Button className="bg-coral hover:bg-coral/90 text-ink"><Plus className="h-4 w-4 mr-2" /> Nueva inscripción</Button>
            </DialogTrigger>
          )}
          <DialogContent className="bg-white border-ink/15 text-ink max-w-lg">
            <DialogHeader>
              <DialogTitle>{step === 1 ? "¿Qué tipo de inscripción?" : "Configuración inicial"}</DialogTitle>
            </DialogHeader>
            {step === 1 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => { setKind("form"); setStep(2); }}
                  className="border-2 border-ink/15 hover:border-coral rounded-xl p-5 text-left transition-colors"
                >
                  <FileText className="h-7 w-7 text-coral mb-2" />
                  <div className="font-semibold text-ink">Formulario nativo</div>
                  <p className="text-xs text-ink/60 mt-1">Construye un formulario con preguntas y recoge inscritos aquí.</p>
                </button>
                <button
                  onClick={() => { setKind("external"); setStep(2); }}
                  className="border-2 border-ink/15 hover:border-coral rounded-xl p-5 text-left transition-colors"
                >
                  <Link2 className="h-7 w-7 text-coral mb-2" />
                  <div className="font-semibold text-ink">Enlace externo</div>
                  <p className="text-xs text-ink/60 mt-1">Redirige o embebe un formulario que vive en otra plataforma (Typeform, Google Forms…).</p>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <Label className="text-xs uppercase tracking-wider text-ink/60">Slug (URL)</Label>
                  <Input
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                    placeholder="torneo-catan-2026"
                    className="bg-white border-ink/15 text-ink mt-1"
                  />
                  <p className="text-xs text-ink/50 mt-1">URL: kleff.es/{slug || "tu-slug"}</p>
                </div>
                <div>
                  <Label className="text-xs uppercase tracking-wider text-ink/60">Título</Label>
                  <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Inscripción Torneo Catan" className="bg-white border-ink/15 text-ink mt-1" />
                </div>
                {kind === "form" && (
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-ink/60">Fechas del evento (opcional)</Label>
                    <div className="space-y-2 mt-1">
                      {dates.map((d, i) => (
                        <div key={i} className="rounded-lg border border-ink/10 bg-ink/[0.02] p-2 space-y-2">
                          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-center">
                            <Input
                              type="datetime-local"
                              aria-label={`Fecha y hora ${i + 1}`}
                              value={d.when}
                              onChange={(e) => setDates((list) => list.map((x, idx) => (idx === i ? { ...x, when: e.target.value } : x)))}
                              className="bg-white border-ink/15 text-ink min-w-0"
                            />
                            <Button type="button" variant="ghost" size="icon" aria-label={`Quitar fecha ${i + 1}`} onClick={() => setDates((list) => list.filter((_, idx) => idx !== i))}>
                              <Trash2 className="h-4 w-4 text-ink/50" />
                            </Button>
                          </div>
                          <Input
                            aria-label={`Ubicación de la fecha ${i + 1}`}
                            value={d.location}
                            onChange={(e) => setDates((list) => list.map((x, idx) => (idx === i ? { ...x, location: e.target.value } : x)))}
                            placeholder={i === 0 ? "Ubicación (p. ej. Hugo's Diner, Barcelona)" : "Ubicación (vacío = la de la primera fecha)"}
                            className="bg-white border-ink/15 text-ink"
                          />
                        </div>
                      ))}
                      {dates.length < 12 && (
                        <Button type="button" variant="outline" size="sm" onClick={() => setDates((list) => [...list, { when: "", location: "" }])}>
                          <Plus className="h-4 w-4 mr-1" /> {dates.length ? "Añadir otra fecha" : "Añadir fecha"}
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-ink/50 mt-1">
                      {dates.length > 1
                        ? "Una sola inscripción vale para todas las fechas. El correo de gracias y reseña sale después de la última."
                        : "Puedes añadir varias fechas, cada una con su ubicación, y cambiarlas luego en Ajustes."}
                    </p>
                  </div>
                )}
                {kind === "external" && (
                  <>
                    <div>
                      <Label className="text-xs uppercase tracking-wider text-ink/60">Modo</Label>
                      <div className="flex gap-2 mt-1">
                        <button onClick={() => setExternalMode("redirect")} className={`flex-1 px-3 py-2 rounded-lg border text-sm ${externalMode === "redirect" ? "border-coral bg-coral/5 text-ink" : "border-ink/15 text-ink/70"}`}>Redirigir</button>
                        <button onClick={() => setExternalMode("iframe")} className={`flex-1 px-3 py-2 rounded-lg border text-sm ${externalMode === "iframe" ? "border-coral bg-coral/5 text-ink" : "border-ink/15 text-ink/70"}`}>Embeder</button>
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs uppercase tracking-wider text-ink/60">URL externa</Label>
                      <Input value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} placeholder="https://forms.google.com/…" className="bg-white border-ink/15 text-ink mt-1" />
                    </div>
                  </>
                )}
              </div>
            )}
            <DialogFooter>
              {step === 2 && (
                <Button variant="ghost" onClick={() => setStep(1)}>← Atrás</Button>
              )}
              {step === 2 && (
                <Button
                  onClick={handleCreate}
                  disabled={!slug || !title || (kind === "external" && !externalUrl) || creating}
                  className="bg-coral hover:bg-coral/90"
                >
                  {creating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
                  Crear
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-ink/15 bg-white p-1">
          {([["form", `Nativos (${nativeCount})`], ["external", `Embebidos / externos (${externalCount})`]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={`px-3 py-1.5 rounded-md text-sm ${tab === k ? "bg-coral text-ink font-medium" : "text-ink/70 hover:text-ink"}`}>{l}</button>
          ))}
        </div>
        {tab === "form" && (
          <div className="inline-flex rounded-lg border border-ink/15 bg-white p-1">
            {([["upcoming", "Próximos"], ["past", "Pasados"], ["all", "Todos"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => setWhen(k)} className={`px-3 py-1.5 rounded-md text-sm ${when === k ? "bg-ink/10 text-ink font-medium" : "text-ink/60 hover:text-ink"}`}>{l}</button>
            ))}
          </div>
        )}
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar…" className="bg-white border-ink/15 text-ink h-10 max-w-xs ml-auto" />
      </div>

      <div className="rounded-lg border border-ink/10 bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-ink/5 text-left text-xs uppercase tracking-wider text-ink/60">
            <tr>
              <th className="px-4 py-3">Inscripción</th>
              <th className="px-4 py-3 text-center w-24">Estado</th>
              <th className="px-4 py-3 text-center w-32">Participantes</th>
              <th className="px-4 py-3 w-56">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={4} className="px-4 py-12 text-center text-ink/60"><span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Cargando inscripciones…</span></td></tr>
            ) : visible.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-12 text-center text-ink/60">No hay inscripciones en esta vista.</td></tr>
            ) : visible.map((f) => (
              <tr key={f.id} className="border-t border-ink/10 hover:bg-cream/[0.02]">
                <td className="px-4 py-3">
                  <Link to="/admin/registrations/$id" params={{ id: f.id }} className="font-medium text-ink hover:text-coral">{f.title || f.slug}</Link>
                  <div className="text-xs text-ink/50 mt-0.5">{f.event_date ? `${new Date(f.event_date).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short", year: "numeric" })} · ` : ""}kleff.es/{f.slug}{f.kind === "external" ? ` · ${f.external_mode === "iframe" ? "embebido" : "redirección"}` : ""}</div>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${f.is_published ? "bg-emerald-500/20 text-emerald-700" : "bg-ink/10 text-ink/60"}`}>{f.is_published ? "Publicado" : "Borrador"}</span>
                </td>
                <td className="px-4 py-3 text-center">
                  {f.kind === "form" ? (
                    <span className="inline-flex items-center gap-1 text-ink/80"><Users className="h-3.5 w-3.5" /> {f.participants}{f.max_responses ? ` / ${f.max_responses}` : ""}</span>
                  ) : (
                    <span className="text-ink/40 text-xs">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1 items-center">
                    <Link to="/admin/registrations/$id" params={{ id: f.id }} className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md bg-coral/10 text-coral hover:bg-coral/20 text-xs font-medium" title={isSuperAdmin ? (f.is_published ? "Gestionar" : "Continuar borrador") : "Ver inscritos"}>
                      {!isSuperAdmin ? <><Users className="h-3.5 w-3.5" /> Ver inscritos</> : f.is_published ? <><Settings className="h-3.5 w-3.5" /> Gestionar</> : <><Pencil className="h-3.5 w-3.5" /> Editar</>}
                    </Link>
                    {f.is_published && <a href={`/${f.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center h-8 w-8 rounded-md text-ink/70 hover:text-ink hover:bg-ink/10" title="Ver pública"><ExternalLink className="h-3.5 w-3.5" /></a>}
                    {isSuperAdmin && f.kind === "form" && <Button size="sm" variant="ghost" disabled={copyingId === f.id} onClick={() => handleCopy(f.id)} className="text-ink/70 hover:text-ink hover:bg-ink/10 h-8 w-8 p-0" title="Copiar evento">{copyingId === f.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Copy className="h-3.5 w-3.5" />}</Button>}
                    {isSuperAdmin && <Button size="sm" variant="ghost" onClick={() => handleDelete(f.id, f.title || f.slug)} className="text-ink/70 hover:text-red-500 hover:bg-red-500/10 h-8 w-8 p-0" title="Eliminar"><Trash2 className="h-3.5 w-3.5" /></Button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
