import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AuthCard } from "@/components/app/AuthCard";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/restablecer")({
  head: () => ({
    meta: [{ title: "Nueva contraseña — KLEFF" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [saving, setSaving] = useState(false);
  const [expired, setExpired] = useState(false);
  // El enlace solo sirve una vez: si falla el guardado, no se vuelve a canjear.
  const verified = useRef(false);

  useEffect(() => {
    setToken(new URLSearchParams(window.location.hash.slice(1)).get("token"));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return void toast.error("La contraseña necesita al menos 8 caracteres.");
    if (password !== repeat) return void toast.error("Las dos contraseñas no coinciden.");
    setSaving(true);
    // Se canjea al enviar, no al abrir: así los filtros de correo no lo gastan.
    if (!verified.current) {
      const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: token! });
      if (error) {
        setSaving(false);
        setExpired(true);
        return;
      }
      verified.current = true;
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setSaving(false);
      toast.error("No se ha podido guardar. Prueba con una contraseña distinta a la anterior.");
      return;
    }
    toast.success("Contraseña actualizada");
    void navigate({ to: "/app" });
  };

  if (token === null || expired) {
    return (
      <AuthCard title="El enlace ya no sirve" intro="Ha caducado o ya se ha usado.">
        <Button asChild className="w-full">
          <Link to="/recuperar">Pedir un enlace nuevo</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Nueva contraseña" intro="Escríbela dos veces. Mínimo 8 caracteres.">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="password">Contraseña nueva</Label>
          <PasswordInput id="password" autoComplete="new-password" required maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="repeat">Repite la contraseña</Label>
          <PasswordInput id="repeat" autoComplete="new-password" required maxLength={72} value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        </div>
        <Button type="submit" disabled={saving || !token} className="w-full">
          {saving ? "Guardando…" : "Guardar contraseña"}
        </Button>
      </form>
    </AuthCard>
  );
}
