import { useRef, useState } from "react";
import { Camera, Settings2, Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AvatarEditor, avatarUri, randomAvatarConfig, type AvatarConfig } from "@/components/retos/AvatarEditor";

type Lang = "es" | "ca" | "en";

const TEXT = {
  random: { es: "Aleatorio", ca: "Aleatori", en: "Random" },
  customise: { es: "Personalizar", ca: "Personalitzar", en: "Customise" },
  upload: { es: "Subir foto", ca: "Pujar foto", en: "Upload photo" },
  uploading: { es: "Subiendo…", ca: "Pujant…", en: "Uploading…" },
  remove: { es: "Quitar", ca: "Treure", en: "Remove" },
  empty: { es: "Sin foto", ca: "Sense foto", en: "No photo" },
  help: {
    es: "Crea un avatar o sube una foto. Aparecerá en tu carnet.",
    ca: "Crea un avatar o puja una foto. Apareixerà al teu carnet.",
    en: "Create an avatar or upload a photo. It will show on your member card.",
  },
} as const;

/**
 * Turns a drawn avatar into a WebP file so it goes through the same upload
 * endpoints as a photo: profiles.avatar_url always stays a storage URL.
 */
export async function avatarConfigToFile(cfg: AvatarConfig): Promise<File> {
  const size = 512;
  const img = new Image();
  img.width = size;
  img.height = size;
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("avatar"));
    img.src = avatarUri(cfg, size);
  });
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("avatar");
  ctx.drawImage(img, 0, 0, size, size);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
  if (!blob) throw new Error("avatar");
  return new File([blob], "avatar.webp", { type: "image/webp" });
}

/**
 * Member avatar chooser: random drawing, customised drawing or a photo.
 * A drawing stays local (`config`) until the form is saved; the parent
 * uploads it with avatarConfigToFile at that moment.
 */
export function MemberAvatarPicker({
  lang,
  photoUrl,
  config,
  uploading,
  onConfig,
  onFile,
  onRemove,
}: {
  lang: Lang;
  photoUrl: string | null;
  config: AvatarConfig | null;
  uploading: boolean;
  onConfig: (c: AvatarConfig) => void;
  onFile: (f: File) => void;
  onRemove?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<AvatarConfig | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const current = config ? avatarUri(config) : photoUrl;
  const editorCfg = config ?? draft;

  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-5">
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-ink bg-cream-deep">
        {current ? (
          <img src={current} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-ink/40">{TEXT.empty[lang]}</div>
        )}
      </div>
      <div className="flex flex-col items-center gap-2 sm:items-start">
        <p className="text-center text-xs text-muted-foreground sm:text-left">{TEXT.help[lang]}</p>
        <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
          <Button type="button" variant="outline" size="sm" className="min-h-10" onClick={() => onConfig(randomAvatarConfig())}>
            <Shuffle className="mr-1 h-4 w-4" />{TEXT.random[lang]}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-10"
            onClick={() => {
              if (!config) setDraft(randomAvatarConfig());
              setEditing(true);
            }}
          >
            <Settings2 className="mr-1 h-4 w-4" />{TEXT.customise[lang]}
          </Button>
          <Button type="button" variant="outline" size="sm" className="min-h-10" disabled={uploading} onClick={() => fileRef.current?.click()}>
            <Camera className="mr-1 h-4 w-4" />{uploading ? TEXT.uploading[lang] : TEXT.upload[lang]}
          </Button>
        </div>
        {onRemove && current && (
          <button type="button" className="text-xs text-muted-foreground hover:text-coral-deep" onClick={onRemove}>
            {TEXT.remove[lang]}
          </button>
        )}
      </div>
      {editorCfg && (
        <AvatarEditor open={editing} onOpenChange={setEditing} initial={editorCfg} lang={lang} onSave={onConfig} />
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) onFile(f);
        }}
      />
    </div>
  );
}
