import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useAppLocale } from "@/i18n/app-i18n";
import { authDict } from "@/i18n/app/auth";
import { AuthCard } from "@/components/app/AuthCard";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { supabase } from "@/integrations/supabase/client";
import { LOCALES, type Locale } from "@/i18n/config";

export const Route = createFileRoute("/restablecer")({
  head: () => ({
    meta: [{ title: "Nueva contraseña — KLEFF" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: ResetPage,
});

function ResetPage() {
  const navigate = useNavigate();
  const { locale, setLocale } = useAppLocale();
  const t = authDict[locale];
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [saving, setSaving] = useState(false);
  const [expired, setExpired] = useState(false);
  // El enlace solo sirve una vez: si falla el guardado, no se vuelve a canjear.
  const verified = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    setToken(params.get("token"));
    // El enlace del correo abre la página en el mismo idioma.
    const lang = params.get("lang") as Locale | null;
    if (lang && LOCALES.includes(lang)) setLocale(lang);
  }, [setLocale]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return void toast.error(t.tooShort);
    if (password !== repeat) return void toast.error(t.mismatch);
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
      toast.error(t.saveError);
      return;
    }
    toast.success(t.saved);
    void navigate({ to: "/app" });
  };

  if (token === null || expired) {
    return (
      <AuthCard title={t.expiredTitle} intro={t.expiredIntro}>
        <Button asChild className="w-full">
          <Link to="/recuperar">{t.askAgain}</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t.resetTitle} intro={t.resetIntro}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="password">{t.newPassword}</Label>
          <PasswordInput id="password" autoComplete="new-password" required maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="repeat">{t.repeat}</Label>
          <PasswordInput id="repeat" autoComplete="new-password" required maxLength={72} value={repeat} onChange={(e) => setRepeat(e.target.value)} />
        </div>
        <Button type="submit" disabled={saving || !token} className="w-full">
          {saving ? t.saving : t.save}
        </Button>
      </form>
    </AuthCard>
  );
}
