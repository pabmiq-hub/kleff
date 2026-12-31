import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { listDuesReminderRecipients, sendDuesReminders } from "@/lib/dues-reminder.functions";

type Recipient = Awaited<ReturnType<typeof listDuesReminderRecipients>>["recipients"][number];

/** Envío del recordatorio de cuota: se revisa la lista antes de enviar. */
export function DuesReminderDialog() {
  const listFn = useServerFn(listDuesReminderRecipients);
  const sendFn = useServerFn(sendDuesReminders);
  const [open, setOpen] = useState(false);
  const [recipients, setRecipients] = useState<Recipient[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const fail = (err: unknown) => toast.error(err instanceof Error ? err.message : "Error");

  const onOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) return;
    setRecipients(null);
    void listFn({ data: undefined as never })
      .then((r) => {
        setRecipients(r.recipients);
        // Por defecto, solo a quien todavía no lo ha recibido.
        setSelected(new Set(r.recipients.filter((x) => !x.lastSentAt).map((x) => x.id)));
      })
      .catch((err) => {
        fail(err);
        setOpen(false);
      });
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const send = async () => {
    setBusy(true);
    try {
      const r = await sendFn({ data: { ids: [...selected] } });
      if (r.failed.length) toast.error(`Enviados ${r.sent}. No se pudo enviar a: ${r.failed.join(", ")}`);
      else toast.success(`Recordatorio enviado a ${r.sent} socios`);
      setOpen(false);
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="bg-coral text-ink hover:bg-coral/90">
          <Mail className="h-4 w-4 mr-2" /> Recordar cuota
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogTitle>Recordatorio de cuota pendiente</DialogTitle>
        <DialogDescription>
          Cada persona recibe los datos para pagar en su idioma. Desmarca a quien no quieras escribir.
        </DialogDescription>
        {!recipients ? (
          <p className="text-sm">Cargando…</p>
        ) : recipients.length === 0 ? (
          <p className="text-sm">No hay socios con la cuota pendiente.</p>
        ) : (
          <>
            <ul className="divide-y">
              {recipients.map((r) => (
                <li key={r.id}>
                  <label className="flex cursor-pointer items-start gap-3 py-2 text-sm">
                    <input type="checkbox" className="mt-1" checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
                    <span className="min-w-0 break-words">
                      <strong>{r.fullName}</strong>
                      <br />
                      {r.email} ({r.locale.toUpperCase()})
                      {r.lastSentAt && (
                        <>
                          <br />
                          Ya enviado el {new Date(r.lastSentAt).toLocaleDateString("es-ES")}
                        </>
                      )}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <Button onClick={send} disabled={busy || selected.size === 0}>
              {busy ? "Enviando…" : `Enviar a ${selected.size}`}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
