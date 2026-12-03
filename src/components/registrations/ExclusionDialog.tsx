import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus, Search, Trash2, UserRoundX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { adminListExcludedEmails, adminAddExcludedEmails, adminRemoveExcludedEmail } from "@/lib/registration-exclusions.functions";

type ExcludedEmail = { id: string; email: string; reason: string; created_at: string };

export function ExclusionDialog({ open, onOpenChange, initialEmail = "" }: { open: boolean; onOpenChange: (open: boolean) => void; initialEmail?: string }) {
  const list = useServerFn(adminListExcludedEmails);
  const add = useServerFn(adminAddExcludedEmails);
  const remove = useServerFn(adminRemoveExcludedEmail);
  const [rows, setRows] = useState<ExcludedEmail[]>([]);
  const [emails, setEmails] = useState("");
  const [reason, setReason] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setEmails(initialEmail); setReason(""); setSearch(""); setLoading(true); setError(null);
    let active = true;
    list().then((data) => { if (active) setRows(data); })
      .catch((e: Error) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open, initialEmail, list]);

  const save = async () => {
    setSaving(true);
    try {
      const result = await add({ data: { emails, reason } });
      setEmails(""); setReason("");
      toast.success(`${result.added} exclusiones añadidas${result.alreadyExcluded ? ` · ${result.alreadyExcluded} ya estaban excluidas` : ""}`);
      setRows(await list());
    } catch (e) { toast.error((e as Error).message); }
    finally { setSaving(false); }
  };

  const unexclude = async (row: ExcludedEmail) => {
    if (!confirm(`¿Quitar la exclusión de ${row.email}? Podrá volver a recibir invitaciones a eventos.`)) return;
    setRemoving(row.id);
    try {
      await remove({ data: { id: row.id } });
      setRows((previous) => previous.filter((item) => item.id !== row.id));
      toast.success("Exclusión eliminada");
    } catch (e) { toast.error((e as Error).message); }
    finally { setRemoving(null); }
  };

  const filtered = rows.filter((row) => `${row.email} ${row.reason}`.toLowerCase().includes(search.toLowerCase().trim()));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto bg-background text-foreground">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><UserRoundX className="h-5 w-5" />Lista de exclusión de invitaciones</DialogTitle></DialogHeader>
        <form className="space-y-3 border-b border-border pb-5" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <div className="space-y-2">
            <Label htmlFor="exclusion-emails">Correos electrónicos</Label>
            <Textarea id="exclusion-emails" value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="persona@ejemplo.com, otra@ejemplo.com" required disabled={saving} />
            <p className="text-xs text-muted-foreground">Separados por comas, espacios o saltos de línea.</p>
          </div>
          <div className="space-y-2"><Label htmlFor="exclusion-reason">Motivo (opcional)</Label><Input id="exclusion-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} disabled={saving} /></div>
          <Button type="submit" disabled={saving || !emails.trim()}>{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}Añadir a la lista</Button>
        </form>
        <div className="flex items-center gap-2"><Search className="h-4 w-4 shrink-0 text-muted-foreground" /><Input aria-label="Buscar exclusiones" placeholder="Buscar correo o motivo…" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
        {loading ? <p role="status" className="text-sm text-muted-foreground">Cargando exclusiones…</p> : error ? <p role="alert" className="text-sm text-destructive">{error}</p> : (
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{filtered.length} de {rows.length} correos excluidos</p>
            {!filtered.length ? <p className="py-4 text-sm text-muted-foreground">{search ? "Sin coincidencias." : "No hay correos excluidos."}</p> : <ul className="divide-y divide-border">
              {filtered.map((row) => <li key={row.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1"><p className="break-all text-sm font-medium">{row.email}</p><p className="break-words text-xs text-muted-foreground">{row.reason}</p><time className="text-xs text-muted-foreground" dateTime={row.created_at}>{new Date(row.created_at).toLocaleString("es-ES")}</time></div>
                <Button type="button" variant="ghost" size="icon" title={`Quitar exclusión de ${row.email}`} aria-label={`Quitar exclusión de ${row.email}`} disabled={removing !== null || saving} onClick={() => void unexclude(row)}>{removing === row.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}</Button>
              </li>)}
            </ul>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}