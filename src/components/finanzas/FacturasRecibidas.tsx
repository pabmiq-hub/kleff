import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  finListFacturasRecibidas,
  finUpsertFacturaRecibida,
  finSetFacturaRecibidaPagada,
  finDeleteFacturaRecibida,
  type FacturaRecibida,
} from "@/lib/finanzas.functions";
import { useAdminAccess } from "@/hooks/useAdminAccess";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ImagePicker } from "@/components/cms/ImagePicker";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { eur, fechaCorta, todayISO } from "@/lib/finanzas-ui";

const empty = () => ({
  numero_factura: "",
  fecha_emision: todayISO(),
  proveedor_nombre: "",
  proveedor_nif: "",
  base_imponible: "",
  porcentaje_iva: "21",
  concepto: "",
  adjunto_url: "",
});

export function FacturasRecibidas() {
  const list = useServerFn(finListFacturasRecibidas);
  const upsert = useServerFn(finUpsertFacturaRecibida);
  const setPagada = useServerFn(finSetFacturaRecibidaPagada);
  const remove = useServerFn(finDeleteFacturaRecibida);
  const { canFinanzasWrite } = useAdminAccess();

  const [rows, setRows] = useState<FacturaRecibida[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FacturaRecibida | null>(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    try {
      setRows((await list()) as FacturaRecibida[]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudieron cargar las facturas recibidas");
    }
  }, [list]);
  useEffect(() => {
    void reload();
  }, [reload]);

  const openCreate = () => {
    setEditing(null);
    setForm(empty());
    setOpen(true);
  };

  const openEdit = (f: FacturaRecibida) => {
    setEditing(f);
    setForm({
      numero_factura: f.numero_factura ?? "",
      fecha_emision: f.fecha_emision,
      proveedor_nombre: f.proveedor_nombre,
      proveedor_nif: f.proveedor_nif ?? "",
      base_imponible: String(f.base_imponible),
      porcentaje_iva: String(f.porcentaje_iva),
      concepto: f.concepto ?? "",
      adjunto_url: f.adjunto_url ?? "",
    });
    setOpen(true);
  };

  const base = Number(form.base_imponible) || 0;
  const iva = Math.round(((base * (Number(form.porcentaje_iva) || 0)) / 100) * 100) / 100;

  const submit = async () => {
    setSaving(true);
    try {
      await upsert({
        data: {
          ...(editing ? { id: editing.id } : {}),
          numero_factura: form.numero_factura || null,
          fecha_emision: form.fecha_emision,
          proveedor_nombre: form.proveedor_nombre,
          proveedor_nif: form.proveedor_nif || null,
          base_imponible: base,
          porcentaje_iva: Number(form.porcentaje_iva) || 0,
          concepto: form.concepto || null,
          adjunto_url: form.adjunto_url || null,
        },
      });
      toast.success(editing ? "Factura actualizada" : "Factura recibida registrada");
      setOpen(false);
      setEditing(null);
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar");
    } finally {
      setSaving(false);
    }
  };

  const pendiente = rows.filter((f) => f.estado === "pendiente").reduce((s, f) => s + f.total, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink/60">
          {rows.length} facturas recibidas
          {pendiente > 0 ? ` · ${eur(pendiente)} pendientes de pago` : ""}
        </p>
        {canFinanzasWrite && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4 mr-1" /> Nueva factura recibida
          </Button>
        )}
      </div>

      <div className="rounded-xl border border-ink/10 bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>N.º factura</TableHead>
              <TableHead className="text-right">Base</TableHead>
              <TableHead className="text-right">IVA</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Estado</TableHead>
              {canFinanzasWrite && <TableHead />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-ink/60">
                  Aún no hay facturas recibidas. Registra aquí las facturas de proveedores; los gastos sin
                  factura van en «Gastos».
                </TableCell>
              </TableRow>
            )}
            {rows.map((f) => (
              <TableRow key={f.id}>
                <TableCell>{fechaCorta(f.fecha_emision)}</TableCell>
                <TableCell>
                  <div className="font-medium">{f.proveedor_nombre}</div>
                  <div className="text-xs text-ink/50">{f.proveedor_nif ?? ""}</div>
                  {f.concepto && <div className="text-xs text-ink/60 max-w-xs">{f.concepto}</div>}
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {f.numero_factura ?? "—"}
                  {f.adjunto_url && (
                    <a
                      href={f.adjunto_url}
                      target="_blank"
                      rel="noreferrer"
                      className="block font-sans text-coral underline"
                    >
                      Ver justificante
                    </a>
                  )}
                </TableCell>
                <TableCell className="text-right">{eur(f.base_imponible)}</TableCell>
                <TableCell className="text-right">
                  {eur(f.importe_iva)} <span className="text-ink/40 text-xs">({f.porcentaje_iva}%)</span>
                </TableCell>
                <TableCell className="text-right font-semibold">{eur(f.total)}</TableCell>
                <TableCell>
                  {f.estado === "pagada" ? (
                    <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-xs font-semibold whitespace-nowrap">
                      Pagada {fechaCorta(f.fecha_pago)}
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-xs font-semibold">
                      Pendiente
                    </span>
                  )}
                </TableCell>
                {canFinanzasWrite && (
                  <TableCell className="text-right whitespace-nowrap">
                    <Button size="icon" variant="ghost" title="Editar factura" onClick={() => openEdit(f)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        try {
                          await setPagada({ data: { id: f.id, pagada: f.estado !== "pagada" } });
                          await reload();
                        } catch (e) {
                          toast.error(e instanceof Error ? e.message : "No se pudo cambiar el estado");
                        }
                      }}
                    >
                      {f.estado === "pagada" ? "Marcar pendiente" : "Marcar pagada"}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Eliminar factura"
                      onClick={async () => {
                        if (!window.confirm(`¿Eliminar la factura de ${f.proveedor_nombre}?`)) return;
                        try {
                          await remove({ data: { id: f.id } });
                          await reload();
                        } catch (e) {
                          toast.error(e instanceof Error ? e.message : "No se pudo eliminar");
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar factura recibida" : "Nueva factura recibida"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="fr-proveedor">Proveedor</Label>
              <Input
                id="fr-proveedor"
                value={form.proveedor_nombre}
                onChange={(e) => setForm({ ...form, proveedor_nombre: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="fr-nif">NIF/CIF del proveedor</Label>
                <Input
                  id="fr-nif"
                  value={form.proveedor_nif}
                  onChange={(e) => setForm({ ...form, proveedor_nif: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="fr-numero">N.º de factura</Label>
                <Input
                  id="fr-numero"
                  value={form.numero_factura}
                  onChange={(e) => setForm({ ...form, numero_factura: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label htmlFor="fr-fecha">Fecha</Label>
                <Input
                  id="fr-fecha"
                  type="date"
                  value={form.fecha_emision}
                  onChange={(e) => setForm({ ...form, fecha_emision: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="fr-base">Base imponible (€)</Label>
                <Input
                  id="fr-base"
                  type="number"
                  step="0.01"
                  value={form.base_imponible}
                  onChange={(e) => setForm({ ...form, base_imponible: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="fr-iva">IVA (%)</Label>
                <Input
                  id="fr-iva"
                  type="number"
                  step="0.01"
                  value={form.porcentaje_iva}
                  onChange={(e) => setForm({ ...form, porcentaje_iva: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="fr-concepto">Concepto</Label>
              <Textarea
                id="fr-concepto"
                value={form.concepto}
                onChange={(e) => setForm({ ...form, concepto: e.target.value })}
              />
            </div>
            <div>
              <Label>Justificante (opcional)</Label>
              <ImagePicker
                url={form.adjunto_url}
                label="Subir justificante"
                onChange={(url) => setForm({ ...form, adjunto_url: url })}
              />
            </div>
            <p className="text-sm text-ink/70">
              IVA: <strong>{eur(iva)}</strong> · Total: <strong>{eur(base + iva)}</strong>
            </p>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={submit} disabled={!form.proveedor_nombre.trim() || !form.fecha_emision || saving}>
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
