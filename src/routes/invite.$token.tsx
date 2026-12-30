import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { validateInvitation, acceptInvitation } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { normalizeSignupUsername, validateMemberSignup, type SignupField } from "@/lib/member-signup";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { useAppLocale } from "@/i18n/app-i18n";
import { signupDict } from "@/i18n/app/signup";
import { LOCALES, LOCALE_LABELS } from "@/i18n/config";
import { optimizeImage, isSupportedImage } from "@/lib/image-optimize";
import { MemberAvatarPicker, avatarConfigToFile } from "@/components/app/MemberAvatarPicker";
import { randomAvatarConfig, type AvatarConfig } from "@/components/retos/AvatarEditor";

export const Route = createFileRoute("/invite/$token")({
  head: () => ({
    meta: [
      { title: "Crear cuenta — KLEFF" },
      { name: "description", content: "Completa tu alta como socio de KLEFF con tu invitación personal." },
      { property: "og:title", content: "Crear cuenta — KLEFF" },
      { property: "og:description", content: "Completa tu alta como socio de KLEFF con tu invitación personal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  loader: async ({ params }) => {
    const result = await validateInvitation({ data: { token: params.token } });
    return { invitation: result, token: params.token };
  },
  component: InvitePage,
});

function InvitePage() {
  const { invitation, token } = Route.useLoaderData();
  const navigate = useNavigate();
  const acceptFn = useServerFn(acceptInvitation);
  const { locale, setLocale } = useAppLocale();
  const t = signupDict[locale];

  const [step, setStep] = useState<"language" | "form">("language");
  // El enlace del correo llega con su idioma (?lang=ca|en): queda preseleccionado.
  useEffect(() => {
    const lang = new URLSearchParams(window.location.search).get("lang");
    const match = LOCALES.find((l) => l === lang);
    if (match) setLocale(match);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [submitting, setSubmitting] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [optimizingAvatar, setOptimizingAvatar] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarCfg, setAvatarCfg] = useState<AvatarConfig | null>(null);
  // Start with a drawn avatar so nobody ends up with an empty card.
  useEffect(() => setAvatarCfg(randomAvatarConfig()), []);
  const [form, setForm] = useState({
    password: "",
    username: "",
    fullName: "",
    dateOfBirth: "",
    gender: "" as "" | "female" | "male" | "non_binary" | "other" | "prefer_not_to_say",
    idDocument: "",
  });
  const errors = attempted ? validateMemberSignup(form) : {};
  const fieldProps = (field: SignupField) => ({
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });
  const fieldError = (field: SignupField) => {
    const code = errors[field];
    return code ? <p id={`${field}-error`} className="text-sm text-destructive">{t[code]}</p> : null;
  };

  if (!invitation.valid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-deep px-4">
        <div className="bg-card border-2 border-ink rounded-2xl shadow-tactile p-8 max-w-md text-center">
          <h1 className="font-display text-2xl font-bold mb-2">{t.invalidTitle}</h1>
          <p className="text-muted-foreground mb-6">{t.reasons[invitation.reason]}</p>
          <Link to="/" className="text-coral-deep underline">{t.backToSite}</Link>
        </div>
      </div>
    );
  }

  const uploadAvatarFile = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`/api/public/upload-invite-avatar?token=${encodeURIComponent(token)}`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) throw new Error("Upload failed");
    return ((await res.json()) as { url: string }).url;
  };

  const handleAvatarUpload = async (file: File) => {
    if (!isSupportedImage(file)) {
      toast.error(t.invalidImage);
      return;
    }
    setOptimizingAvatar(true);
    setUploadingAvatar(true);
    // Use a temp folder + a random uuid; we'll move it on accept... or just leave it.
    // Simpler: use the email + random name (anonymous upload not allowed in policy).
    // Workaround: upload via a server function with service role
    try {
      // Compress client-side first so only the optimised version is stored.
      const { file: optimized } = await optimizeImage(file, {
        maxSize: 1600,
        quality: 0.85,
        maxBytes: 1024 * 1024,
      });
      setOptimizingAvatar(false);
      setAvatarUrl(await uploadAvatarFile(optimized));
      setAvatarCfg(null);
      toast.success(t.photoUploaded);
    } catch {
      toast.error(t.photoError);
    } finally {
      setOptimizingAvatar(false);
      setUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAttempted(true);
    setSubmitError("");
    const validation = validateMemberSignup(form);
    const firstInvalid = (Object.keys(validation) as SignupField[])[0];
    if (firstInvalid) {
      requestAnimationFrame(() => {
        const field = document.getElementById(firstInvalid);
        field?.focus({ preventScroll: true });
        field?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" });
      });
      return;
    }
    if (!form.gender) return;
    setSubmitting(true);
    try {
      let finalAvatar = avatarUrl;
      if (avatarCfg) {
        try {
          finalAvatar = await uploadAvatarFile(await avatarConfigToFile(avatarCfg));
          setAvatarUrl(finalAvatar);
          setAvatarCfg(null);
        } catch {
          setSubmitError(t.photoError);
          toast.error(t.photoError);
          return;
        }
      }
      await acceptFn({
        data: {
          token,
          password: form.password,
          username: form.username.trim(),
          fullName: form.fullName.trim(),
          avatarUrl: finalAvatar,
          dateOfBirth: form.dateOfBirth,
          gender: form.gender,
          idDocument: form.idDocument.trim().toUpperCase(),
          locale,
        },
      });
      // Auto-login
      const { error } = await supabase.auth.signInWithPassword({
        email: invitation.email,
        password: form.password,
      });
      if (error) throw error;
      toast.success(t.welcome);
      void navigate({ to: "/app" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : t.createError;
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (step === "language") {
    return (
      <div className="min-h-screen bg-cream-deep py-8 px-4 flex items-center">
        <div className="max-w-xl mx-auto w-full">
          <Link to="/" className="block text-center mb-6">
            <span className="font-display font-bold text-2xl">KLEFF</span>
          </Link>
          <div className="bg-card border-2 border-ink rounded-2xl shadow-tactile p-6 sm:p-8">
            <p className="text-xs uppercase tracking-wider text-coral-deep font-bold mb-2">{t.step1}</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2">{t.languageTitle}</h1>
            <p className="text-sm text-muted-foreground mb-6">{t.languageSubtitle}</p>
            <div className="grid gap-3">
              {LOCALES.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLocale(l)}
                  aria-pressed={locale === l}
                  className={`w-full text-left rounded-xl border-2 px-4 py-3 font-semibold transition-colors ${
                    locale === l
                      ? "border-ink bg-ink text-cream"
                      : "border-ink/20 bg-cream-deep/40 text-foreground hover:border-ink"
                  }`}
                >
                  {LOCALE_LABELS[l]}
                </button>
              ))}
            </div>
            <Button className="w-full mt-6" onClick={() => setStep("form")}>
              {t.continue}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-deep py-8 px-4">
      <div className="max-w-xl mx-auto">
        <Link to="/" className="block text-center mb-6">
          <span className="font-display font-bold text-2xl">KLEFF</span>
        </Link>

        <div className="bg-card border-2 border-ink rounded-2xl shadow-tactile p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3 mb-2">
            <p className="text-xs uppercase tracking-wider text-coral-deep font-bold">{t.step2}</p>
            <button
              type="button"
              onClick={() => setStep("language")}
              className="text-xs text-muted-foreground underline hover:text-foreground"
            >
              {t.changeLanguage}
            </button>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1">{t.title}</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {t.introA} <strong>{invitation.email}</strong>.
          </p>

          <form noValidate onSubmit={handleSubmit} className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="username">{t.username} *</Label>
                <Input
                  id="username"
                  {...fieldProps("username")}
                  required
                  minLength={3}
                  maxLength={30}
                  pattern="[a-zA-Z0-9_.\-]+"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: normalizeSignupUsername(e.target.value) })}
                  placeholder={t.usernamePlaceholder}
                />
                {fieldError("username")}
              </div>
              <div className="space-y-2">
                <Label htmlFor="fullName">{t.fullName} *</Label>
                <Input
                  id="fullName"
                  {...fieldProps("fullName")}
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                />
                {fieldError("fullName")}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">{t.dateOfBirth} *</Label>
                <Input
                  id="dateOfBirth"
                  {...fieldProps("dateOfBirth")}
                  type="date"
                  required
                  value={form.dateOfBirth}
                  onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                />
                {fieldError("dateOfBirth")}
              </div>
              <div className="space-y-2">
                <Label htmlFor="gender">{t.gender} *</Label>
                <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v as typeof form.gender })}>
                  <SelectTrigger id="gender" {...fieldProps("gender")}>
                    <SelectValue placeholder={t.selectPlaceholder} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="female">{t.genders.female}</SelectItem>
                    <SelectItem value="male">{t.genders.male}</SelectItem>
                    <SelectItem value="non_binary">{t.genders.non_binary}</SelectItem>
                    <SelectItem value="other">{t.genders.other}</SelectItem>
                    <SelectItem value="prefer_not_to_say">{t.genders.prefer_not_to_say}</SelectItem>
                  </SelectContent>
                </Select>
                {fieldError("gender")}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="idDocument">{t.idDocument} *</Label>
              <Input
                id="idDocument"
                {...fieldProps("idDocument")}
                required
                value={form.idDocument}
                onChange={(e) => setForm({ ...form, idDocument: e.target.value })}
                placeholder="12345678A"
              />
              {fieldError("idDocument")}
              <p className="text-xs text-muted-foreground">{t.idDocumentHelp}</p>
            </div>

            <div className="space-y-2">
              <Label>{t.avatar}</Label>
              <MemberAvatarPicker
                lang={locale}
                photoUrl={avatarUrl}
                config={avatarCfg}
                uploading={uploadingAvatar}
                onConfig={setAvatarCfg}
                onFile={(f) => void handleAvatarUpload(f)}
                onRemove={() => { setAvatarCfg(null); setAvatarUrl(null); }}
              />
              {uploadingAvatar && (
                <p className="text-xs text-muted-foreground">
                  {optimizingAvatar ? t.optimizingImage : t.uploadingPhoto}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">{t.password} *</Label>
              <PasswordInput
                id="password"
                {...fieldProps("password")}
                showLabel={t.showPassword}
                hideLabel={t.hidePassword}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              {fieldError("password")}
              <p className="text-xs text-muted-foreground">{t.passwordHelp}</p>
            </div>

            {(Object.keys(errors).length > 0 || submitError) && (
              <p role="alert" className="text-sm text-destructive">{submitError || t.reviewFields}</p>
            )}
            <Button type="submit" disabled={submitting || uploadingAvatar} className="w-full">
              {submitting ? t.submitting : t.submit}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
