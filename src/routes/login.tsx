import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { AuthCard } from "@/components/app/AuthCard";
import { useAppLocale } from "@/i18n/app-i18n";
import { authDict } from "@/i18n/app/auth";

const searchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Acceso socios — KLEFF" },
      { name: "description", content: "Acceso a la zona privada de socios de KLEFF." },
      { property: "og:title", content: "Acceso socios — KLEFF" },
      { property: "og:description", content: "Acceso a la zona privada de socios de KLEFF." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  validateSearch: searchSchema,
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const t = authDict[useAppLocale().locale];
  const { redirect } = Route.useSearch();
  const { session, loading, isSuperAdmin } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Persisted session (cookie) — react once roles are resolved.
  if (!loading && session && !submitting) {
    const dest = redirect || (isSuperAdmin ? "/admin" : "/app");
    void navigate({ to: dest });
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.user) {
      setSubmitting(false);
      toast.error(t.badLogin);
      return;
    }
    // Resolve role synchronously so we don't depend on the context effect
    // (which runs after this navigate and would race to /app).
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id);
    const isAdmin = (roles ?? []).some((r) => r.role === "super_admin");
    toast.success(t.welcome);
    void navigate({ to: redirect || (isAdmin ? "/admin" : "/app") });
  };

  return (
    <AuthCard title={t.loginTitle} intro={t.loginIntro} back="web">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">{t.email}</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="password">{t.password}</Label>
                <Link to="/recuperar" className="text-xs font-semibold underline underline-offset-2 text-muted-foreground hover:text-foreground">
                  {t.forgot}
                </Link>
              </div>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? t.entering : t.enter}
            </Button>
          </form>

          <p className="text-xs text-muted-foreground mt-6 text-center">{t.noAccount}</p>
    </AuthCard>
  );
}
