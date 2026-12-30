import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createInvitation, listInvitations, revokeInvitation } from "@/lib/admin.functions";
import {
  approveMembershipApplication,
  listMembershipApplications,
  rejectMembershipApplication,
} from "@/lib/membership.functions";
import type { MembershipApplication } from "@/lib/membership";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/invitations")({
  component: InvitationsPage,
});

interface Invitation {
  id: string;
  email: string;
  expires_at: string;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

function InvitationsPage() {
  const createFn = useServerFn(createInvitation);
  const listFn = useServerFn(listInvitations);
  const revokeFn = useServerFn(revokeInvitation);
  const listAppsFn = useServerFn(listMembershipApplications);
  const approveAppFn = useServerFn(approveMembershipApplication);
  const rejectAppFn = useServerFn(rejectMembershipApplication);

  const [email, setEmail] = useState("");
  const [inviteLocale, setInviteLocale] = useState<"es" | "ca" | "en">("es");
  const [items, setItems] = useState<Invitation[]>([]);
  const [applications, setApplications] = useState<MembershipApplication[]>([]);
  const [busyAppId, setBusyAppId] = useState<string | null>(null);
  const [showReviewedApps, setShowReviewedApps] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastUrl, setLastUrl] = useState<string | null>(null);

  const refresh = async () => {
    const [r, a] = await Promise.all([
      listFn({ data: undefined as never }),
      listAppsFn({ data: undefined as never }),
    ]);
    setItems(r.invitations as Invitation[]);
    setApplications(a.applications);
  };

  useEffect(() => {
    void refresh();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const r = await createFn({ data: { email, locale: inviteLocale } });
      setLastUrl(r.inviteUrl);
      setEmail("");
      await refresh();
      if (r.emailSent) {
        toast.success("Invitación enviada por email");
      } else {
        toast.warning("Invitación creada, pero el email no se pudo enviar. Copia el enlace manualmente.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await revokeFn({ data: { id } });
      await refresh();
      toast.success("Invitación revocada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error");
    }
  };

  const handleApproveApp = async (app: MembershipApplication) => {
    setBusyAppId(app.id);
    try {
      const r = await approveAppFn({ data: { id: app.id } });
      setLastUrl(r.inviteUrl);
      await refresh();
      if (r.emailSent) {
        toast.success(`Solicitud aprobada e invitación enviada a ${app.email}`);
      } else {
        toast.warning("Solicitud aprobada, pero el email no se pudo enviar. Copia el enlace manualmente.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo aprobar la solicitud");
    } finally {
      setBusyAppId(null);
    }
  };

  const handleRejectApp = async (app: MembershipApplication) => {
    if (!confirm(`¿Descartar la solicitud de ${app.full_name ? `${app.full_name} (${app.email})` : app.email}?`)) return;
    setBusyAppId(app.id);
    try {
      await rejectAppFn({ data: { id: app.id } });
      await refresh();
      toast.success("Solicitud descartada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo descartar");
    } finally {
      setBusyAppId(null);
    }
  };

  const pendingApps = applications.filter((a) => a.status === "pending");
  const reviewedApps = applications.filter((a) => a.status !== "pending");

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-4xl font-bold">Invitaciones</h1>
        <p className="text-ink/60 mt-1">Gestiona solicitudes de alta e invita a nuevos socios al club.</p>
      </header>

      <section className="bg-ink/5 border border-ink/15 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-display font-bold text-xl">Solicitudes desde «Hazte socio»</h2>
            {pendingApps.length > 0 && (
              <Badge className="bg-coral text-cream hover:bg-coral">{pendingApps.length} pendientes</Badge>
            )}
          </div>
          {reviewedApps.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setShowReviewedApps((v) => !v)}>
              {showReviewedApps
                ? "Ocultar revisadas"
                : `Ver revisadas (${reviewedApps.length})`}
            </Button>
          )}
        </div>

        {pendingApps.length === 0 ? (
          <p className="text-sm text-ink/50">No hay solicitudes pendientes de aprobar.</p>
        ) : (
          <div className="space-y-3">
            {pendingApps.map((app) => (
              <div
                key={app.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-ink/15 bg-white/70 p-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-sm">{app.full_name || app.email}</p>
                    <Badge variant="outline" className="text-[11px] uppercase">
                      {app.locale}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink/70 break-all">
                    {app.email}
                    {app.phone ? ` · ${app.phone}` : ""}
                    {" · "}
                    {new Date(app.created_at).toLocaleDateString()}
                  </p>
                  {app.notes && <p className="text-xs text-ink/80 italic">«{app.notes}»</p>}
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <Button
                    size="sm"
                    disabled={busyAppId === app.id}
                    className="bg-coral hover:bg-coral-deep text-cream"
                    onClick={() => handleApproveApp(app)}
                  >
                    {busyAppId === app.id ? "Enviando…" : "Aprobar y enviar invitación"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyAppId === app.id}
                    onClick={() => handleRejectApp(app)}
                  >
                    Descartar
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {showReviewedApps && reviewedApps.length > 0 && (
          <div className="pt-3 border-t border-ink/10 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink/50">Revisadas</p>
            {reviewedApps.map((app) => (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink/70 py-1.5 border-b border-ink/5 last:border-0"
              >
                <span>
                  <strong className="text-ink">{app.full_name || app.email}</strong>{app.full_name ? ` (${app.email})` : ""}
                </span>
                <span>
                  {app.status === "approved" ? "Aprobada" : "Descartada"} ·{" "}
                  {new Date(app.reviewed_at ?? app.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <form onSubmit={handleCreate} className="bg-ink/5 border border-ink/15 rounded-2xl p-6 space-y-3">
        <h2 className="font-display font-bold text-xl">Invitar a alguien</h2>
        <div className="flex flex-wrap gap-2 items-end">
          <div className="flex-1 min-w-[240px] space-y-1">
            <Label htmlFor="email" className="text-ink/80">Correo electrónico</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bg-ink/10 border-ink/20 text-ink placeholder:text-ink/40"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="invite-locale" className="text-ink/80">Idioma del correo</Label>
            <select
              id="invite-locale"
              value={inviteLocale}
              onChange={(e) => setInviteLocale(e.target.value as "es" | "ca" | "en")}
              className="h-9 rounded-md border border-ink/20 bg-ink/10 px-3 text-sm text-ink"
            >
              <option value="es">Castellano</option>
              <option value="ca">Catalán</option>
              <option value="en">Inglés</option>
            </select>
          </div>
          <Button type="submit" disabled={submitting} className="bg-coral hover:bg-coral-deep text-ink">
            {submitting ? "Enviando…" : "Crear invitación"}
          </Button>
        </div>
        {lastUrl && (
          <div className="bg-coral/15 border border-coral/40 rounded-lg p-3 text-sm">
            <p className="font-semibold mb-1">Enlace de invitación (por si necesitas reenviarlo):</p>
            <code className="block break-all text-xs bg-ink/50 rounded px-2 py-1 text-ink">{lastUrl}</code>
            <p className="text-xs text-ink/60 mt-1">Ya se ha enviado automáticamente al correo indicado.</p>
          </div>
        )}
      </form>

      <div className="bg-ink/5 border border-ink/15 rounded-2xl p-6">
        <h2 className="font-display font-bold text-xl mb-4">Historial</h2>
        <div className="space-y-2">
          {items.length === 0 && <p className="text-sm text-ink/50">Sin invitaciones todavía.</p>}
          {items.map((inv) => {
            const status = inv.revoked_at
              ? "Revocada"
              : inv.accepted_at
                ? "Aceptada"
                : new Date(inv.expires_at) < new Date()
                  ? "Caducada"
                  : "Pendiente";
            return (
              <div key={inv.id} className="flex items-center justify-between border-b border-ink/10 py-2 last:border-0">
                <div>
                  <p className="font-medium text-sm">{inv.email}</p>
                  <p className="text-xs text-ink/50">
                    {status} · creada {new Date(inv.created_at).toLocaleDateString()}
                  </p>
                </div>
                {status === "Pendiente" && (
                  <Button variant="ghost" size="sm" className="text-ink/70 hover:text-ink hover:bg-ink/10" onClick={() => handleRevoke(inv.id)}>
                    Revocar
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
