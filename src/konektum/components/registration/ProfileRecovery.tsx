import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Loader2, UserCheck } from "lucide-react";
import { Button } from "@/konektum/ui/button";
import { Input } from "@/konektum/ui/input";
import { Label } from "@/konektum/ui/label";
import { getKonSavedProfile, requestKonProfileCode, verifyKonProfileCode } from "@/lib/kon-recovery.functions";
import { ACCOUNT_SESSION_STORAGE_KEY } from "@/konektum/lib/account";
import type { RecoveredProfile } from "@/konektum/lib/profileRecovery";

interface Props {
  lang: "es" | "en";
  onRecovered: (profile: RecoveredProfile, email: string) => void;
}

const COPY = {
  es: {
    open: "¿Ya has venido antes? Recupera tus datos",
    saved: "Rellenar con mis datos guardados",
    intro: "Escribe el correo con el que te apuntaste y te enviamos un código para rellenar el formulario por ti.",
    email: "Tu correo",
    send: "Enviar código",
    sent: "Si ese correo ya participó en algún evento, acabas de recibir un código de 6 cifras. Caduca en 15 minutos.",
    code: "Código de 6 cifras",
    verify: "Recuperar mis datos",
    wrong: "El código no es correcto o ha caducado. Pide uno nuevo.",
    failed: "No hemos podido enviar el código. Inténtalo de nuevo o rellena el formulario a mano.",
    again: "Usar otro correo",
    cancel: "Cancelar",
    done: "¡Hola de nuevo! Hemos rellenado tus datos. Revísalos antes de continuar.",
  },
  en: {
    open: "Been here before? Recover your details",
    saved: "Fill in with my saved details",
    intro: "Enter the email you signed up with and we'll send you a code to fill in the form for you.",
    email: "Your email",
    send: "Send code",
    sent: "If that email has joined one of our events, you've just received a 6-digit code. It expires in 15 minutes.",
    code: "6-digit code",
    verify: "Recover my details",
    wrong: "That code is wrong or has expired. Request a new one.",
    failed: "We couldn't send the code. Try again or fill in the form manually.",
    again: "Use another email",
    cancel: "Cancel",
    done: "Welcome back! We've filled in your details. Check them before you continue.",
  },
} as const;

export default function ProfileRecovery({ lang, onRecovered }: Props) {
  const c = COPY[lang === "en" ? "en" : "es"];
  const requestCode = useServerFn(requestKonProfileCode);
  const verifyCode = useServerFn(verifyKonProfileCode);
  const [stage, setStage] = useState<"closed" | "email" | "code" | "done">("closed");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [session, setSession] = useState<string | null>(null);
  const loadSaved = useServerFn(getKonSavedProfile);

  // A browser that already proved its email (form or "Mi cuenta") skips the code.
  useEffect(() => {
    try {
      setSession(localStorage.getItem(ACCOUNT_SESSION_STORAGE_KEY));
    } catch {
      /* private mode */
    }
  }, []);

  const fillSaved = async () => {
    if (busy || !session) return;
    setBusy(true);
    try {
      const res = await loadSaved({ data: { session } });
      if (res.ok) {
        onRecovered(res.profile, res.email);
        setStage("done");
      } else {
        setSession(null);
        setStage("email");
      }
    } catch {
      setSession(null);
      setStage("email");
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    if (busy || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return;
    setBusy(true);
    setError("");
    try {
      await requestCode({ data: { email, lang } });
      setCode("");
      setStage("code");
    } catch {
      setError(c.failed);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (busy || code.length !== 6) return;
    setBusy(true);
    setError("");
    try {
      const res = await verifyCode({ data: { email, code } });
      if (res.ok) {
        try {
          localStorage.setItem(ACCOUNT_SESSION_STORAGE_KEY, res.session);
        } catch {
          /* private mode */
        }
        onRecovered(res.profile, email.trim().toLowerCase());
        setStage("done");
      } else {
        setError(c.wrong);
      }
    } catch {
      setError(c.wrong);
    } finally {
      setBusy(false);
    }
  };

  if (stage === "closed") {
    return (
      <Button type="button" variant="outline" className="w-full h-auto min-h-11 whitespace-normal py-2" disabled={busy} onClick={() => (session ? void fillSaved() : setStage("email"))}>
        {busy ? <Loader2 className="w-4 h-4 mr-2 shrink-0 animate-spin" /> : <UserCheck className="w-4 h-4 mr-2 shrink-0" />}
        {session ? c.saved : c.open}
      </Button>
    );
  }

  if (stage === "done") {
    return (
      <div className="flex items-start gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm" role="status">
        <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
        <p>{c.done}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border bg-muted/40 p-3">
      {stage === "email" ? (
        <>
          <p className="text-sm text-muted-foreground">{c.intro}</p>
          <div className="space-y-2">
            <Label htmlFor="recovery-email">{c.email}</Label>
            <Input
              id="recovery-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void send(); } }}
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" className="min-h-11 flex-1" onClick={send} disabled={busy}>
              {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {c.send}
            </Button>
            <Button type="button" variant="ghost" className="min-h-11" onClick={() => { setStage("closed"); setError(""); }}>
              {c.cancel}
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{c.sent}</p>
          <div className="space-y-2">
            <Label htmlFor="recovery-code">{c.code}</Label>
            <Input
              id="recovery-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="text-center text-lg tracking-[0.4em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void verify(); } }}
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" className="min-h-11 flex-1" onClick={verify} disabled={busy || code.length !== 6}>
              {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {c.verify}
            </Button>
            <Button type="button" variant="ghost" className="min-h-11" onClick={() => { setStage("email"); setError(""); }}>
              {c.again}
            </Button>
          </div>
        </>
      )}
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    </div>
  );
}
