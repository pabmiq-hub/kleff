import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { optimizeImage, isSupportedImage } from "@/lib/image-optimize";
import { supabase } from "@/integrations/supabase/client";
import { getMyProfile, updateMyProfile } from "@/lib/profile.functions";
import { LudoyaLinkCard } from "@/components/app/LudoyaLinkCard";
import { KlefferProfileForm } from "@/components/app/KlefferProfileForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import { MemberAvatarPicker, avatarConfigToFile } from "@/components/app/MemberAvatarPicker";
import type { AvatarConfig } from "@/components/retos/AvatarEditor";

import { KarmaLevelBadge } from "@/components/app/KarmaLevelBadge";
import { useAppLocale } from "@/i18n/app-i18n";
import { accountDict } from "@/i18n/app/account";
import { commonDict } from "@/i18n/app/common";

export const Route = createFileRoute("/app/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const fetchProfile = useServerFn(getMyProfile);
  const updateFn = useServerFn(updateMyProfile);
  const { locale } = useAppLocale();
  const t = accountDict[locale];
  const c = commonDict[locale];


  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [memberNumber, setMemberNumber] = useState<number | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    username: "",
    gender: "" as "" | "female" | "male" | "non_binary" | "other" | "prefer_not_to_say",
    avatarUrl: "",
    dateOfBirth: "",
  });
  const [avatarCfg, setAvatarCfg] = useState<AvatarConfig | null>(null);




  const reload = () =>
    fetchProfile({ data: undefined as never }).then((r) => {
      if (r.profile) {
        setForm({
          fullName: r.profile.full_name,
          username: r.profile.username,
          gender: r.profile.gender,
          avatarUrl: r.profile.avatar_url ?? "",
          dateOfBirth: r.profile.date_of_birth ?? "",
        });
        setMemberNumber(r.profile.member_number ?? null);

      }
    });

  useEffect(() => {
    void reload().finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.gender) {
      toast.error(t.profile.selectGenderError);
      return;
    }
    if (!form.dateOfBirth) {
      toast.error(t.profile.dobRequiredError);
      return;
    }
    setSubmitting(true);
    try {
      let avatarUrl = form.avatarUrl;
      if (avatarCfg) {
        // A drawn avatar is uploaded only now, so trying several costs nothing.
        avatarUrl = await uploadAvatarFile(await avatarConfigToFile(avatarCfg));
        setAvatarCfg(null);
        setForm((f) => ({ ...f, avatarUrl }));
      }
      await updateFn({
        data: {
          fullName: form.fullName,
          username: form.username,
          gender: form.gender,
          avatarUrl: avatarUrl || null,
          dateOfBirth: form.dateOfBirth,
        },
      });
      toast.success(t.profile.updateSuccess);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.profile.genericError);
    } finally {
      setSubmitting(false);
    }
  };

  const uploadAvatarFile = async (file: File): Promise<string> => {
    const { data: sess } = await supabase.auth.getSession();
    const token = sess.session?.access_token;
    if (!token) throw new Error(t.profile.invalidSessionError);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/public/upload-my-avatar", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });
    if (!res.ok) throw new Error(await res.text());
    return ((await res.json()) as { url: string }).url;
  };

  const handleAvatarUpload = async (file: File) => {
    if (!isSupportedImage(file)) {
      toast.error(t.profile.invalidImageError);
      return;
    }
    setOptimizing(true);
    setUploading(true);
    try {
      // Compress in the browser first: any reasonably sized photo becomes a
      // WebP under 1 MB, so the original never reaches storage.
      const { file: optimized } = await optimizeImage(file, {
        maxSize: 1600,
        quality: 0.85,
        maxBytes: 1024 * 1024,
      });
      setOptimizing(false);
      const url = await uploadAvatarFile(optimized);
      setAvatarCfg(null);
      setForm((f) => ({ ...f, avatarUrl: url }));
      toast.success(t.profile.photoUpdated);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.profile.photoUploadError);
    } finally {
      setOptimizing(false);
      setUploading(false);
    }
  };




  if (loading) return <p className="text-muted-foreground">{t.layout.loading}</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-bold">{t.profile.title}</h1>
          <KarmaLevelBadge />
        </div>
        {memberNumber !== null && (
          <p className="text-sm text-muted-foreground">
            {t.profile.memberNumber} <span className="font-mono font-semibold text-ink">{memberNumber}</span>
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 bg-card border-2 border-ink rounded-2xl p-6 shadow-tactile-sm">
        {/* Avatar */}
        <MemberAvatarPicker
          lang={locale}
          photoUrl={form.avatarUrl || null}
          config={avatarCfg}
          uploading={uploading}
          onConfig={setAvatarCfg}
          onFile={(f) => void handleAvatarUpload(f)}
          onRemove={() => { setAvatarCfg(null); setForm((f) => ({ ...f, avatarUrl: "" })); }}
        />
        {optimizing && <p className="text-xs text-muted-foreground">{t.profile.optimizingImage}</p>}

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>{t.profile.fullName}</Label>
            <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
          </div>
          <div className="space-y-2">
            <Label>{t.profile.username}</Label>
            <Input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
              minLength={3}
              maxLength={30}
              pattern="[a-zA-Z0-9_.\-]+"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>{t.profile.dateOfBirth}</Label>
            <Input
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              required
            />
          </div>
          <div className="space-y-2">
            <Label>{t.profile.gender}</Label>
            <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v as typeof form.gender })}>
              <SelectTrigger><SelectValue placeholder={t.profile.genderPlaceholder} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="female">{t.profile.genderFemale}</SelectItem>
                <SelectItem value="male">{t.profile.genderMale}</SelectItem>
                <SelectItem value="non_binary">{t.profile.genderNonBinary}</SelectItem>
                <SelectItem value="other">{t.profile.genderOther}</SelectItem>
                <SelectItem value="prefer_not_to_say">{t.profile.genderPreferNot}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="rounded-xl border border-ink/15 bg-cream-deep/40 p-3 flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 mt-0.5 text-emerald-700 shrink-0" />
          <p>
            {t.profile.idNotice}{" "}
            <a href="mailto:hola@kleff.es" className="underline">hola@kleff.es</a>.
          </p>
        </div>

        <Button type="submit" disabled={submitting}>{submitting ? c.saving : c.saveChanges}</Button>
      </form>

      <LudoyaLinkCard onChanged={() => void reload()} />

      <KlefferProfileForm />



    </div>
  );
}
