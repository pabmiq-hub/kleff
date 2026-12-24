import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Languages, Pause, RotateCcw, Send, Star } from "lucide-react";
import { solidarioAdminClosingGet, solidarioAdminClosingRetry, solidarioAdminClosingSave, solidarioAdminClosingSet, solidarioAdminTranslate } from "@/lib/solidario.functions";
import { closingBatchesLeft } from "@/lib/solidario-closing";
import { SOL_LANGS, SOL_LANG_NAMES, solCopy, type SolLang } from "@/lib/solidario-i18n";
import { RichText, RichTextarea } from "@/components/solidario/RichText";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";

type State = Awaited<ReturnType<typeof solidarioAdminClosingGet>>;
const err = (e: unknown) => toast.error((e as Error).message);
const plain = (s: string) => s.replace(/<[^>]+>/g, "");
const when = (iso: string) => new Date(iso).toLocaleString("es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" });

/** Correo de cierre de una edición: texto en tres idiomas, vista previa y envío en paquetes diarios. */
export function ClosingMail({ eventId, title }: { eventId: string; title: string }) {
  const get = useServerFn(solidarioAdminClosingGet);
  const save = useServerFn(solidarioAdminClosingSave);
  const setActive = useServerFn(solidarioAdminClosingSet);
  const retry = useServerFn(solidarioAdminClosingRetry);
  const translate = useServerFn(solidarioAdminTranslate);
  const [s, setS] = useState<State | null>(null);
  const [text, setText] = useState<Record<SolLang, string>>({ es: "", ca: "", en: "" });
  const [lang, setLang] = useState<SolLang>("es");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (resetText: boolean) => {
    const r = await get({ data: { eventId } });
    setS(r);
    if (resetText) setText({ es: r.message, ca: r.ca, en: r.en });
  }, [get, eventId]);
  useEffect(() => { load(true).catch(err); }, [load]);

  if (!s) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  const run = async (key: string, fn: () => Promise<void>) => { setBusy(key); try { await fn(); } catch (e) { err(e); } finally { setBusy(null); } };
  const dirty = text.es !== s.message || text.ca !== s.ca || text.en !== s.en;

  const saveText = () => run("save", async () => {
    const next = { ...text };
    let translated = false, failed = false;
    // Se traduce lo que falta, y también lo que quedó anticuado al cambiar el castellano sin retocar la traducción.
    const stale = (l: "ca" | "en") => !next[l].trim() || (next.es !== s.message && next[l] === s[l]);
    if (next.es.trim() && (stale("ca") || stale("en"))) {
      try {
        const r = await translate({ data: { texts: { closing_message: next.es } } });
        for (const l of ["ca", "en"] as const) { const v = r[l]["closing_message"]; if (v && stale(l)) next[l] = v; }
        translated = true;
      } catch { failed = true; }
    }
    await save({ data: { eventId, message: next.es, ca: next.ca, en: next.en } });
    await load(true);
    if (failed) toast.warning("Guardado, pero la traducción automática ha fallado. Vuelve a guardar para reintentarla.");
    else toast.success(translated ? "Guardado y traducido al catalán y al inglés" : "Guardado");
  });

  const start = () => {
    if (dirty) { toast.error("Guarda primero el texto del correo."); return; }
    const first = Math.min(s.pending, s.batch);
    if (!confirm(`Se enviará ahora el correo de cierre a ${first} ${first === 1 ? "persona" : "personas"}. El resto saldrá en paquetes de ${s.batch} en días consecutivos, a las 12:00. ¿Empezar?`)) return;
    void run("start", async () => {
      const r = await setActive({ data: { eventId, active: true } });
      await load(false);
      if (r.failed) toast.warning(`Enviados ${r.sent}; ${r.failed} no han salido y se reintentarán.`);
      else toast.success(`Primer paquete enviado: ${r.sent} ${r.sent === 1 ? "correo" : "correos"}`);
    });
  };

  const t = solCopy[lang];
  const shown = text[lang].trim() || (lang !== "es" ? text.es.trim() : "");
  const troubled = s.failed + s.stuck;
  const nextNow = s.nextAt && new Date(s.nextAt).getTime() <= Date.now() + 60_000;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="space-y-3 rounded-lg border bg-card p-4">
        <div>
          <h3 className="flex items-center gap-2 font-medium"><Star className="h-4 w-4" />Correo de cierre y reseña</h3>
          <p className="mt-1 text-sm text-muted-foreground">Un correo de agradecimiento con el botón para dejar una reseña en Google, una sola vez por persona con aportación validada y en el idioma en que rellenó el formulario.</p>
        </div>
        <div className="inline-flex gap-1 rounded-lg border bg-muted p-1" role="tablist" aria-label="Idioma del correo de cierre">
          {SOL_LANGS.map((l) => (
            <button key={l} type="button" role="tab" aria-selected={lang === l} onClick={() => setLang(l)} className={`rounded-md px-3 py-1.5 text-sm ${lang === l ? "bg-background font-medium shadow-sm" : "text-muted-foreground"}`}>{SOL_LANG_NAMES[l]}</button>
          ))}
        </div>
        <div>
          <Label>Mensaje de despedida · {SOL_LANG_NAMES[lang]}</Label>
          <RichTextarea key={lang} rows={3} value={text[lang]} onChange={(v) => setText((c) => ({ ...c, [lang]: v }))} placeholder={lang === "es" ? solCopy.es.mailClosingDefault : text.es || t.mailClosingDefault} />
          <p className="mt-1 text-xs text-muted-foreground">{lang === "es" ? "Va después del agradecimiento. Si lo dejas vacío se usa «Nos vemos muy pronto.». Al guardar se traduce solo al catalán y al inglés." : "Se traduce solo al guardar; puedes retocarlo aquí. Vacío, se muestra en castellano."}</p>
        </div>
        <Button size="sm" variant="outline" disabled={!dirty || busy === "save"} onClick={saveText}><Languages className="mr-1 h-4 w-4" />{busy === "save" ? "Guardando…" : "Guardar texto"}</Button>

        <div className="rounded-lg border bg-background p-4 text-sm" aria-label="Vista previa del correo">
          <div className="text-xs text-muted-foreground">Vista previa · {plain(t.mailClosingSubject(title))}</div>
          <div className="mt-2 font-display text-lg">{t.mailClosingTitle}</div>
          <p className="mt-2">{plain(t.mailHello("Pseudónimo"))}</p>
          <p className="mt-2">{plain(t.mailClosingThanks(title))}</p>
          {shown ? <RichText text={shown} className="mt-2" /> : <p className="mt-2">{t.mailClosingDefault}</p>}
          <p className="mt-2">{plain(t.mailClosingReview)}</p>
          <div className="mt-3 inline-block rounded-full border bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">{t.mailClosingCta}</div>
        </div>
      </section>

      <section className="h-fit space-y-3 rounded-lg border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-medium">Envío en paquetes de {s.batch}</h3>
          <Badge variant={s.startedAt ? "default" : "secondary"}>{s.startedAt ? (s.pending ? "Envío activo" : "Completado") : "Sin activar"}</Badge>
        </div>
        <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4" aria-live="polite">
          {([["Personas", s.people], ["Enviados", s.sent], ["Pendientes", s.pending], ["Con fallo", troubled]] as const).map(([k, v]) => (
            <div key={k} className="rounded-md border bg-background p-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-xl font-semibold tabular-nums">{v}</dd></div>
          ))}
        </dl>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {!s.startedAt
            ? s.pending ? `Al activarlo salen ahora ${Math.min(s.pending, s.batch)} correos y el resto en ${Math.max(0, closingBatchesLeft(s.pending) - 1)} ${closingBatchesLeft(s.pending) - 1 === 1 ? "día más" : "días más"}, a las 12:00 (hora de Madrid).` : "No hay aportaciones validadas a las que escribir."
            : !s.pending ? `Todas las personas han recibido el correo. Hoy han salido ${s.sentToday}.`
            : nextNow ? `Hoy han salido ${s.sentToday} de ${s.batch}. El resto del paquete de hoy sale en la próxima hora.`
            : `Hoy han salido ${s.sentToday}. Próximo paquete: ${s.nextAt ? when(s.nextAt) : "—"} · ${closingBatchesLeft(s.pending)} ${closingBatchesLeft(s.pending) === 1 ? "paquete pendiente" : "paquetes pendientes"}.`}
        </p>
        <div className="flex flex-wrap gap-2">
          {!s.startedAt
            ? <Button size="sm" disabled={!s.pending || busy === "start"} onClick={start}><Send className="mr-1 h-4 w-4" />{busy === "start" ? "Enviando el primer paquete…" : s.sent ? "Reanudar envío" : "Enviar primer paquete y programar el resto"}</Button>
            : <Button size="sm" variant="outline" disabled={busy === "pause"} onClick={() => { if (!confirm("¿Pausar el envío? No saldrá ningún correo más hasta que lo reanudes.")) return; void run("pause", async () => { await setActive({ data: { eventId, active: false } }); await load(false); toast.success("Envío pausado"); }); }}><Pause className="mr-1 h-4 w-4" />Pausar envío</Button>}
          {troubled > 0 && <Button size="sm" variant="outline" disabled={busy === "retry"} onClick={() => run("retry", async () => { const r = await retry({ data: { eventId } }); await load(false); toast.success(`${r.requeued} ${r.requeued === 1 ? "correo vuelve" : "correos vuelven"} a la cola`); })}><RotateCcw className="mr-1 h-4 w-4" />Reintentar fallidos ({troubled})</Button>}
          <Button size="sm" variant="ghost" onClick={() => load(false).catch(err)}>Actualizar</Button>
        </div>
        <p className="text-xs text-muted-foreground">Quien valide su aportación después de activarlo entra en el siguiente paquete. Nadie recibe el correo dos veces, aunque pauses y reanudes.</p>
      </section>
    </div>
  );
}
