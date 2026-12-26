import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Gift, Pause, Play, RotateCcw, Send } from "lucide-react";
import { solidarioAdminPickupGet, solidarioAdminPickupRetry, solidarioAdminPickupSave, solidarioAdminPickupSendNow } from "@/lib/solidario.functions";
import { pickupDeadlineText } from "@/lib/solidario-pickup";
import { ticketLabel } from "@/lib/solidario";
import { SOL_LANGS, SOL_LANG_NAMES, solCopy, type SolLang } from "@/lib/solidario-i18n";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type State = Awaited<ReturnType<typeof solidarioAdminPickupGet>>;
const err = (e: unknown) => toast.error((e as Error).message);
const plain = (s: string) => s.replace(/<[^>]+>/g, "");
const when = (iso: string) => new Date(iso).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });
const pad = (n: number) => String(n).padStart(2, "0");
/** Valor para el campo de fecha y hora, en la hora de este dispositivo. */
const toInput = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const STATUS: Record<string, string> = { pending: "Por enviar", sending: "Enviando", sent: "Enviado", failed: "Con fallo", skipped: "No enviado" };
const SAMPLE = [{ number: 42, prize: "Catan", box: 12 }, { number: 108, prize: "Dixit", box: null }];

/** Recordatorio de recogida: plazo, momento del envío, vista previa y la lista exacta de destinatarios. */
export function PickupMail({ eventId, title }: { eventId: string; title: string }) {
  const get = useServerFn(solidarioAdminPickupGet);
  const save = useServerFn(solidarioAdminPickupSave);
  const sendNow = useServerFn(solidarioAdminPickupSendNow);
  const retry = useServerFn(solidarioAdminPickupRetry);
  const [s, setS] = useState<State | null>(null);
  const [deadline, setDeadline] = useState("");
  const [custom, setCustom] = useState("");
  const [lang, setLang] = useState<SolLang>("es");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (reset: boolean) => {
    const r = await get({ data: { eventId } });
    setS(r);
    if (reset) { setDeadline(r.deadline ?? ""); setCustom(r.customAt ? toInput(r.customAt) : ""); }
  }, [get, eventId]);
  useEffect(() => { load(true).catch(err); }, [load]);

  if (!s) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  const run = async (key: string, fn: () => Promise<void>) => { setBusy(key); try { await fn(); } catch (e) { err(e); } finally { setBusy(null); } };
  const dirty = deadline !== (s.deadline ?? "") || custom !== (s.customAt ? toInput(s.customAt) : "");
  const store = (paused: boolean, msg: string) => run("save", async () => {
    if (custom && Number.isNaN(new Date(custom).getTime())) throw new Error("Revisa la fecha y la hora del envío.");
    await save({ data: { eventId, deadline: deadline || null, sendAt: custom ? new Date(custom).toISOString() : null, paused } });
    await load(true);
    toast.success(msg);
  });
  const now = () => {
    if (dirty) { toast.error("Guarda primero los cambios."); return; }
    const first = Math.min(s.waiting, s.batch);
    if (!confirm(`Se enviará ahora el recordatorio a ${first} ${first === 1 ? "persona" : "personas"} con premios pendientes. ¿Enviar?`)) return;
    void run("now", async () => {
      const r = await sendNow({ data: { eventId } });
      await load(true);
      if (r.failed) toast.warning(`Enviados ${r.sent}; ${r.failed} no han salido y se reintentarán.`);
      else toast.success(`Recordatorio enviado: ${r.sent} ${r.sent === 1 ? "correo" : "correos"}`);
    });
  };

  const t = solCopy[lang];
  const date = pickupDeadlineText(deadline || null, lang);
  const troubled = s.failed + s.stuck;
  const status =
    s.block === "paused" ? "En pausa: no saldrá ningún recordatorio hasta que lo reanudes."
    : s.block === "undated" ? "Esta edición no tiene fecha: pon la fecha del evento en Ajustes o elige aquí cuándo enviarlo."
    : s.block === "deadline" ? "El plazo de recogida ya ha pasado: no se envían más recordatorios."
    : s.block === "expired" ? "Han pasado más de tres semanas desde la fecha prevista: ya no se envía solo. Puedes enviarlo ahora con el botón."
    : !s.waiting ? (s.sent ? "Todas las personas con premios pendientes han recibido ya el recordatorio." : "Ahora mismo nadie tiene premios pendientes de recoger.")
    : s.nextAt && new Date(s.nextAt).getTime() > Date.now() ? `Saldrá el ${when(s.nextAt)} (hora de Madrid), en los primeros minutos de esa hora.`
    : "Sale en la próxima hora.";

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="space-y-3 rounded-lg border bg-card p-4">
        <div>
          <h3 className="flex items-center gap-2 font-medium"><Gift className="h-4 w-4" />Recordatorio de recogida de premios</h3>
          <p className="mt-1 text-sm text-muted-foreground">Un correo a quien todavía tiene premios sin marcar como entregados, con la lista de sus premios y el plazo. Una sola vez por persona y en su idioma. Quien lo recoja antes no lo recibe.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="pickup-deadline">Plazo de recogida</Label>
            <Input id="pickup-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            <p className="mt-1 text-xs text-muted-foreground">{deadline ? "Pasada esta fecha no se envían recordatorios." : "Sin fecha, el correo no menciona ningún plazo."}</p>
          </div>
          <div>
            <Label htmlFor="pickup-at">Enviar en otro momento</Label>
            <Input id="pickup-at" type="datetime-local" value={custom} onChange={(e) => setCustom(e.target.value)} />
            <p className="mt-1 text-xs text-muted-foreground">
              {custom ? <button type="button" className="underline" onClick={() => setCustom("")}>Volver al envío automático</button>
                : s.autoAt ? `Vacío = automático: ${when(s.autoAt)}, 3 días después del evento.` : "Vacío = automático: 3 días después del evento, a las 12:00."}
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" disabled={!dirty || busy === "save"} onClick={() => store(s.paused, "Guardado")}>{busy === "save" ? "Guardando…" : "Guardar"}</Button>

        <div className="inline-flex gap-1 rounded-lg border bg-muted p-1" role="tablist" aria-label="Idioma de la vista previa del recordatorio">
          {SOL_LANGS.map((l) => (
            <button key={l} type="button" role="tab" aria-selected={lang === l} onClick={() => setLang(l)} className={`rounded-md px-3 py-1.5 text-sm ${lang === l ? "bg-background font-medium shadow-sm" : "text-muted-foreground"}`}>{SOL_LANG_NAMES[l]}</button>
          ))}
        </div>
        <div className="rounded-lg border bg-background p-4 text-sm" aria-label="Vista previa del recordatorio">
          <div className="text-xs text-muted-foreground">Vista previa · {t.mailPickupSubject(SAMPLE.length, title)}</div>
          <div className="mt-2 font-display text-lg">{t.mailPickupTitle(SAMPLE.length)}</div>
          <p className="mt-2">{plain(t.mailHello("Pseudónimo"))}</p>
          <p className="mt-2">{plain(t.mailPickupText(title, SAMPLE.length))}</p>
          <ul className="mt-2 divide-y rounded-md border">
            {SAMPLE.map((w) => <li key={w.number} className="px-3 py-2"><strong>{ticketLabel(w.number)}</strong> · {w.prize}{w.box != null && <> · <strong>{t.boxLabel(w.box)}</strong></>}</li>)}
          </ul>
          {date && <p className="mt-2">{plain(t.mailPickupDeadline(date))}</p>}
          <p className="mt-2">{plain(t.mailPickupHow(SAMPLE.length))}</p>
          <p className="mt-2">{t.mailPickupOther}</p>
          <p className="mt-2 underline">{t.mailPickupCalendar}</p>
          <p className="mt-2">{t.mailPickupThanks}</p>
          <div className="mt-3 inline-block rounded-full border bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">{t.mailPickupCta(SAMPLE.length)}</div>
        </div>
      </section>

      <section className="h-fit space-y-3 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-medium">Envío del recordatorio</h3>
          <Badge variant={s.block && s.block !== "early" ? "secondary" : "default"}>{s.paused ? "En pausa" : s.block === "early" ? "Programado" : s.block ? "Sin envío" : s.waiting ? "Enviando" : "Al día"}</Badge>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4" aria-live="polite">
          {([["Personas", s.people.length], ["Premios", s.prizes], ["Enviados", s.sent], ["Con fallo", troubled]] as const).map(([k, v]) => (
            <div key={k} className="rounded-md border bg-background p-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-xl font-semibold tabular-nums">{v}</dd></div>
          ))}
        </dl>
        <p className="text-sm text-muted-foreground" aria-live="polite">{status}{s.waiting > s.batch ? ` Como hay más de ${s.batch} personas, sale en paquetes de ${s.batch} en días consecutivos.` : ""}</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" disabled={!s.waiting || busy === "now"} onClick={now}><Send className="mr-1 h-4 w-4" />{busy === "now" ? "Enviando…" : "Enviar ahora"}</Button>
          {s.paused
            ? <Button size="sm" variant="outline" disabled={busy === "save"} onClick={() => store(false, "Recordatorio reanudado")}><Play className="mr-1 h-4 w-4" />Reanudar</Button>
            : <Button size="sm" variant="outline" disabled={busy === "save"} onClick={() => { if (confirm("¿Pausar el recordatorio? No saldrá ningún correo hasta que lo reanudes.")) void store(true, "Recordatorio en pausa"); }}><Pause className="mr-1 h-4 w-4" />Pausar</Button>}
          {troubled > 0 && <Button size="sm" variant="outline" disabled={busy === "retry"} onClick={() => run("retry", async () => { const r = await retry({ data: { eventId } }); await load(false); toast.success(`${r.requeued} ${r.requeued === 1 ? "correo vuelve" : "correos vuelven"} a la cola`); })}><RotateCcw className="mr-1 h-4 w-4" />Reintentar fallidos ({troubled})</Button>}
          <Button size="sm" variant="ghost" onClick={() => load(false).catch(err)}>Actualizar</Button>
        </div>
        <details className="rounded-md border bg-background">
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium">Personas con premios pendientes ({s.people.length})</summary>
          {s.people.length
            ? <ul className="max-h-96 divide-y overflow-y-auto border-t text-sm">
                {s.people.map((p) => (
                  <li key={p.email} className="px-3 py-2">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                      <div className="min-w-0"><div className="truncate font-medium">{p.nickname}</div><div className="truncate text-xs text-muted-foreground">{p.email} · {SOL_LANG_NAMES[p.lang]}</div></div>
                      <Badge variant={p.status === "sent" ? "default" : "secondary"} className="shrink-0">{STATUS[p.status] ?? p.status}</Badge>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">{p.wins.map((w) => `${ticketLabel(w.number)} ${w.prize}${w.box != null ? ` (${solCopy.es.boxLabel(w.box)})` : ""}`).join(" · ")}</div>
                  </li>
                ))}
              </ul>
            : <p className="border-t px-3 py-2 text-sm text-muted-foreground">Nadie tiene premios pendientes.</p>}
        </details>
        <p className="text-xs text-muted-foreground">La lista se calcula en el momento del envío con lo marcado en «Entrega»: marca allí lo que se vaya recogiendo. La hora del envío se introduce en la hora de este dispositivo.</p>
      </section>
    </div>
  );
}
