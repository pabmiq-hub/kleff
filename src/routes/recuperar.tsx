import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useAppLocale } from "@/i18n/app-i18n";
import { authDict } from "@/i18n/app/auth";
import { AuthCard } from "@/components/app/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "@/lib/password-reset.functions";

export const Route = createFileRoute("/recuperar")({
  head: () => ({
    meta: [{ title: "Recuperar contraseña — KLEFF" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: RecoverPage,
});

function RecoverPage() {
  const requestFn = useServerFn(requestPasswordReset);
  const { locale } = useAppLocale();
  const t = authDict[locale];
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await requestFn({ data: { email: email.trim(), locale } });
      setSent(true);
    } catch {
      toast.error(t.sendError);
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthCard title={t.recoverTitle} intro={t.recoverIntro}>
      {sent ? (
        <p role="status" className="text-sm leading-relaxed">
          {t.sent}{" "}
          <a href="mailto:hola@kleff.es" className="underline font-semibold">hola@kleff.es</a>.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t.email}</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Button type="submit" disabled={sending} className="w-full">
            {sending ? t.sending : t.send}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
