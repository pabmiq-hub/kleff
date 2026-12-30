import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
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
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await requestFn({ data: { email: email.trim() } });
      setSent(true);
    } catch {
      toast.error("No hemos podido enviar el correo. Inténtalo de nuevo en unos minutos.");
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthCard title="Recuperar contraseña" intro="Te enviamos un enlace para crear una contraseña nueva.">
      {sent ? (
        <p role="status" className="text-sm leading-relaxed">
          Si hay una cuenta con ese correo, en unos minutos recibirás el enlace. Revisa también la carpeta de spam. Si
          no llega, escríbenos a{" "}
          <a href="mailto:hola@kleff.es" className="underline font-semibold">hola@kleff.es</a>.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Button type="submit" disabled={sending} className="w-full">
            {sending ? "Enviando…" : "Enviarme el enlace"}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
