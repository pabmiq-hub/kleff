import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { QueryClient, QueryClientProvider, useMutation } from "@tanstack/react-query";
import {
  solidarioAdminList, solidarioAdminCreate, solidarioAdminDelete, solidarioAdminGet, solidarioAdminUpdate, solidarioAdminPublish,
  solidarioAdminConfirm, solidarioAdminSetStatus, solidarioAdminSaveDonation, solidarioAdminDeleteDonation, solidarioAdminResend,
  solidarioAdminRemind, solidarioAdminSavePrize, solidarioAdminDeletePrize, solidarioAdminDraw, solidarioAdminDrawAll, solidarioAdminClearWinner, solidarioAdminNotifyWinners, solidarioAdminTranslate, solidarioAdminSearchGames,
  solidarioAdminSortPrizes, solidarioAdminNumberBoxes, solidarioAdminSetBox, solidarioAdminSetDelivered, solidarioAdminDeliverPerson, solidarioAdminSetMoreComing, solidarioAdminSetMethods, solidarioAdminSaveSponsor, solidarioAdminDeleteSponsor,
} from "@/lib/solidario.functions";
import { boxLabel, boxOf, deliveryGroups, deliveryMatches, deliveryRows, freeBoxStart, describeRules, euros, formatTickets, parseAmount, PAYMENT_METHODS, ticketLabel, ticketsFor, type PaymentMethod } from "@/lib/solidario";
import { getLudoyaImageUrl } from "@/lib/ludoya-image";
import { SOL_LANG_NAMES, type SolLang } from "@/lib/solidario-i18n";
import { RichTextarea } from "@/components/solidario/RichText";
import { PrizeExport } from "@/components/solidario/PrizeExport";
import { CATALOG_ORDERS, catalogOrder, donorOptions, filterPrizes } from "@/lib/solidario-prize-catalog";
import { DonationBreakdown } from "@/components/solidario/DonationBreakdown";
import { ClosingMail } from "@/components/solidario/ClosingMail";
import { PickupMail } from "@/components/solidario/PickupMail";
import { donationMethodFilter, matchesDonationFilters } from "@/lib/solidario-donation-filters";
import { ImagePicker } from "@/components/cms/ImagePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ArrowDownAZ, ArrowLeft, BellRing, Building2, Check, Copy, Download, Eraser, ExternalLink, Gift, Hash, Languages, Mail, MoreVertical, MousePointerClick, PackageCheck, Pencil, Plus, Search, Send, Shuffle, Trash2, Trophy } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/solidario")({
  validateSearch: (search): { method?: string; prizeQuery?: string; donor?: string; prizeOrder?: string } => ({
    ...(typeof search["method"] === "string" ? { method: search["method"] } : {}),
    ...(typeof search["prizeQuery"] === "string" ? { prizeQuery: search["prizeQuery"] } : {}),
    ...(typeof search["donor"] === "string" ? { donor: search["donor"] } : {}),
    ...(typeof search["prizeOrder"] === "string" ? { prizeOrder: search["prizeOrder"] } : {}),
  }),
  head: () => ({ meta: [{ title: "Solidario · KLEFF" }, { name: "robots", content: "noindex" }] }),
  component: AdminSolidarioPage,
});

const STATUS: Record<string, string> = { draft: "Borrador", open: "Abierto", closed: "Cerrado" };
const METHOD: Record<PaymentMethod, string> = { transfer: "Transferencia", bizum: "Bizum", cash: "Efectivo", paypal: "PayPal", other: "Otros" };
const DSTATUS: Record<string, string> = { pending: "Pendiente", confirmed: "Validada", cancelled: "Cancelada" };
const err = (e: unknown) => toast.error((e as Error).message);
const fmtDate = (d: string | null) => d ? new Date(d).toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" }) : "Sin fecha";
const fmtDay = (d: string) => new Date(d).toLocaleString("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
const copy = (t: string) => { void navigator.clipboard.writeText(t); toast.success("Enlace copiado"); };

function AdminSolidarioPage() {
  const [queryClient] = useState(() => new QueryClient());
  const [selected, setSelected] = useState<string | null>(null);
  return <QueryClientProvider client={queryClient}>{selected ? <EditionDetail id={selected} onBack={() => setSelected(null)} /> : <EditionList onOpen={setSelected} />}</QueryClientProvider>;
}

type Tr = Record<"ca" | "en", Record<string, string>>;
const trOf = (i18n: unknown): Tr => { const x = (i18n ?? {}) as Partial<Tr>; return { ca: { ...x.ca }, en: { ...x.en } }; };
const LANG_SHORT: Record<string, string> = { es: "ES", ca: "CA", en: "EN" };

/** Pestañas de idioma de los textos del organizador. El castellano es la base; lo vacío se muestra en castellano. */
function LangTabs({ lang, onChange, filled }: { lang: SolLang; onChange: (l: SolLang) => void; filled: (l: "ca" | "en") => boolean }) {
  return (
    <div className="inline-flex gap-1 rounded-lg border bg-muted p-1" role="tablist" aria-label="Idioma de los textos">
      {(["es", "ca", "en"] as const).map((l) => (
        <button key={l} type="button" role="tab" aria-selected={lang === l} onClick={() => onChange(l)}
          className={`rounded-md px-3 py-1.5 text-sm ${lang === l ? "bg-background font-medium shadow-sm" : "text-muted-foreground"}`}>
          {SOL_LANG_NAMES[l]}{l !== "es" && !filled(l) && <span className="ml-1 text-xs text-muted-foreground">(vacío)</span>}
        </button>
      ))}
    </div>
  );
}

function EditionList({ onOpen }: { onOpen: (id: string) => void }) {
  const list = useServerFn(solidarioAdminList);
  const create = useServerFn(solidarioAdminCreate);
  const del = useServerFn(solidarioAdminDelete);
  const [items, setItems] = useState<Awaited<ReturnType<typeof solidarioAdminList>>>([]);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: "", slug: "", copyFrom: "" });
  const load = useCallback(() => list().then(setItems).catch(err), [list]);
  useEffect(() => { void load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl">Solidario</h1>
          <p className="text-sm text-muted-foreground">Eventos benéficos con aportaciones y rifa solidaria. Una edición por evento.</p>
        </div>
        <Button onClick={() => setOpen(true)}><Plus className="mr-1 h-4 w-4" />Nueva edición</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((r) => (
          <div key={r.id} className="overflow-hidden rounded-lg border bg-card">
            <button onClick={() => onOpen(r.id)} className="block w-full text-left">
              {r.cover_url ? <img src={r.cover_url} alt="" className="aspect-video w-full object-cover" loading="lazy" /> : <div className="aspect-video w-full bg-muted" />}
              <div className="p-4">
                <div className="font-medium">{r.title}</div>
                <div className="mt-1 text-xs text-muted-foreground">kleff.es/{r.slug} · {fmtDate(r.event_date)}</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variant="secondary">{STATUS[r.status]}</Badge>
                  <Badge variant="outline">{euros(r.raised)} recaudados</Badge>
                  <Badge variant="outline">{r.tickets} números</Badge>
                  {r.pending > 0 && <Badge>{r.pending} por validar</Badge>}
                </div>
              </div>
            </button>
            <div className="flex justify-end border-t px-2 py-1">
              <Button size="icon" variant="ghost" title="Eliminar" onClick={async () => { if (!confirm(`¿Eliminar «${r.title}» con todas sus aportaciones, números y premios?`)) return; try { await del({ data: { id: r.id } }); await load(); } catch (e) { err(e); } }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        ))}
        {!items.length && <p className="text-sm text-muted-foreground">Aún no hay ninguna edición solidaria.</p>}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nueva edición solidaria</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Título</Label><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="X-Mas Game Night 2026" /></div>
            <div><Label>Enlace</Label><div className="flex items-center gap-1 text-sm text-muted-foreground">kleff.es/<Input value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} placeholder="x-mas-game-night" /></div></div>
            {items.length > 0 && (
              <div><Label>Copiar textos y reglas de</Label>
                <select className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={f.copyFrom} onChange={(e) => setF({ ...f, copyFrom: e.target.value })}>
                  <option value="">Empezar de cero</option>
                  {items.map((i) => <option key={i.id} value={i.id}>{i.title}</option>)}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">La nueva edición empieza sin aportaciones, números ni premios.</p>
              </div>
            )}
          </div>
          <DialogFooter><Button disabled={!f.title.trim()} onClick={async () => { try { const { id } = await create({ data: { title: f.title, slug: f.slug, copyFrom: f.copyFrom || null } }); onOpen(id); } catch (e) { err(e); } }}>Crear</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type Detail = Awaited<ReturnType<typeof solidarioAdminGet>>;
type Donation = Detail["donations"][number];
type Prize = Detail["prizes"][number];
type P = { d: Detail; reload: () => Promise<unknown> };

/** Pseudónimo vigente y números de cada persona (por correo). */
function usePeople(d: Detail) {
  return useMemo(() => {
    const m = new Map<string, { nickname: string; email: string; total: number; numbers: number[] }>();
    for (const x of [...d.donations].reverse()) {
      if (x.status !== "confirmed") continue;
      const p = m.get(x.email_key) ?? { nickname: x.nickname, email: x.email, total: 0, numbers: [] };
      p.total += x.amount;
      m.set(x.email_key, p);
    }
    // El pseudónimo que cuenta es el de la última aportación validada.
    const latest = new Map<string, Donation>();
    for (const x of d.donations) if (x.status === "confirmed") { const c = latest.get(x.email_key); if (!c || (x.confirmed_at ?? "") > (c.confirmed_at ?? "")) latest.set(x.email_key, x); }
    for (const [k, x] of latest) { const p = m.get(k); if (p) { p.nickname = x.nickname; p.email = x.email; } }
    for (const t of d.tickets) m.get(t.email_key)?.numbers.push(t.number) ?? m.set(t.email_key, { nickname: "—", email: t.email_key, total: 0, numbers: [t.number] });
    return m;
  }, [d]);
}

function EditionDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const get = useServerFn(solidarioAdminGet);
  const [d, setD] = useState<Detail | null>(null);
  const [tab, setTab] = useState("aportaciones");
  const load = useCallback(() => get({ data: { id } }).then(setD).catch(err), [get, id]);
  useEffect(() => { void load(); }, [load]);
  if (!d) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  const pending = d.donations.filter((x) => x.status === "pending").length;
  const toDeliver = d.prizes.reduce((n, p) => n + p.wins.filter((w) => !w.delivered_at).length, 0);
  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="mr-1 h-4 w-4" />Solidario</Button>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl">{d.event.title}</h1>
        <Badge variant="secondary">{STATUS[d.event.status]}</Badge>
        <a href={`/solidario/${d.event.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ExternalLink className="h-3.5 w-3.5" />Ver página</a>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="aportaciones">Aportaciones{pending ? ` (${pending} por validar)` : ""}</TabsTrigger>
          <TabsTrigger value="numeros">Números ({d.tickets.length})</TabsTrigger>
          <TabsTrigger value="premios">Premios y sorteo ({d.prizes.length})</TabsTrigger>
          <TabsTrigger value="entrega">Entrega{toDeliver ? ` (${toDeliver} por entregar)` : ""}</TabsTrigger>
          <TabsTrigger value="entidades">Entidades ({d.sponsors.length})</TabsTrigger>
          <TabsTrigger value="cierre">Cierre y recogida</TabsTrigger>
          <TabsTrigger value="ajustes">Ajustes</TabsTrigger>
        </TabsList>
        <TabsContent value="aportaciones"><Donations d={d} reload={load} /></TabsContent>
        <TabsContent value="numeros"><Numbers d={d} /></TabsContent>
        <TabsContent value="premios"><Prizes d={d} reload={load} onDelivery={() => setTab("entrega")} /></TabsContent>
        <TabsContent value="entrega"><Delivery d={d} reload={load} /></TabsContent>
        <TabsContent value="entidades"><Sponsors d={d} reload={load} /></TabsContent>
        <TabsContent value="cierre"><div className="space-y-5"><ClosingMail eventId={d.event.id} title={d.event.title} /><PickupMail eventId={d.event.id} title={d.event.title} /></div></TabsContent>
        <TabsContent value="ajustes"><Settings d={d} reload={load} /></TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg border bg-card p-3"><div className="text-xs text-muted-foreground">{label}</div><div className="font-display text-xl">{value}</div></div>;
}

function Donations({ d, reload }: P) {
  const confirmFn = useServerFn(solidarioAdminConfirm);
  const setStatus = useServerFn(solidarioAdminSetStatus);
  const save = useServerFn(solidarioAdminSaveDonation);
  const del = useServerFn(solidarioAdminDeleteDonation);
  const resend = useServerFn(solidarioAdminResend);
  const remind = useServerFn(solidarioAdminRemind);
  const people = usePeople(d);
  const route = getRouteApi("/admin/solidario");
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const method = donationMethodFilter(search.method);
  const [filter, setFilter] = useState<"all" | Donation["status"]>("all");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ id?: string; nickname: string; email: string; amount: string; method: PaymentMethod | ""; confirmed: boolean } | null>(null);

  const counts = useMemo(() => { const c = new Map<string, number>(); for (const x of d.donations) if (x.status !== "cancelled") c.set(x.email_key, (c.get(x.email_key) ?? 0) + 1); return c; }, [d]);
  const sum = (s: Donation["status"]) => d.donations.filter((x) => x.status === s).reduce((a, x) => a + x.amount, 0);
  const pending = d.donations.filter((x) => x.status === "pending");
  const rows = d.donations.filter((x) => matchesDonationFilters(x, { method, status: filter, query: q }));
  const changes = (r: { added: number[]; removed: number[] }) => [r.added.length ? `Nuevos: ${formatTickets(r.added)}` : "", r.removed.length ? `Retirados: ${formatTickets(r.removed)}` : ""].filter(Boolean).join(" · ");
  const run = async (key: string, fn: () => Promise<void>) => { setBusy(key); try { await fn(); await reload(); } catch (e) { err(e); } finally { setBusy(null); } };

  const validate = (x: Donation) => run(x.id, async () => {
    const r = await confirmFn({ data: { id: x.id } });
    const msg = r.added.length ? `Pago validado. Números ${formatTickets(r.added)}` : "Pago validado. Con este importe aún no suma ningún número";
    if (r.emailed) toast.success(`${msg}. Correo enviado.`); else toast.warning(`${msg}. No se ha podido enviar el correo: usa «Reenviar números».`);
  });
  const submitEdit = () => {
    if (!edit) return;
    const amount = parseAmount(edit.amount);
    if (!amount) { toast.error("Escribe un importe válido."); return; }
    void run("edit", async () => {
      const r = await save({ data: { id: edit.id, eventId: d.event.id, nickname: edit.nickname, email: edit.email, amount, method: edit.method || null } });
      const c = changes(r);
      toast.success(c ? `Guardado. ${c}. Reenvía sus números para avisarle.` : "Guardado");
      setEdit(null);
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Recaudado (validado)" value={euros(sum("confirmed"))} />
        <Stat label="Pendiente de abono" value={euros(sum("pending"))} />
        <Stat label="Números emitidos" value={String(d.tickets.length)} />
        <Stat label="Personas con números" value={String([...people.values()].filter((p) => p.numbers.length).length)} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1">
          {(["all", "pending", "confirmed", "cancelled"] as const).map((s) => (
            <Button key={s} size="sm" variant={filter === s ? "default" : "outline"} onClick={() => setFilter(s)}>{s === "all" ? "Todas" : `${DSTATUS[s]}s`} ({s === "all" ? d.donations.length : d.donations.filter((x) => x.status === s).length})</Button>
          ))}
        </div>
        <Input className="h-9 w-48" placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select aria-label="Filtrar por forma de abono" className="h-9 max-w-full rounded-md border bg-background px-2 text-sm" value={method}
          onChange={(e) => { const value = donationMethodFilter(e.target.value); void navigate({ search: (prev) => ({ ...prev, method: value === "all" ? undefined : value }), replace: true }); }}>
          <option value="all">Todos los abonos</option>
          {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{METHOD[m]}</option>)}
          <option value="unspecified">Sin especificar</option>
        </select>
        <div className="ml-auto flex flex-wrap gap-2">
          <DonationBreakdown donations={d.donations} />
          <Button size="sm" variant="outline" disabled={!pending.length || busy === "all"} onClick={() => { if (!confirm(`¿Enviar un recordatorio de abono a las ${pending.length} aportaciones pendientes?`)) return; void run("all", async () => { const r = await remind({ data: { eventId: d.event.id } }); toast.success(`Recordatorios enviados: ${r.sent} de ${r.total}`); }); }}><BellRing className="mr-1 h-4 w-4" />Recordar a pendientes ({pending.length})</Button>
          <Button size="sm" onClick={() => setEdit({ nickname: "", email: "", amount: "", method: "", confirmed: false })}><Plus className="mr-1 h-4 w-4" />Añadir</Button>
        </div>
      </div>
      {method !== "all" && <p className="text-xs text-muted-foreground" aria-live="polite">{rows.length} {rows.length === 1 ? "aportación" : "aportaciones"} · {euros(rows.reduce((sum, row) => sum + row.amount, 0))} en esta vista. Los totales superiores y el desglose corresponden a toda la edición.</p>}
      <div className="divide-y rounded-lg border bg-card">
        {rows.map((x) => {
          const p = people.get(x.email_key);
          return (
            <div key={x.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 p-3 ${x.status === "cancelled" ? "opacity-60" : ""}`}>
              <div className="min-w-0 flex-1 basis-56">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{x.nickname}</span>
                  <Badge variant={x.status === "confirmed" ? "default" : x.status === "pending" ? "secondary" : "outline"}>{DSTATUS[x.status]}</Badge>
                  {(x.is_repeat || (counts.get(x.email_key) ?? 0) > 1) && <Badge variant="outline">Repite</Badge>}
                  {x.method && <Badge variant="outline" title="Cómo dijo que haría el abono">{METHOD[x.method]}</Badge>}
                  {x.language !== "es" && <Badge variant="outline" title="Idioma en el que rellenó el formulario; sus correos salen en este idioma">{LANG_SHORT[x.language] ?? x.language}</Badge>}
                </div>
                <div className="truncate text-xs text-muted-foreground">{x.email} · {fmtDay(x.created_at)}{x.status === "pending" && x.reminders > 0 ? ` · ${x.reminders} ${x.reminders === 1 ? "recordatorio" : "recordatorios"}` : ""}</div>
                {x.status === "confirmed" && p && <div className="mt-1 text-xs">{p.numbers.length ? <>{p.numbers.length} {p.numbers.length === 1 ? "número" : "números"}: <span className="font-medium">{formatTickets(p.numbers)}</span></> : "Sin números todavía"}{p.total !== x.amount ? ` · total aportado ${euros(p.total)}` : ""}{!x.tickets_email_sent_at && <span className="text-destructive"> · correo no enviado</span>}</div>}
              </div>
              <div className="font-display text-lg tabular-nums">{euros(x.amount)}</div>
              <div className="flex items-center gap-1">
                {x.status === "pending" && <Button size="sm" disabled={busy === x.id} onClick={() => validate(x)}><Check className="mr-1 h-4 w-4" />Validar pago</Button>}
                {x.status === "pending" && <Button size="icon" variant="ghost" title="Enviar recordatorio de abono" disabled={busy === x.id} onClick={() => run(x.id, async () => { const r = await remind({ data: { eventId: d.event.id, id: x.id } }); if (r.sent) toast.success("Recordatorio enviado"); else toast.error("No se ha podido enviar el recordatorio."); })}><BellRing className="h-4 w-4" /></Button>}
                {x.status === "confirmed" && <Button size="sm" variant="outline" disabled={busy === x.id} onClick={() => run(x.id, async () => { await resend({ data: { id: x.id } }); toast.success("Números reenviados por correo"); })}><Mail className="mr-1 h-4 w-4" />Reenviar números</Button>}
                <Button size="icon" variant="ghost" title="Editar" onClick={() => setEdit({ id: x.id, nickname: x.nickname, email: x.email, amount: String(x.amount).replace(".", ","), method: x.method ?? "", confirmed: x.status === "confirmed" })}><Pencil className="h-4 w-4" /></Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Más acciones"><MoreVertical className="h-4 w-4" /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {x.status !== "pending" && <DropdownMenuItem onClick={() => { if (x.status === "confirmed" && !confirm("Al volver a pendiente se retiran los números de esta aportación. ¿Continuar?")) return; void run(x.id, async () => { const r = await setStatus({ data: { id: x.id, status: "pending" } }); toast.success(changes(r) || "Marcada como pendiente"); }); }}>Volver a pendiente</DropdownMenuItem>}
                    {x.status !== "cancelled" && <DropdownMenuItem onClick={() => { if (!confirm(x.status === "confirmed" ? "Al cancelar se retiran los números de esta aportación. ¿Continuar?" : "¿Cancelar esta aportación?")) return; void run(x.id, async () => { const r = await setStatus({ data: { id: x.id, status: "cancelled" } }); toast.success(changes(r) || "Aportación cancelada"); }); }}>Cancelar</DropdownMenuItem>}
                    <DropdownMenuItem className="text-destructive" onClick={() => { if (!confirm(`¿Eliminar la aportación de ${x.nickname}? No se puede deshacer.`)) return; void run(x.id, async () => { await del({ data: { id: x.id } }); toast.success("Aportación eliminada"); }); }}>Eliminar</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          );
        })}
        {!rows.length && <p className="p-4 text-sm text-muted-foreground">No hay aportaciones en esta vista.</p>}
      </div>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.id ? "Editar aportación" : "Añadir aportación"}</DialogTitle></DialogHeader>
          {edit && (
            <div className="space-y-3">
              <div><Label>Pseudónimo</Label><Input value={edit.nickname} onChange={(e) => setEdit({ ...edit, nickname: e.target.value })} /></div>
              <div><Label>Correo electrónico</Label><Input type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></div>
              <div><Label>Importe (€)</Label><Input inputMode="decimal" value={edit.amount} onChange={(e) => setEdit({ ...edit, amount: e.target.value })} /></div>
              <div><Label htmlFor="sol-edit-method">Forma de abono</Label>
                <select id="sol-edit-method" className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={edit.method} onChange={(e) => setEdit({ ...edit, method: e.target.value as PaymentMethod | "" })}>
                  <option value="">Sin indicar</option>
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{METHOD[m]}</option>)}
                </select>
              </div>
              <p className="text-xs text-muted-foreground">{edit.id ? (edit.confirmed ? "Al cambiar el importe se ajustan sus números. No se envía ningún correo: usa «Reenviar números» después." : "Los números se emiten al validar el pago.") : "Se añade como pendiente; valida el pago para emitir sus números y enviarle el correo."}</p>
            </div>
          )}
          <DialogFooter><Button onClick={submitEdit} disabled={busy === "edit"}>Guardar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Numbers({ d }: { d: Detail }) {
  const people = usePeople(d);
  const [q, setQ] = useState("");
  const winners = useMemo(() => new Map(d.prizes.flatMap((p) => p.wins.map((w) => [w.ticket_id, p.title] as const))), [d]);
  const rows = d.tickets.filter((t) => { if (!q) return true; const p = people.get(t.email_key); return `${t.number} ${p?.nickname ?? ""} ${t.email_key}`.toLowerCase().includes(q.toLowerCase()); });
  const exportCsv = () => {
    const csv = ["numero;pseudonimo;correo;premio", ...d.tickets.map((t) => { const p = people.get(t.email_key); return [t.number, p?.nickname ?? "", t.email_key, winners.get(t.id) ?? ""].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"); })].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = `numeros-${d.event.slug}.csv`;
    a.click();
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input className="h-9 w-56" placeholder="Buscar número o persona…" value={q} onChange={(e) => setQ(e.target.value)} />
        <Button size="sm" variant="outline" className="ml-auto" disabled={!d.tickets.length} onClick={exportCsv}><Download className="mr-1 h-4 w-4" />CSV</Button>
      </div>
      <div className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((t) => {
          const p = people.get(t.email_key);
          return (
            <div key={t.id} className="flex items-center gap-3 bg-card px-3 py-2 text-sm">
              <span className="font-display tabular-nums">{ticketLabel(t.number)}</span>
              <span className="min-w-0 flex-1 truncate">{p?.nickname ?? "—"} <span className="text-xs text-muted-foreground">{t.email_key}</span></span>
              {winners.has(t.id) && <Trophy className="h-4 w-4 shrink-0 text-primary" aria-label={`Premiado: ${winners.get(t.id)}`} />}
            </div>
          );
        })}
      </div>
      {!rows.length && <p className="text-sm text-muted-foreground">{d.tickets.length ? "Ningún número coincide." : "Los números aparecen aquí al validar los pagos."}</p>}
    </div>
  );
}

function Prizes({ d, reload, onDelivery }: P & { onDelivery: () => void }) {
  const route = getRouteApi("/admin/solidario");
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const order = catalogOrder(search.prizeOrder);
  const donors = useMemo(() => donorOptions(d.prizes), [d.prizes]);
  const filteredPrizes = useMemo(() => filterPrizes(d.prizes, search.prizeQuery ?? "", search.donor, order), [d.prizes, search.prizeQuery, search.donor, order]);
  const save = useServerFn(solidarioAdminSavePrize);
  const del = useServerFn(solidarioAdminDeletePrize);
  const draw = useServerFn(solidarioAdminDraw);
  const drawAll = useServerFn(solidarioAdminDrawAll);
  const completeDraw = useMutation({
    mutationFn: drawAll,
    onSuccess: async (r) => { toast.success(r.drawn ? `Sorteo completo: ${r.drawn} premios asignados` : "Todos los premios ya estaban sorteados"); await reload(); },
    onError: err,
  });
  const clear = useServerFn(solidarioAdminClearWinner);
  const notify = useServerFn(solidarioAdminNotifyWinners);
  const publish = useServerFn(solidarioAdminPublish);
  const people = usePeople(d);
  const translate = useServerFn(solidarioAdminTranslate);
  const sortAz = useServerFn(solidarioAdminSortPrizes);
  const setMore = useServerFn(solidarioAdminSetMoreComing);
  const numberBoxes = useServerFn(solidarioAdminNumberBoxes);
  const setBox = useServerFn(solidarioAdminSetBox);
  const [clickMode, setClickMode] = useState(false);
  const [edit, setEdit] = useState<{ id?: string; title: string; donor: string; description: string; image_url: string; sort_order: number; units: number; box: string; i18n: Tr } | null>(null);
  const [translating, setTranslating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<{ prize: Prize; rolling: number | null; unit: number; result: { number: number; nickname: string } | null } | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const ticketById = useMemo(() => new Map(d.tickets.map((t) => [t.id, t])), [d]);
  const taken = new Set(d.prizes.flatMap((p) => p.wins.map((w) => w.ticket_id)));
  const inDrum = d.tickets.filter((t) => !taken.has(t.id));
  const toNotify = d.prizes.reduce((n, p) => n + p.wins.filter((w) => !w.notified_at).length, 0);
  const unitsTotal = d.prizes.reduce((n, p) => n + p.units, 0);
  const unitsDrawn = d.prizes.reduce((n, p) => n + p.wins.length, 0);
  const url = `https://kleff.es/solidario/${d.event.slug}/premios`;
  const boxed = d.prizes.reduce((n, p) => n + (p.box_start != null ? p.units : 0), 0);
  const run = async (fn: () => Promise<unknown>, ok?: string) => { setBusy(true); try { await fn(); if (ok) toast.success(ok); await reload(); } catch (e) { err(e); } finally { setBusy(false); } };

  const startDraw = async (prize: Prize) => {
    if (!inDrum.length) { toast.error("No quedan números sin premio en el bombo."); return; }
    const unit = Math.min(prize.wins.length + 1, prize.units);
    setStage({ prize, unit, rolling: inDrum[0]!.number, result: null });
    timer.current = setInterval(() => setStage((s) => s && !s.result ? { ...s, rolling: inDrum[Math.floor(Math.random() * inDrum.length)]!.number } : s), 70);
    try {
      const [r] = await Promise.all([draw({ data: { prizeId: prize.id } }), new Promise((ok) => setTimeout(ok, 2400))]);
      setStage({ prize, unit, rolling: null, result: { number: r.number, nickname: r.nickname } });
      await reload();
    } catch (e) { setStage(null); err(e); } finally { if (timer.current) clearInterval(timer.current); }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-2 rounded-lg border bg-card p-4">
          <div className="font-medium">Página de premios</div>
          <p className="text-sm text-muted-foreground">Página pública con cada premio, su foto y quién lo ha donado. Se actualiza sola con lo que añadas aquí y se enlaza desde el formulario.</p>
          <div className="flex flex-wrap items-center gap-2 text-sm"><code className="break-all rounded bg-muted px-2 py-1 text-xs">{url}</code><Button size="sm" variant="outline" onClick={() => copy(url)}><Copy className="mr-1 h-4 w-4" />Copiar</Button><Button size="sm" variant="outline" asChild><a href={`/solidario/${d.event.slug}/premios`} target="_blank" rel="noreferrer"><ExternalLink className="mr-1 h-4 w-4" />Abrir</a></Button></div>
          <label className="flex items-start gap-3 border-t pt-3 text-sm"><Switch checked={d.event.more_prizes_coming} onCheckedChange={async (v) => { try { await setMore({ data: { id: d.event.id, value: v } }); toast.success(v ? "Aviso «muchos más por llegar» visible" : "Aviso oculto"); await reload(); } catch (e) { err(e); } }} /><span><span className="font-medium">Faltan aportaciones: «¡Y muchos más por llegar!»</span><span className="block text-xs text-muted-foreground">Añade una tarjeta al final del catálogo y lo indica en el botón de premios del formulario, en los tres idiomas. Apágalo cuando el catálogo esté completo.</span></span></label>
        </div>
        <div className="space-y-3 rounded-lg border bg-card p-4">
          <div className="font-medium">Sorteo</div>
          <p className="text-sm text-muted-foreground">{inDrum.length} {inDrum.length === 1 ? "número" : "números"} en el bombo · {unitsDrawn} de {unitsTotal} premios sorteados. Cada número opta a un solo premio; quien tiene más números tiene más opciones.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm" disabled={unitsDrawn >= unitsTotal || !inDrum.length || busy || !!stage || completeDraw.isPending} onClick={() => {
              if (!confirm(`¿Sortear los ${unitsTotal - unitsDrawn} premios pendientes de golpe? Se conservan los resultados existentes. No se publicarán resultados ni se enviarán correos.`)) return;
              completeDraw.mutate({ data: { eventId: d.event.id } });
            }}><Shuffle className="mr-1 h-4 w-4" />{completeDraw.isPending ? "Sorteando todos los premios…" : "Lanzar sorteo completo"}</Button>
            <Button size="sm" disabled={!toNotify || busy} onClick={async () => { if (!confirm(`¿Enviar el correo a las personas premiadas? Quedan ${toNotify} premios por avisar.`)) return; setBusy(true); try { const r = await notify({ data: { eventId: d.event.id } }); toast.success(`Correos enviados: ${r.sent} de ${r.people} personas`); await reload(); } catch (e) { err(e); } finally { setBusy(false); } }}><Send className="mr-1 h-4 w-4" />Avisar a premiados ({toNotify})</Button>
            <label className="flex items-center gap-2 text-sm"><Switch checked={d.event.results_published} onCheckedChange={async (v) => { try { await publish({ data: { id: d.event.id, published: v } }); toast.success(v ? "Resultados publicados" : "Resultados ocultos"); await reload(); } catch (e) { err(e); } }} />Publicar resultados</label>
          </div>
          <p className="text-xs text-muted-foreground">Al publicar, la página de premios muestra el número y el pseudónimo ganador de cada premio. Nunca correos.</p>
          <p className="text-xs text-muted-foreground" aria-live="polite">El sorteo completo conserva los premios ya sorteados. Si no hay un número disponible por cada premio pendiente, no asigna ninguno.</p>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="font-medium">Cajas para la entrega</div><span className="text-sm text-muted-foreground">{boxed} de {unitsTotal} cajas numeradas</span></div>
        <p className="text-sm text-muted-foreground">Pon a cada caja física una pegatina con su número. Si un juego tiene varias unidades, sus cajas llevan números seguidos. El correo a las personas premiadas indica la caja que les ha tocado.</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={!d.prizes.length || busy} title="Numera todas las cajas siguiendo el orden actual de la lista" onClick={() => { if (boxed && !confirm("Ya hay cajas numeradas: se van a renumerar todas de corrido en el orden actual de la lista. ¿Continuar?")) return; void run(async () => { const r = await numberBoxes({ data: { eventId: d.event.id, mode: "auto" } }); toast.success(`Cajas numeradas de la 1 a la ${r.boxes}`); }); }}><Hash className="mr-1 h-4 w-4" />Numerar de corrido (1 a {unitsTotal})</Button>
          <Button size="sm" variant={clickMode ? "default" : "outline"} disabled={!d.prizes.length} onClick={() => setClickMode((v) => !v)}><MousePointerClick className="mr-1 h-4 w-4" />{clickMode ? "Terminar de numerar" : "Numerar tocando"}</Button>
          <Button size="sm" variant="outline" disabled={!d.prizes.length} onClick={onDelivery}><PackageCheck className="mr-1 h-4 w-4" />Lista de entrega</Button>
          {boxed > 0 && <Button size="sm" variant="ghost" disabled={busy} onClick={() => { if (!confirm("¿Quitar el número de todas las cajas?")) return; void run(() => numberBoxes({ data: { eventId: d.event.id, mode: "clear" } }), "Números de caja quitados"); }}><Eraser className="mr-1 h-4 w-4" />Quitar números</Button>}
        </div>
        {clickMode && <p className="rounded-md bg-muted px-3 py-2 text-sm" aria-live="polite">Toca «Poner caja» en cada premio, en el orden en que los vayas colocando. Siguiente caja libre: <strong>{freeBoxStart(d.prizes, 1)}</strong>.</p>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">Premios{unitsTotal !== d.prizes.length ? ` · ${unitsTotal} unidades en total` : ""}</h3>
        <div className="flex flex-wrap gap-2">
          <PrizeExport prizes={d.prizes} filtered={filteredPrizes} eventTitle={d.event.title} slug={d.event.slug} winnerOf={(id) => { const t = ticketById.get(id); return t ? { number: t.number, nickname: people.get(t.email_key)?.nickname ?? "No disponible" } : undefined; }} />
          <Button size="sm" variant="outline" disabled={d.prizes.length < 2 || busy} title="Reordena todos los premios por nombre. Después puedes cambiar el orden de cualquiera desde su ficha." onClick={async () => { setBusy(true); try { await sortAz({ data: { eventId: d.event.id } }); toast.success("Premios ordenados de la A a la Z"); await reload(); } catch (e) { err(e); } finally { setBusy(false); } }}><ArrowDownAZ className="mr-1 h-4 w-4" />Ordenar alfabéticamente (A-Z)</Button>
          <Button size="sm" onClick={() => setEdit({ title: "", donor: "", description: "", image_url: "", sort_order: d.prizes.length ? Math.max(...d.prizes.map((p) => p.sort_order)) + 1 : 1, units: 1, box: "", i18n: trOf(null) })}><Plus className="mr-1 h-4 w-4" />Añadir premio</Button>
        </div>
      </div>
      <div className="space-y-2 rounded-lg border bg-card p-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <Input aria-label="Buscar premios o donantes" placeholder="Buscar juego o donante…" value={search.prizeQuery ?? ""} onChange={(e) => { void navigate({ search: (prev) => ({ ...prev, prizeQuery: e.target.value || undefined }), replace: true }); }} />
          <select aria-label="Filtrar por donante" className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={search.donor === undefined ? "all" : `donor:${search.donor}`} onChange={(e) => { void navigate({ search: (prev) => ({ ...prev, donor: e.target.value === "all" ? undefined : e.target.value.slice(6) }), replace: true }); }}>
            <option value="all">Todos los donantes</option>{donors.map((g) => <option key={g.key} value={`donor:${g.key}`}>{g.label} ({g.units} unidades)</option>)}
          </select>
          <select aria-label="Orden de la vista de premios" className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={order} onChange={(e) => { void navigate({ search: (prev) => ({ ...prev, prizeOrder: e.target.value }), replace: true }); }}>{Object.entries(CATALOG_ORDERS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm" aria-live="polite">{filteredPrizes.length} de {d.prizes.length} premios · {filteredPrizes.reduce((n, p) => n + p.units, 0)} unidades</p>
          <Button size="sm" variant="ghost" onClick={() => { void navigate({ search: (prev) => ({ ...prev, prizeQuery: undefined, donor: undefined, prizeOrder: undefined }), replace: true }); }}>Limpiar filtros de premios</Button>
        </div>
        <p className="text-xs text-muted-foreground">Este orden solo cambia la vista. «Ordenar alfabéticamente (A-Z)» y la numeración de corrido siguen usando el catálogo completo.</p>
      </div>
      <div className="divide-y rounded-lg border bg-card">
        {filteredPrizes.map((p) => {
          const left = p.units - p.wins.length;
          return (
            <div key={p.id} className="flex flex-wrap items-center gap-3 p-3">
              {p.image_url ? <img src={getLudoyaImageUrl(p.image_url)} alt="" className="h-16 w-16 rounded-md bg-muted object-contain" loading="lazy" /> : <div className="flex h-16 w-16 items-center justify-center rounded-md bg-muted"><Gift className="h-6 w-6 text-muted-foreground" /></div>}
              <div className="min-w-0 flex-1 basis-48">
                <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{p.title}</span>{p.units > 1 && <Badge variant="secondary">{p.units} unidades</Badge>}{p.box_start != null && <Badge variant="outline" className="tabular-nums">{boxLabel(p.box_start, p.units)}</Badge>}</div>
                <div className="text-xs text-muted-foreground">{p.donor ? `Donado por ${p.donor}` : "Sin donante indicado"}</div>
                {p.wins.map((w) => {
                  const t = ticketById.get(w.ticket_id);
                  const who = t ? people.get(t.email_key) : null;
                  return (
                    <div key={w.id} className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                      {(p.units > 1 || p.box_start != null) && <span className="text-xs text-muted-foreground">{[p.units > 1 ? `Unidad ${w.unit}` : "", boxLabel(boxOf(p.box_start, w.unit)) ?? ""].filter(Boolean).join(" · ")}</span>}
                      <Badge><Trophy className="mr-1 h-3 w-3" />{t ? ticketLabel(t.number) : "—"} · {who?.nickname ?? "—"}</Badge>
                      <span className="text-xs text-muted-foreground">{who?.email}{w.notified_at ? " · avisado" : " · sin avisar"}</span>
                      <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={async () => { if (!confirm(`¿Anular este resultado de «${p.title}»? El número ${t ? ticketLabel(t.number) : ""} vuelve al bombo.`)) return; try { await clear({ data: { winId: w.id } }); await reload(); } catch (e) { err(e); } }}>Anular</Button>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-1">
                {clickMode && (p.box_start == null
                  ? <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(() => setBox({ data: { prizeId: p.id, start: freeBoxStart(d.prizes, p.units) } }))}><Hash className="mr-1 h-4 w-4" />Poner {boxLabel(freeBoxStart(d.prizes, p.units), p.units)?.toLowerCase()}</Button>
                  : <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => setBox({ data: { prizeId: p.id, start: null } }))}>Quitar número</Button>)}
                {!clickMode && left > 0 && <Button size="sm" disabled={!!stage || completeDraw.isPending} onClick={() => startDraw(p)}><Shuffle className="mr-1 h-4 w-4" />{p.units > 1 ? `Sortear unidad ${p.wins.length + 1}/${p.units}` : "Sortear"}</Button>}
                <Button size="icon" variant="ghost" title="Editar" onClick={() => setEdit({ id: p.id, title: p.title, donor: p.donor, description: p.description, image_url: p.image_url ?? "", sort_order: p.sort_order, units: p.units, box: p.box_start != null ? String(p.box_start) : "", i18n: trOf(p.i18n) })}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" title="Eliminar" onClick={async () => { if (!confirm(p.wins.length ? `«${p.title}» ya tiene ${p.wins.length} ${p.wins.length === 1 ? "resultado sorteado" : "resultados sorteados"}, que se perderán. ¿Eliminar el premio?` : `¿Eliminar el premio «${p.title}»?`)) return; try { await del({ data: { id: p.id } }); await reload(); } catch (e) { err(e); } }}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          );
        })}
        {!d.prizes.length && <p className="p-4 text-sm text-muted-foreground">Añade los juegos y regalos que se van a sortear.</p>}
        {!!d.prizes.length && !filteredPrizes.length && <p className="p-4 text-sm text-muted-foreground">No hay premios que coincidan con estos filtros.</p>}
      </div>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.id ? "Editar premio" : "Añadir premio"}</DialogTitle></DialogHeader>
          {edit && (
            <div className="space-y-3">
              <GameSearch onPick={(g) => setEdit((c) => c && ({ ...c, title: g.title, image_url: g.image_url }))} />
              <ImagePicker url={getLudoyaImageUrl(edit.image_url)} onChange={(u) => setEdit({ ...edit, image_url: u })} height="h-40" onUploadingChange={setUploading} />
              <div><Label>Premio</Label><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="Catan" /></div>
              <div><Label>Donado por</Label><Input value={edit.donor} onChange={(e) => setEdit({ ...edit, donor: e.target.value })} placeholder="Devir" /></div>
              <div><Label>Descripción (opcional)</Label><Textarea rows={2} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
              <div className="flex flex-wrap gap-3">
                <div className="w-28"><Label htmlFor="sol-prize-units">Unidades</Label><Input id="sol-prize-units" type="number" min={1} max={99} value={edit.units} onChange={(e) => setEdit({ ...edit, units: Math.max(1, Math.min(99, Math.round(Number(e.target.value)) || 1)) })} /></div>
                <div className="w-28"><Label htmlFor="sol-prize-order">Orden</Label><Input id="sol-prize-order" type="number" min={0} value={edit.sort_order} onChange={(e) => setEdit({ ...edit, sort_order: Number(e.target.value) })} /></div>
                <div className="w-28"><Label htmlFor="sol-prize-box">Caja n.º</Label><Input id="sol-prize-box" type="number" min={1} max={9999} placeholder="—" value={edit.box} onChange={(e) => setEdit({ ...edit, box: e.target.value.replace(/\D/g, "").slice(0, 4) })} /></div>
              </div>
              {edit.box && edit.units > 1 && <p className="text-xs text-muted-foreground">Sus {edit.units} unidades ocuparán las {boxLabel(Number(edit.box), edit.units)?.toLowerCase()}.</p>}
              <p className="text-xs text-muted-foreground">Si hay varias copias del mismo juego, pon cuántas: se ve una sola tarjeta con «{edit.units > 1 ? edit.units : 3} unidades» y cada copia se sortea por separado.</p>
              <details className="rounded-lg border p-3" open={!!(edit.i18n.ca.title || edit.i18n.en.title || edit.i18n.ca.description || edit.i18n.en.description)}>
                <summary className="cursor-pointer text-sm font-medium">Catalán e inglés (opcional)</summary>
                <p className="mt-2 text-xs text-muted-foreground">Lo que dejes vacío se muestra en castellano. Los títulos de juegos no suelen necesitar traducción.</p>
                <div className="mt-3 space-y-3">
                  {(["ca", "en"] as const).map((l) => (
                    <div key={l} className="space-y-2">
                      <Label>{SOL_LANG_NAMES[l]}</Label>
                      <Input value={edit.i18n[l].title ?? ""} placeholder={edit.title || "Premio"} onChange={(e) => setEdit({ ...edit, i18n: { ...edit.i18n, [l]: { ...edit.i18n[l], title: e.target.value } } })} />
                      <Textarea rows={2} value={edit.i18n[l].description ?? ""} placeholder={edit.description || "Descripción"} onChange={(e) => setEdit({ ...edit, i18n: { ...edit.i18n, [l]: { ...edit.i18n[l], description: e.target.value } } })} />
                    </div>
                  ))}
                  <Button type="button" size="sm" variant="outline" disabled={translating || !edit.description.trim()} onClick={async () => {
                    setTranslating(true);
                    try {
                      const r = await translate({ data: { texts: { description: edit.description } } });
                      setEdit((c) => c && ({ ...c, i18n: { ca: { ...c.i18n.ca, description: c.i18n.ca.description?.trim() ? c.i18n.ca.description : r.ca.description ?? "" }, en: { ...c.i18n.en, description: c.i18n.en.description?.trim() ? c.i18n.en.description : r.en.description ?? "" } } }));
                    } catch (e) { err(e); } finally { setTranslating(false); }
                  }}><Languages className="mr-1 h-4 w-4" />{translating ? "Traduciendo…" : "Traducir la descripción"}</Button>
                </div>
              </details>
            </div>
          )}
          <DialogFooter><Button disabled={uploading || !edit?.title.trim()} onClick={async () => { if (!edit) return; try { const { box, ...prize } = edit; await save({ data: { ...prize, box_start: box ? Number(box) : null, eventId: d.event.id } }); setEdit(null); await reload(); } catch (e) { err(e); } }}>{uploading ? "Subiendo imagen…" : "Guardar"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>


      <Dialog open={!!stage} onOpenChange={(o) => { if (!o && stage?.result) setStage(null); }}>
        <DialogContent className="text-center">
          <DialogHeader><DialogTitle className="text-center">{stage?.prize.title}{stage && stage.prize.units > 1 ? ` · unidad ${stage.unit}/${stage.prize.units}` : ""}{stage && stage.prize.box_start != null ? ` · ${boxLabel(boxOf(stage.prize.box_start, stage.unit))}` : ""}</DialogTitle></DialogHeader>
          {stage && (
            <div className="space-y-3 py-4" aria-live="polite">
              <div className={`font-display text-7xl tabular-nums ${stage.result ? "text-primary" : "text-muted-foreground"}`}>{ticketLabel(stage.result?.number ?? stage.rolling ?? 0)}</div>
              {stage.result ? <><div className="text-2xl font-medium">{stage.result.nickname}</div><p className="text-sm text-muted-foreground">Número premiado. Avisa a las personas premiadas cuando termines el sorteo.</p></> : <p className="text-sm text-muted-foreground">Girando el bombo…</p>}
            </div>
          )}
          {stage?.result && <DialogFooter className="sm:justify-center"><Button onClick={() => setStage(null)}>Continuar</Button></DialogFooter>}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Entidades que han donado: su logo se ve en el formulario y en la página de premios. */
function Delivery({ d, reload }: P) {
  const people = usePeople(d);
  const lookupUrl = `https://kleff.es/solidario/${d.event.slug}/consulta`;
  const qrRef = useRef<HTMLDivElement>(null);
  const downloadQr = () => {
    const c = qrRef.current?.querySelector("canvas");
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `qr-consulta-${d.event.slug}.png`;
    a.click();
  };
  const setDelivered = useServerFn(solidarioAdminSetDelivered);
  const deliverPerson = useServerFn(solidarioAdminDeliverPerson);
  const deliveryMutation = useMutation({ mutationFn: setDelivered, onSuccess: async () => { await reload(); }, onError: err });
  const personMutation = useMutation({ mutationFn: deliverPerson, onSuccess: async () => { toast.success("Premios pendientes marcados como entregados"); await reload(); }, onError: err });
  const [onlyPending, setOnlyPending] = useState(false);
  const [deliveryView, setDeliveryView] = useState<"people" | "boxes">("people");
  const [deliveryQuery, setDeliveryQuery] = useState("");
  const ticketById = useMemo(() => new Map(d.tickets.map((t) => [t.id, t])), [d]);
  const unitsTotal = d.prizes.reduce((n, p) => n + p.units, 0);
  const unitsDrawn = d.prizes.reduce((n, p) => n + p.wins.length, 0);
  const boxed = d.prizes.reduce((n, p) => n + (p.box_start != null ? p.units : 0), 0);
  const rows = useMemo(() => deliveryRows(d.prizes), [d]);
  const delivered = rows.filter((r) => r.win?.delivered_at).length;
  const winnerOf = (ticketId: string) => { const t = ticketById.get(ticketId); return { t, who: t ? people.get(t.email_key) : null }; };
  const groups = deliveryGroups(rows, d.tickets).sort((a, b) => (people.get(a.key)?.nickname ?? a.key).localeCompare(people.get(b.key)?.nickname ?? b.key, "es", { sensitivity: "base" }));
  const collected = groups.filter((g) => g.delivered === g.rows.length).length;
  const deliveryBusy = deliveryMutation.isPending || personMutation.isPending;
  const matches = (r: typeof rows[number]) => {
    const w = r.win ? winnerOf(r.win.ticket_id) : null;
    return deliveryMatches(r, w?.who?.nickname ?? "", w?.who?.email ?? w?.t?.email_key ?? "", deliveryQuery, onlyPending);
  };
  const visibleRows = rows.filter(matches);
  const visibleGroups = groups.filter((g) => g.rows.some(matches));
  const deliveryRow = (r: typeof rows[number]) => {
    const w = r.win ? winnerOf(r.win.ticket_id) : null;
    const win = r.win;
    const done = !!win?.delivered_at;
    const inner = <>
      <span className="font-display text-2xl tabular-nums" title="Número de caja">{r.box ?? "—"}</span>
      <span className="min-w-0">
        <span className="block font-medium">{r.prize.title}{r.prize.units > 1 && <span className="font-normal text-muted-foreground"> · unidad {r.unit}/{r.prize.units}</span>}</span>
        <span className="block text-xs text-muted-foreground">{win ? `${w?.t ? ticketLabel(w.t.number) : "—"} · ${w?.who?.nickname ?? "—"}` : "Sin sortear"}</span>
        {win?.delivered_at && <span className="block text-xs text-muted-foreground">Entregado · {fmtDate(win.delivered_at)}</span>}
      </span>
      {win && <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 ${done ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40"}`}>{done && <Check className="h-5 w-5" />}</span>}
    </>;
    const cls = "grid w-full grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-3 p-3 text-left text-sm";
    return win
      ? <button key={r.key} type="button" aria-pressed={done} aria-label={`Entregado: ${r.prize.title}, caja ${r.box ?? "sin número"}`} disabled={deliveryBusy} onClick={() => deliveryMutation.mutate({ data: { winId: win.id, delivered: !done } })} className={`${cls} min-h-16 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-60 ${done ? "bg-muted/50" : ""}`}>{inner}</button>
      : <div key={r.key} className={`${cls} text-muted-foreground`}>{inner}</div>;
  };
  const deliveryCsv = () => {
    const csv = ["caja;premio;unidad;numero;pseudonimo;correo;entregado", ...rows.map((r) => { const w = r.win ? winnerOf(r.win.ticket_id) : null; return [r.box ?? "", r.prize.title, `${r.unit}/${r.prize.units}`, w?.t?.number ?? "", w?.who?.nickname ?? "", w?.who?.email ?? "", r.win?.delivered_at ? "sí" : "no"].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"); })].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    a.download = `entrega-${d.event.slug}.csv`;
    a.click();
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 rounded-lg border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="space-y-2">
          <div className="font-medium">Consulta de números y premios</div>
          <p className="text-sm text-muted-foreground">Comparte este enlace o su QR: cada persona escribe su correo o pseudónimo y ve solo sus números y, si le ha tocado, el número y el título del premio. Funciona aunque no publiques los resultados y no enseña nada de nadie más.</p>
          <code className="block break-all rounded bg-muted px-2 py-1 text-xs">{lookupUrl}</code>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => copy(lookupUrl)}><Copy className="mr-1 h-4 w-4" />Copiar enlace</Button>
            <Button size="sm" variant="outline" onClick={downloadQr}><Download className="mr-1 h-4 w-4" />Descargar QR</Button>
            <Button size="sm" variant="outline" asChild><a href={`/solidario/${d.event.slug}/consulta`} target="_blank" rel="noreferrer"><ExternalLink className="mr-1 h-4 w-4" />Abrir</a></Button>
          </div>
        </div>
        <div ref={qrRef} className="mx-auto w-fit rounded bg-background p-2"><QRCodeCanvas value={lookupUrl} size={1024} marginSize={2} style={{ width: 160, height: 160 }} /></div>
      </div>

      <div className="space-y-3">
        <div className="font-medium">Entrega de premios</div>
        <p className="text-sm text-muted-foreground">Toca un premio para marcarlo como entregado; tócalo otra vez si te equivocas.</p>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="text-muted-foreground" aria-live="polite">{delivered} de {unitsDrawn} premios sorteados entregados · {collected} de {groups.length} personas han recogido todo</span>
        <label className="flex items-center gap-2"><Switch checked={onlyPending} onCheckedChange={setOnlyPending} />Solo por entregar</label>
        <Button size="sm" variant="outline" className="ml-auto" onClick={deliveryCsv}><Download className="mr-1 h-4 w-4" />CSV</Button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Vista de entrega">
        <Button size="sm" variant={deliveryView === "people" ? "default" : "outline"} aria-pressed={deliveryView === "people"} onClick={() => setDeliveryView("people")}>Por persona</Button>
        <Button size="sm" variant={deliveryView === "boxes" ? "default" : "outline"} aria-pressed={deliveryView === "boxes"} onClick={() => setDeliveryView("boxes")}>Por cajas</Button>
      </div>
      <Input aria-label="Buscar premios para entregar" placeholder="Buscar por pseudónimo, correo o caja…" value={deliveryQuery} onChange={(e) => setDeliveryQuery(e.target.value)} />
      {boxed < unitsTotal && <p className="text-xs text-muted-foreground">Hay {unitsTotal - boxed} {unitsTotal - boxed === 1 ? "caja" : "cajas"} sin número: aparecen al final.</p>}
      {deliveryView === "boxes" ? <div className="divide-y rounded-lg border">{visibleRows.map(deliveryRow)}</div> : <div className="space-y-3">
        {visibleGroups.map((g) => <section key={g.key} className="overflow-hidden rounded-lg border" aria-label={`Premios de ${people.get(g.key)?.nickname ?? g.key}`}>
          <div className="space-y-2 bg-muted/40 p-3">
            <div className="font-medium">{people.get(g.key)?.nickname ?? "—"} · {g.rows.length} {g.rows.length === 1 ? "premio" : "premios"}</div>
            <div className="break-all text-xs text-muted-foreground">{people.get(g.key)?.email ?? g.key} · {g.delivered}/{g.rows.length} entregados</div>
            <Button size="sm" variant="outline" disabled={deliveryBusy || g.delivered === g.rows.length} onClick={() => personMutation.mutate({ data: { eventId: d.event.id, email: g.key } })}>{g.delivered === g.rows.length ? "Todos entregados" : "Marcar todos como entregados"}</Button>
            {deliveryQuery.trim() && <p className="text-xs text-muted-foreground">Se muestran todos sus premios; el botón entrega todos los pendientes de esta persona.</p>}
          </div>
          <div className="divide-y">{g.rows.filter((r) => !onlyPending || !r.win?.delivered_at).map(deliveryRow)}</div>
        </section>)}
      </div>}
      {(deliveryView === "boxes" ? !visibleRows.length : !visibleGroups.length) && <p className="py-4 text-sm text-muted-foreground">{unitsDrawn === 0 && deliveryView === "people" ? "Todavía no hay personas premiadas. Puedes ver las unidades en Por cajas." : "No hay premios que coincidan con la búsqueda y los filtros."}</p>}
      </div>
    </div>
  );
}

function Sponsors({ d, reload }: P) {
  const save = useServerFn(solidarioAdminSaveSponsor);
  const del = useServerFn(solidarioAdminDeleteSponsor);
  const [edit, setEdit] = useState<{ id?: string; name: string; logo_url: string; website: string; sort_order: number } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-xl">
          <h3 className="font-medium">Entidades colaboradoras</h3>
          <p className="text-sm text-muted-foreground">Editoriales, tiendas y empresas que han donado. Sus logos aparecen destacados en el formulario de aportación y en la página de premios. Mejor un PNG o WebP con fondo transparente.</p>
        </div>
        <Button size="sm" onClick={() => setEdit({ name: "", logo_url: "", website: "", sort_order: d.sponsors.length ? Math.max(...d.sponsors.map((x) => x.sort_order)) + 1 : 1 })}><Plus className="mr-1 h-4 w-4" />Añadir entidad</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {d.sponsors.map((x) => (
          <div key={x.id} className="flex items-center gap-3 rounded-lg border bg-card p-3">
            {x.logo_url ? <img src={x.logo_url} alt="" loading="lazy" className="h-14 w-20 shrink-0 rounded bg-background object-contain" /> : <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded bg-muted"><Building2 className="h-6 w-6 text-muted-foreground" /></div>}
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{x.name}</div>
              <div className="truncate text-xs text-muted-foreground">{x.website ? x.website.replace(/^https?:\/\//, "") : "Sin web"}{!x.logo_url && " · sin logo (se muestra el nombre)"}</div>
            </div>
            <Button size="icon" variant="ghost" title="Editar" onClick={() => setEdit({ id: x.id, name: x.name, logo_url: x.logo_url ?? "", website: x.website ?? "", sort_order: x.sort_order })}><Pencil className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" title="Eliminar" onClick={async () => { if (!confirm(`¿Quitar «${x.name}» de las entidades colaboradoras?`)) return; try { await del({ data: { id: x.id } }); await reload(); } catch (e) { err(e); } }}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
      {!d.sponsors.length && <p className="text-sm text-muted-foreground">Aún no hay ninguna entidad. Mientras no añadas ninguna, el bloque no se muestra en la página.</p>}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.id ? "Editar entidad" : "Añadir entidad"}</DialogTitle></DialogHeader>
          {edit && (
            <div className="space-y-3">
              <div><Label>Logo</Label><ImagePicker url={edit.logo_url} onChange={(u) => setEdit((c) => c && ({ ...c, logo_url: u }))} height="h-32" label="Subir logo" onUploadingChange={setUploading} /></div>
              <div><Label htmlFor="sol-sponsor-name">Nombre</Label><Input id="sol-sponsor-name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Devir" /></div>
              <div><Label htmlFor="sol-sponsor-web">Web (opcional)</Label><Input id="sol-sponsor-web" inputMode="url" value={edit.website} onChange={(e) => setEdit({ ...edit, website: e.target.value })} placeholder="https://devir.es" /><p className="mt-1 text-xs text-muted-foreground">Si la pones, el logo enlaza a su web.</p></div>
              <div className="w-28"><Label htmlFor="sol-sponsor-order">Orden</Label><Input id="sol-sponsor-order" type="number" min={0} value={edit.sort_order} onChange={(e) => setEdit({ ...edit, sort_order: Number(e.target.value) })} /></div>
            </div>
          )}
          <DialogFooter><Button disabled={uploading || saving || !edit?.name.trim()} onClick={async () => { if (!edit) return; setSaving(true); try { await save({ data: { ...edit, eventId: d.event.id } }); setEdit(null); await reload(); } catch (e) { err(e); } finally { setSaving(false); } }}>{uploading ? "Subiendo logo…" : "Guardar"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type GameHit = Awaited<ReturnType<typeof solidarioAdminSearchGames>>[number];
/** Busca un juego en la ludoteca del club y en Ludoya para rellenar el premio con su título y la imagen de su caja. */
function GameSearch({ onPick }: { onPick: (g: GameHit) => void }) {
  const search = useServerFn(solidarioAdminSearchGames);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<GameHit[] | null>(null);
  const [loading, setLoading] = useState(false);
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
  return (
    <div className="space-y-2 rounded-lg border bg-muted/40 p-3">
      <Label htmlFor="sol-game-search">Buscar el juego (ludoteca y Ludoya)</Label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input id="sol-game-search" className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Catan, Wingspan, Dixit…" autoComplete="off" />
      </div>
      {loading && <p className="text-xs text-muted-foreground">Buscando…</p>}
      {!loading && hits && !hits.length && <p className="text-xs text-muted-foreground">No hay juegos con ese nombre. Puedes escribir el premio y subir su foto a mano.</p>}
      {!!hits?.length && (
        <ul className="max-h-56 divide-y overflow-y-auto rounded-md border bg-background">
          {hits.map((g) => (
            <li key={`${g.source}-${g.title}-${g.year ?? ""}-${g.image_url}`}>
              <button type="button" className="flex w-full items-center gap-3 p-2 text-left hover:bg-muted" onClick={() => { onPick(g); setQ(""); }}>
                <img src={getLudoyaImageUrl(g.image_url)} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded bg-muted object-contain" />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{g.title}</span><span className="block text-xs text-muted-foreground">{[g.year, g.source === "club" ? "Ludoteca KLEFF" : "Ludoya"].filter(Boolean).join(" · ")}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">Al elegir un juego se rellenan el nombre y la imagen de su caja; después puedes cambiarlos.</p>
    </div>
  );
}

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const dt = new Date(iso);
  return new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function MethodsPicker({ d, reload }: P) {
  const setMethods = useServerFn(solidarioAdminSetMethods);
  const [busy, setBusy] = useState(false);
  const on = d.event.payment_methods;
  const toggle = async (m: PaymentMethod, v: boolean) => {
    const next = PAYMENT_METHODS.filter((x) => (x === m ? v : on.includes(x)));
    if (!next.length) { toast.error("Deja al menos una forma de abono."); return; }
    setBusy(true);
    try { await setMethods({ data: { id: d.event.id, methods: next } }); toast.success("Formas de abono actualizadas"); await reload(); } catch (e) { err(e); } finally { setBusy(false); }
  };
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium leading-none">Formas de abono en el formulario</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2 pt-1">
        {PAYMENT_METHODS.map((m) => (
          <label key={m} className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-primary" checked={on.includes(m)} disabled={busy} onChange={(x) => toggle(m, x.target.checked)} />
            {METHOD[m]}
          </label>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">El formulario solo muestra las marcadas (se guarda al marcar). Con una sola, sale ya elegida. Explica cada una en «Cómo hacer el abono».</p>
    </fieldset>
  );
}

function Settings({ d, reload }: P) {
  const save = useServerFn(solidarioAdminUpdate);
  const translate = useServerFn(solidarioAdminTranslate);
  const [lang, setLang] = useState<SolLang>("es");
  const [tr, setTr] = useState<Tr>(() => trOf(d.event.i18n));
  const [translating, setTranslating] = useState(false);
  const [auto, setAuto] = useState(true);
  const [saving, setSaving] = useState(false);
  // Traducciones retocadas a mano en esta visita: la traducción automática al guardar no las pisa.
  const manual = useRef(new Set<string>());
  const setManual = (l: "ca" | "en", key: string, v: string) => { manual.current.add(`${l}.${key}`); setTr((c) => ({ ...c, [l]: { ...c[l], [key]: v } })); };
  const e = d.event;
  const [f, setF] = useState({
    title: e.title, slug: e.slug, date: toLocalInput(e.event_date), location: e.location ?? "", cover_url: e.cover_url ?? "", status: e.status,
    description: e.description, payment_info: e.payment_info, legal_info: e.legal_info, prizes_intro: e.prizes_intro,
    per: String(e.euros_per_ticket).replace(".", ","), bonus: e.bonus_enabled, every: String(e.bonus_every).replace(".", ","), extra: e.bonus_tickets,
  });
  const [uploading, setUploading] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);
  const url = `https://kleff.es/${f.slug}`;
  const per = parseAmount(f.per), every = parseAmount(f.every);
  const rules = per && every ? { euros_per_ticket: per, bonus_enabled: f.bonus, bonus_every: every, bonus_tickets: Number(f.extra) || 1 } : null;
  const downloadQr = () => {
    const c = qrRef.current?.querySelector("canvas");
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `qr-${e.slug}.png`;
    a.click();
  };
  const base = (): Record<string, string> => ({ title: f.title, location: f.location, description: f.description, payment_info: f.payment_info, legal_info: f.legal_info, prizes_intro: f.prizes_intro });
  const saved: Record<string, string> = { title: e.title, location: e.location ?? "", description: e.description, payment_info: e.payment_info, legal_info: e.legal_info, prizes_intro: e.prizes_intro };
  const submit = async () => {
    if (!rules) { toast.error("Revisa los importes de las reglas de la rifa."); return; }
    setSaving(true);
    try {
      let i18n = tr, translated = false, failed = false;
      if (auto) {
        // Se traduce lo que ha cambiado en castellano y lo que aún no tiene traducción; lo retocado a mano se respeta.
        const texts = base();
        const stale = (l: "ca" | "en", k: string) => !manual.current.has(`${l}.${k}`) && (texts[k] !== saved[k] || !tr[l][k]?.trim());
        const need = Object.entries(texts).filter(([k, v]) => v.trim() && (stale("ca", k) || stale("en", k)));
        const next = trOf(tr);
        for (const l of ["ca", "en"] as const) for (const [k, v] of Object.entries(texts)) if (!v.trim()) delete next[l][k];
        if (need.length) {
          try {
            const r = await translate({ data: { texts: Object.fromEntries(need) } });
            for (const l of ["ca", "en"] as const) for (const [k, v] of Object.entries(r[l])) if (stale(l, k)) next[l][k] = v;
            translated = true;
          } catch { failed = true; }
        }
        i18n = next;
        setTr(next);
      }
      await save({ data: { id: e.id, title: f.title, slug: f.slug, event_date: f.date ? new Date(f.date).toISOString() : null, location: f.location, cover_url: f.cover_url, status: f.status, description: f.description, payment_info: f.payment_info, legal_info: f.legal_info, prizes_intro: f.prizes_intro, i18n, ...rules } });
      manual.current.clear();
      if (failed) toast.warning("Guardado, pero la traducción automática ha fallado. Vuelve a guardar para reintentarla.");
      else toast.success(translated ? "Guardado y traducido al catalán y al inglés" : "Guardado");
      await reload();
    } catch (x) { err(x); } finally { setSaving(false); }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div className="space-y-5">
        <section className="space-y-3">
          <div><Label>Título</Label><Input value={f.title} onChange={(x) => setF({ ...f, title: x.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Fecha y hora</Label><Input type="datetime-local" value={f.date} onChange={(x) => setF({ ...f, date: x.target.value })} /></div>
            <div><Label>Lugar</Label><Input value={f.location} onChange={(x) => setF({ ...f, location: x.target.value })} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
            <div><Label>Enlace</Label><div className="flex items-center gap-1 text-sm text-muted-foreground">kleff.es/<Input value={f.slug} onChange={(x) => setF({ ...f, slug: x.target.value })} /></div></div>
            <div><Label>Estado</Label>
              <select className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={f.status} onChange={(x) => setF({ ...f, status: x.target.value as typeof f.status })}>
                <option value="draft">Borrador (no visible)</option><option value="open">Abierto</option><option value="closed">Cerrado (sin formulario)</option>
              </select>
            </div>
          </div>
          <div><Label>Imagen de cabecera</Label><ImagePicker url={f.cover_url} onChange={(u) => setF({ ...f, cover_url: u })} height="h-48" onUploadingChange={setUploading} /></div>
        </section>

        <section className="space-y-3 rounded-lg border bg-card p-4">
          <h3 className="font-medium">Reglas de la rifa</h3>
          <div className="flex flex-wrap items-end gap-2 text-sm"><span className="pb-2.5">1 número por cada</span><Input className="w-24" inputMode="decimal" value={f.per} onChange={(x) => setF({ ...f, per: x.target.value })} /><span className="pb-2.5">€ aportados</span></div>
          <label className="flex items-center gap-3 text-sm"><Switch checked={f.bonus} onCheckedChange={(v) => setF({ ...f, bonus: v })} /><span className="font-medium">Números extra por tramo</span></label>
          {f.bonus && <div className="flex flex-wrap items-end gap-2 text-sm"><Input className="w-20" type="number" min={1} max={100} value={f.extra} onChange={(x) => setF({ ...f, extra: Number(x.target.value) })} /><span className="pb-2.5">números extra por cada</span><Input className="w-24" inputMode="decimal" value={f.every} onChange={(x) => setF({ ...f, every: x.target.value })} /><span className="pb-2.5">€</span></div>}
          {rules && <p className="text-sm text-muted-foreground">{describeRules(rules)}. Ejemplos: {[5, 10, 20, 50].map((a) => `${a} € → ${ticketsFor(a, rules)}`).join(" · ")} números.</p>}
          <p className="text-xs text-muted-foreground">Los números se calculan sobre el total validado de cada persona (mismo correo). Fija las reglas antes de validar pagos: los números ya emitidos solo se recalculan cuando esa persona vuelve a aportar o editas su importe.</p>
        </section>

        <section className="space-y-3 rounded-lg border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-medium">Textos</h3>
            <LangTabs lang={lang} onChange={setLang} filled={(l) => Object.values(tr[l]).some((v) => v.trim())} />
          </div>
          {lang === "es" ? (
            <>
              <p className="text-xs text-muted-foreground">Es una sola edición con un solo enlace: la página lleva un selector ES / CA / EN. Escribe aquí en castellano; con los botones de cada cuadro puedes poner negrita, cursiva y listas.</p>
              <label className="flex items-start gap-3 rounded-md border bg-muted/40 p-3 text-sm"><Switch checked={auto} onCheckedChange={setAuto} /><span><span className="font-medium">Traducir al catalán y al inglés al guardar</span><span className="block text-xs text-muted-foreground">Se traduce solo lo que cambies en castellano y lo que aún no tenga traducción. Lo que retoques a mano en las otras pestañas se respeta.</span></span></label>
              <div><Label>Información del evento</Label><RichTextarea rows={6} value={f.description} onChange={(v) => setF({ ...f, description: v })} placeholder="Qué es el evento, a quién va destinada la recaudación…" /></div>
              <MethodsPicker d={d} reload={reload} />
              <div><Label>Cómo hacer el abono</Label><RichTextarea rows={4} value={f.payment_info} onChange={(v) => setF({ ...f, payment_info: v })} placeholder="Bizum al 600 000 000 o transferencia a ES00…" /><p className="mt-1 text-xs text-muted-foreground">El formulario y los correos añaden solos el aviso de indicar el pseudónimo en el concepto.</p></div>
              <div><Label>Información legal</Label><RichTextarea rows={4} value={f.legal_info} onChange={(v) => setF({ ...f, legal_info: v })} /></div>
              <div><Label>Texto de la página de premios</Label><RichTextarea rows={3} value={f.prizes_intro} onChange={(v) => setF({ ...f, prizes_intro: v })} placeholder="Gracias a las editoriales y personas que han donado estos juegos…" /></div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">Estos textos se traducen solos al guardar. Puedes retocarlos aquí; lo que dejes vacío se muestra en castellano.</p>
                <Button type="button" size="sm" variant="outline" disabled={translating} onClick={async () => {
                  if (!confirm("Se volverán a traducir todos los textos desde el castellano y se sustituirán los de catalán e inglés. ¿Continuar?")) return;
                  setTranslating(true);
                  try {
                    const r = await translate({ data: { texts: base() } });
                    setTr((c) => { const n = trOf(c); for (const l of ["ca", "en"] as const) for (const [k, v] of Object.entries(r[l])) { n[l][k] = v; manual.current.add(`${l}.${k}`); } return n; });
                    toast.success("Traducción lista en catalán e inglés. Revísala y guarda.");
                  } catch (x) { err(x); } finally { setTranslating(false); }
                }}><Languages className="mr-1 h-4 w-4" />{translating ? "Traduciendo…" : "Traducir todo de nuevo"}</Button>
              </div>
              {([["title", "Título", 0, f.title], ["location", "Lugar", 0, f.location], ["description", "Información del evento", 6, f.description], ["payment_info", "Cómo hacer el abono", 4, f.payment_info], ["legal_info", "Información legal", 4, f.legal_info], ["prizes_intro", "Texto de la página de premios", 3, f.prizes_intro]] as const).map(([key, label, rows, base]) => (
                <div key={`${lang}-${key}`}>
                  <Label>{label} · {SOL_LANG_NAMES[lang]}</Label>
                  {rows
                    ? <RichTextarea rows={rows} value={tr[lang][key] ?? ""} placeholder={base} onChange={(v) => setManual(lang, key, v)} />
                    : <Input value={tr[lang][key] ?? ""} placeholder={base} onChange={(x) => setManual(lang, key, x.target.value)} />}
                </div>
              ))}
            </>
          )}
        </section>
        <Button onClick={submit} disabled={uploading || saving}>{uploading ? "Subiendo imagen…" : saving ? "Guardando…" : "Guardar"}</Button>
      </div>
      <div className="h-fit space-y-2 rounded-lg border bg-card p-4 text-center">
        <div ref={qrRef} className="mx-auto w-fit rounded bg-background p-2"><QRCodeCanvas value={url} size={1024} marginSize={2} style={{ width: 200, height: 200 }} /></div>
        <div className="break-all text-xs text-muted-foreground">{url}</div>
        <div className="flex justify-center gap-2">
          <Button size="sm" variant="outline" onClick={downloadQr}><Download className="mr-1 h-4 w-4" />QR</Button>
          <Button size="sm" variant="outline" onClick={() => copy(url)}><Copy className="mr-1 h-4 w-4" />Enlace</Button>
        </div>
      </div>
    </div>
  );
}
