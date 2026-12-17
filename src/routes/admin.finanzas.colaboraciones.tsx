import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  finListColaboraciones,
  finCreateCuentaColaboracion,
  finUploadPartnerLogo,
  finListAcciones,
  finCreateAccion,
  finDeleteAccion,
  type CuentaColaboracion,
  type AccionColaboracion,
} from "@/lib/finanzas.functions";
import { useAdminAccess } from "@/hooks/useAdminAccess";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ArrowLeft, Pencil, Store, Upload, X } from "lucide-react";
import { eur, fechaCorta, todayISO } from "@/lib/finanzas-ui";
import { formatDiscountPercent } from "@/lib/membership";

export const Route = createFileRoute("/admin/finanzas/colaboraciones")({ component: ColaboracionesPage });

type CuentaForm = {
  id?: string;
  nombre: string;
  descripcion: string;
  logo_url: string;
  descuento_porcentaje: string;
  activa: boolean;
  web_url: string;
};

const EMPTY_FORM: CuentaForm = {
  nombre: "",
  descripcion: "",
  logo_url: "",
  descuento_porcentaje: "",
  activa: false,
  web_url: "",
};

function ColaboracionesPage() {
  const list = useServerFn(finListColaboraciones);
  const createCuenta = useServerFn(finCreateCuentaColaboracion);
  const uploadLogo = useServerFn(finUploadPartnerLogo);
  const { canFinanzasWrite } = useAdminAccess();

  const [cuentas, setCuentas] = useState<CuentaColaboracion[]>([]);
  const [activa, setActiva] = useState<CuentaColaboracion | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<CuentaForm>(EMPTY_FORM);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    const data = (await list()) as CuentaColaboracion[];
    setCuentas(data);
    setActiva((prev) => (prev ? (data.find((c) => c.id === prev.id) ?? null) : null));
  }, [list]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setOpen(true);
  };

  const openEdit = (c: CuentaColaboracion) => {
    setForm({
      id: c.id,
      nombre: c.nombre,
      descripcion: c.descripcion ?? "",
      logo_url: c.logo_url ?? "",
      descuento_porcentaje: c.descuento_porcentaje !== null ? String(c.descuento_porcentaje) : "",
      activa: c.activa,
      web_url: c.web_url ?? "",
    });
    setOpen(true);
  };

  const saldoTotal = cuentas.reduce((s, c) => s + c.saldo, 0);
  const gastadoTotal = cuentas.reduce((s, c) => s + c.gastado, 0);

  const handleLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadingLogo(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const raw = typeof reader.result === "string" ? reader.result : "";
          resolve(raw.includes(",") ? raw.split(",")[1] ?? "" : raw);
        };
        reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
        reader.readAsDataURL(file);
      });
      const res = await uploadLogo({
        data: { fileName: file.name, contentType: file.type || "image/png", base64 },
      });
      setForm((prev) => ({ ...prev, logo_url: res.url }));
      toast.success("Logo subido");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo subir el logo");
    } finally {
      setUploadingLogo(false);
    }
  };

  return (
    <div className="space-y-4">
      {activa ? (
        <CuentaDetalle
          cuenta={activa}
          canWrite={canFinanzasWrite}
          onBack={() => setActiva(null)}
          onEdit={() => openEdit(activa)}
          onChanged={reload}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p>
                Saldo total disponible: <strong>{eur(saldoTotal)}</strong>
              </p>
              <p className="text-ink/60">Total gastado histórico: {eur(gastadoTotal)}</p>
            </div>
            {canFinanzasWrite && (
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4 mr-1" /> Añadir cuenta de colaboración
              </Button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {cuentas.map((c) => (
              <Card key={c.id} className="cursor-pointer hover:border-coral/50" onClick={() => setActiva(c)}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                  <div className="flex items-center gap-3 min-w-0">
                    {c.logo_url ? (
                      <img
                        src={c.logo_url}
                        alt={c.nombre}
                        loading="lazy"
                        className="h-10 w-14 shrink-0 rounded-lg border border-ink/10 bg-white object-contain p-1"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink/5 text-ink/50">
                        <Store className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <CardTitle className="text-base truncate">{c.nombre}</CardTitle>
                      {c.activa && c.descuento_porcentaje && c.descuento_porcentaje > 0 ? (
                        <Badge className="mt-1 bg-coral/15 text-coral-deep border border-coral/30 hover:bg-coral/15">
                          -{formatDiscountPercent(c.descuento_porcentaje)} socios
                        </Badge>
                      ) : (
                        <span className="text-xs text-ink/50">Solo contabilidad</span>
                      )}
                    </div>
                  </div>
                  {canFinanzasWrite && (
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Editar colaboración"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(c);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="text-sm space-y-1">
                  <p className="font-display text-2xl font-bold">{eur(c.saldo)}</p>
                  <p className="text-ink/60">
                    Aportado {eur(c.aportado)} · gastado {eur(c.gastado)}
                  </p>
                  {c.descripcion && <p className="text-ink/60">{c.descripcion}</p>}
                </CardContent>
              </Card>
            ))}
            {cuentas.length === 0 && <p className="text-ink/60">Todavía no hay cuentas de colaboración.</p>}
          </div>
        </>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{form.id ? "Editar colaboración" : "Nueva cuenta de colaboración"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Nombre</Label>
              <Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </div>
            <div>
              <Label>Descripción</Label>
              <Textarea
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              />
            </div>
            <div className="rounded-xl border border-ink/10 bg-cream/60 p-3 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <Label htmlFor="colab-activa" className="font-medium">
                    Mostrar descuento en «Hazte socio»
                  </Label>
                  <p className="text-xs text-ink/60">
                    Si está activa y tiene porcentaje, aparece con su logo en la página pública de socios.
                  </p>
                </div>
                <Switch
                  id="colab-activa"
                  checked={form.activa}
                  onCheckedChange={(checked) => setForm({ ...form, activa: checked })}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label htmlFor="colab-descuento">Descuento para socios (%)</Label>
                  <Input
                    id="colab-descuento"
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    placeholder="10"
                    value={form.descuento_porcentaje}
                    onChange={(e) => setForm({ ...form, descuento_porcentaje: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="colab-web">Web de la tienda (opcional)</Label>
                  <Input
                    id="colab-web"
                    inputMode="url"
                    placeholder="https://tienda.es"
                    value={form.web_url}
                    onChange={(e) => setForm({ ...form, web_url: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Logo de la tienda</Label>
                <div className="flex flex-wrap items-center gap-3">
                  {form.logo_url ? (
                    <div className="relative">
                      <img
                        src={form.logo_url}
                        alt="Logo"
                        className="h-14 w-20 rounded-lg border border-ink/15 bg-white object-contain p-1"
                      />
                      <button
                        type="button"
                        aria-label="Quitar logo"
                        onClick={() => setForm((prev) => ({ ...prev, logo_url: "" }))}
                        className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-cream"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : null}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-ink/20 bg-white px-3 py-2 text-xs font-medium hover:bg-ink/5">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingLogo ? "Subiendo…" : "Subir logo"}
                    <input
                      type="file"
                      accept="image/png,image/webp,image/jpeg,image/svg+xml"
                      className="sr-only"
                      disabled={uploadingLogo}
                      onChange={handleLogoFile}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              disabled={!form.nombre.trim() || uploadingLogo || saving}
              onClick={async () => {
                setSaving(true);
                try {
                  const pct =
                    form.descuento_porcentaje.trim() === ""
                      ? null
                      : Number(form.descuento_porcentaje.replace(",", "."));
                  if (pct !== null && (!Number.isFinite(pct) || pct < 0 || pct > 100)) {
                    toast.error("El descuento debe estar entre 0 y 100%");
                    return;
                  }
                  await createCuenta({
                    data: {
                      ...(form.id ? { id: form.id } : {}),
                      nombre: form.nombre,
                      descripcion: form.descripcion || null,
                      logo_url: form.logo_url || null,
                      descuento_porcentaje: pct,
                      activa: form.activa,
                      web_url: form.web_url || null,
                    },
                  });
                  toast.success(form.id ? "Colaboración actualizada" : "Cuenta creada");
                  setOpen(false);
                  setForm(EMPTY_FORM);
                  await reload();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "No se pudo guardar");
                } finally {
                  setSaving(false);
                }
              }}
            >
              {uploadingLogo ? "Subiendo logo…" : saving ? "Guardando…" : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CuentaDetalle({
  cuenta,
  canWrite,
  onBack,
  onEdit,
  onChanged,
}: {
  cuenta: CuentaColaboracion;
  canWrite: boolean;
  onBack: () => void;
  onEdit: () => void;
  onChanged: () => Promise<void>;
}) {
  const list = useServerFn(finListAcciones);
  const create = useServerFn(finCreateAccion);
  const remove = useServerFn(finDeleteAccion);

  const [acciones, setAcciones] = useState<AccionColaboracion[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ fecha: todayISO(), tipo: "aportacion", importe: "", descripcion: "" });

  const reload = useCallback(async () => {
    setAcciones((await list({ data: { cuenta_id: cuenta.id } })) as AccionColaboracion[]);
  }, [list, cuenta.id]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="h-4 w-4 mr-1" /> Volver a las cuentas
      </Button>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
          <div className="flex items-center gap-3">
            {cuenta.logo_url && (
              <img
                src={cuenta.logo_url}
                alt={cuenta.nombre}
                className="h-12 w-16 rounded-lg border border-ink/10 bg-white object-contain p-1"
              />
            )}
            <div>
              <CardTitle className="text-lg">{cuenta.nombre}</CardTitle>
              {cuenta.activa && cuenta.descuento_porcentaje && cuenta.descuento_porcentaje > 0 && (
                <Badge className="mt-1 bg-coral/15 text-coral-deep border border-coral/30 hover:bg-coral/15">
                  Visible en Hazte socio · -{formatDiscountPercent(cuenta.descuento_porcentaje)}
                </Badge>
              )}
            </div>
          </div>
          {canWrite && (
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Pencil className="h-4 w-4 mr-1" /> Editar datos y descuento
            </Button>
          )}
        </CardHeader>
        <CardContent className="text-sm">
          <p className="font-display text-3xl font-bold">{eur(cuenta.saldo)}</p>
          <p className="text-ink/60">
            Aportado {eur(cuenta.aportado)} · gastado {eur(cuenta.gastado)}
          </p>
        </CardContent>
      </Card>

      {canWrite && (
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> Añadir acción
        </Button>
      )}

      <div className="rounded-xl border border-ink/10 bg-white divide-y divide-ink/10">
        {acciones.map((a) => (
          <div key={a.id} className="flex items-center justify-between gap-3 p-3 text-sm">
            <div>
              <p className="font-medium">
                {a.tipo === "aportacion" ? "Aportación" : "Gasto"} · {fechaCorta(a.fecha)}
              </p>
              <p className="text-ink/60">{a.descripcion ?? "—"}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`font-semibold ${a.tipo === "aportacion" ? "text-emerald-700" : "text-ink"}`}>
                {a.tipo === "aportacion" ? "+" : "−"}
                {eur(a.importe)}
              </span>
              {canWrite && (
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={async () => {
                    await remove({ data: { id: a.id } });
                    await reload();
                    await onChanged();
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        ))}
        {acciones.length === 0 && <p className="p-3 text-sm text-ink/60">Sin movimientos todavía.</p>}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva acción</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Fecha</Label>
                <Input type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
              </div>
              <div>
                <Label>Tipo</Label>
                <select
                  className="w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm"
                  value={form.tipo}
                  onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                >
                  <option value="aportacion">Aportación</option>
                  <option value="gasto">Gasto</option>
                </select>
              </div>
            </div>
            <div>
              <Label>Importe (€)</Label>
              <Input
                type="number"
                step="0.01"
                value={form.importe}
                onChange={(e) => setForm({ ...form, importe: e.target.value })}
              />
            </div>
            <div>
              <Label>Descripción</Label>
              <Input value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={async () => {
                try {
                  await create({
                    data: {
                      cuenta_colaboracion_id: cuenta.id,
                      fecha: form.fecha,
                      tipo: form.tipo as "aportacion" | "gasto",
                      importe: Number(form.importe),
                      descripcion: form.descripcion || null,
                    },
                  });
                  toast.success("Acción registrada");
                  setOpen(false);
                  setForm({ fecha: todayISO(), tipo: "aportacion", importe: "", descripcion: "" });
                  await reload();
                  await onChanged();
                } catch (e) {
                  toast.error(e instanceof Error ? e.message : "No se pudo guardar");
                }
              }}
            >
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
