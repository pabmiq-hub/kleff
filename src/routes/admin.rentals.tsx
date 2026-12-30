import { createFileRoute, Outlet, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { getRentalStatus, setRentalStatus } from "@/lib/rental.functions";

export const Route = createFileRoute("/admin/rentals")({
  component: RentalsLayout,
});

function RentalsLayout() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl font-bold">Alquiler de juegos</h1>
        <p className="text-ink/60 mt-1">Gestión completa del sistema de alquiler.</p>
      </header>
      <PublishSwitch />
      <nav className="flex flex-wrap gap-1 border-b border-ink/15">
        <TabLink to="/admin/rentals" exact label="Solicitudes" />
        <TabLink to="/admin/rentals/active" label="Activos" />
        <TabLink to="/admin/rentals/catalog" label="Catálogo" />
        <TabLink to="/admin/rentals/history" label="Histórico" />
        <TabLink to="/admin/rentals/settings" label="Ajustes" />
      </nav>
      <Outlet />
    </div>
  );
}

function PublishSwitch() {
  const getFn = useServerFn(getRentalStatus);
  const setFn = useServerFn(setRentalStatus);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void getFn({ data: undefined as never }).then((r) => setEnabled(r.enabled));
  }, [getFn]);

  const toggle = async (next: boolean) => {
    setSaving(true);
    try {
      await setFn({ data: { enabled: next } });
      setEnabled(next);
      toast.success(next ? "Alquiler publicado" : "Alquiler en standby");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex items-center gap-4 rounded-2xl border-2 border-ink p-4">
      <Switch id="rentals-enabled" checked={enabled === true} disabled={enabled === null || saving} onCheckedChange={toggle} />
      <label htmlFor="rentals-enabled" className="min-w-0">
        <span className="block font-semibold">
          {enabled === null ? "Cargando…" : enabled ? "Publicado: los socios pueden alquilar" : "En standby: los socios ven «Próximamente»"}
        </span>
        <span className="block text-sm text-ink/60">Actívalo cuando quieras abrir el alquiler. Los datos no se borran al desactivarlo.</span>
      </label>
    </div>
  );
}

function TabLink({ to, label, exact }: { to: string; label: string; exact?: boolean }) {
  return (
    <Link
      to={to}
      activeOptions={{ exact }}
      activeProps={{ className: "border-coral text-ink" }}
      className="px-4 py-2 text-sm font-semibold text-ink/60 border-b-2 border-transparent hover:text-ink hover:border-ink/30 -mb-px"
    >
      {label}
    </Link>
  );
}
