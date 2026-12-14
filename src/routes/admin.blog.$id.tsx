import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Save, Loader2, Trash2, ExternalLink, Languages, Send } from "lucide-react";
import { toast } from "sonner";
import { adminGetBlogPost, adminUpdateBlogPost, adminDeleteBlogPost, adminTranslateBlogPostFromEs } from "@/lib/blog.functions";
import { RichTextEditor } from "@/components/cms/RichTextEditor";
import { ImagePicker } from "@/components/cms/ImagePicker";
import { slugify } from "@/lib/blog-slugs";

export const Route = createFileRoute("/admin/blog/$id")({
  head: () => ({ meta: [{ title: "Editar post — Admin KLEFF" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: BlogPostEditor,
});

function BlogPostEditor() {
  const { id } = Route.useParams();
  const getPost = useServerFn(adminGetBlogPost);
  const router = useRouter();
  const updateFn = useServerFn(adminUpdateBlogPost);
  const deleteFn = useServerFn(adminDeleteBlogPost);
  const translateFn = useServerFn(adminTranslateBlogPostFromEs);
  const [state, setState] = useState<Record<string, unknown> | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [publishMode, setPublishMode] = useState(false);
  const hasLoadedRef = useRef(false);
  const hasLocalChangesRef = useRef(false);
  const draftKey = `kleff:blog-draft:${id}`;

  useEffect(() => {
    let cancelled = false;
    hasLoadedRef.current = false;
    getPost({ data: { id } })
      .then((res) => {
        if (cancelled) return;
        const serverPost = res.post as Record<string, unknown>;
        const localDraft = readLocalDraft(draftKey);
        if (localDraft) hasLocalChangesRef.current = true;
        setState(localDraft ? { ...serverPost, ...localDraft } : serverPost);
        hasLoadedRef.current = true;
      })
      .catch((e) => {
        if (cancelled) return;
        setLoadError((e as Error).message);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!state || !hasLoadedRef.current || !hasLocalChangesRef.current) return;
    window.localStorage.setItem(draftKey, JSON.stringify(state));
  }, [draftKey, state]);

  if (loadError) return <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-200">{loadError}</div>;
  if (!state) return <div className="p-6 text-ink/60 flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Cargando post…</div>;

  const get = (k: string) => (state[k] as string | null | undefined) ?? "";
  const set = (k: string, v: unknown) => {
    hasLocalChangesRef.current = true;
    setState((s) => (s && hasLoadedRef.current ? { ...s, [k]: v } : s));
  };

  const hasPublishableSpanishContent = () => {
    const title = get("title_es").trim();
    const text = get("content_es")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim();
    return title.length > 0 && text.length > 0;
  };

  const save = async (opts: { autoTranslate?: boolean; publish?: boolean } = {}) => {
    if (opts.publish && !hasPublishableSpanishContent()) {
      toast.error("Completa el título y el contenido en ES antes de publicar.");
      return;
    }
    setSaving(true);
    setPublishMode(!!opts.publish);
    try {
      const nextStatus = opts.publish ? "published" : (state.status as "draft" | "published");
      await updateFn({
        data: {
          id: state.id as string,
          patch: {
            slug_es: (state.slug_es as string) || null,
            slug_ca: (state.slug_ca as string) || null,
            slug_en: (state.slug_en as string) || null,
            status: nextStatus,
            published_at: state.published_at as string,
            cover_image_url: (state.cover_image_url as string) || null,
            author_name: (state.author_name as string) || null,
            title_es: (state.title_es as string) || null,
            title_ca: (state.title_ca as string) || null,
            title_en: (state.title_en as string) || null,
            excerpt_es: (state.excerpt_es as string) || null,
            excerpt_ca: (state.excerpt_ca as string) || null,
            excerpt_en: (state.excerpt_en as string) || null,
            content_es: (state.content_es as string) || null,
            content_ca: (state.content_ca as string) || null,
            content_en: (state.content_en as string) || null,
            tags: (state.tags as string[]) ?? [],
            keywords: (state.keywords as string[]) ?? [],
            seo_title_es: (state.seo_title_es as string) || null,
            seo_title_ca: (state.seo_title_ca as string) || null,
            seo_title_en: (state.seo_title_en as string) || null,
            meta_description_es: (state.meta_description_es as string) || null,
            meta_description_ca: (state.meta_description_ca as string) || null,
            meta_description_en: (state.meta_description_en as string) || null,
          },
        },
      });
      toast.success(opts.publish ? "Post publicado en /blog" : "Post guardado");
      if (opts.autoTranslate) {
        setTranslating(true);
        try {
          const res = await translateFn({ data: { id: state.id as string, force: false } });
          if (res.generated.length > 0) {
            toast.success(`Traducido desde ${res.source} → ${res.generated.join(" / ")}`);
          }
          if (res.failed.length > 0) toast.error(`No se pudo traducir a ${res.failed.join(", ")}`);
        } catch (e) { toast.error("Traducción: " + (e as Error).message); }
        finally { setTranslating(false); }
      }
      const fresh = await getPost({ data: { id: state.id as string } });
      hasLocalChangesRef.current = false;
      window.localStorage.removeItem(draftKey);
      setState(fresh.post as Record<string, unknown>);
      await router.invalidate();
    } catch (e) { toast.error((e as Error).message); }
    finally {
      setSaving(false);
      setPublishMode(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("¿Eliminar este post definitivamente?")) return;
    try {
      await deleteFn({ data: { id: state.id as string } });
      toast.success("Post eliminado");
      router.navigate({ to: "/admin/blog" });
    } catch (e) { toast.error((e as Error).message); }
  };

  const isPublished = state.status === "published";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Link to="/admin/blog" className="inline-flex items-center gap-2 text-sm text-ink/70 hover:text-ink"><ArrowLeft className="h-4 w-4" /> Volver al blog</Link>
        <div className="flex items-center gap-3">
          <a href={`/${(state.slug_es as string) || (state.slug as string)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm text-ink/70 hover:text-ink"><ExternalLink className="h-3.5 w-3.5" /> Vista pública</a>
          <Button size="sm" variant="ghost" onClick={handleDelete} className="text-ink/70 hover:text-red-400 hover:bg-red-500/10"><Trash2 className="h-3.5 w-3.5 mr-1" /> Eliminar</Button>
        </div>
      </div>

      <section className="rounded-lg border border-ink/10 bg-white p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <Label className="text-ink text-xs uppercase tracking-wider">Autor</Label>
            <Input value={get("author_name")} onChange={(e) => set("author_name", e.target.value)} className="bg-white border-ink/15 text-ink mt-1" />
          </div>
          <div className="md:col-span-2">
            <Label className="text-ink text-xs uppercase tracking-wider mb-1 block">Imagen de cabecera</Label>
            <ImagePicker
              url={get("cover_image_url") || undefined}
              onChange={(url) => set("cover_image_url", url)}
              label="Subir imagen de cabecera (1920 × 640 px recomendado)"
            />
          </div>
          <div>
            <Label className="text-ink text-xs uppercase tracking-wider">Fecha publicación</Label>
            <Input type="datetime-local" value={(get("published_at") || "").slice(0, 16)} onChange={(e) => set("published_at", new Date(e.target.value).toISOString())} className="bg-white border-ink/15 text-ink mt-1" />
          </div>
        </div>
        <div className="flex items-center gap-3 pt-2">
          <Switch checked={isPublished} onCheckedChange={(v) => set("status", v ? "published" : "draft")} />
          <Label className="text-ink">{isPublished ? "Publicado" : "Borrador"}</Label>
        </div>
      </section>

      <Tabs defaultValue="es" className="w-full">
        <TabsList className="bg-ink/5 border border-ink/10">
          <TabsTrigger value="es">ES</TabsTrigger>
          <TabsTrigger value="ca">CA</TabsTrigger>
          <TabsTrigger value="en">EN</TabsTrigger>
        </TabsList>
        {(["es", "ca", "en"] as const).map((loc) => (
          <TabsContent key={loc} value={loc} className="space-y-4 mt-4">
            <div>
              <Label className="text-ink text-xs uppercase tracking-wider">Título ({loc.toUpperCase()})</Label>
              <Input value={get(`title_${loc}`)} onChange={(e) => set(`title_${loc}`, e.target.value)} className="bg-white border-ink/15 text-ink mt-1" />
            </div>
            <div>
              <Label className="text-ink text-xs uppercase tracking-wider">Enlace ({loc.toUpperCase()})</Label>
              <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                <div className="flex min-w-0 flex-1 items-center rounded-md border border-ink/15 bg-white">
                  <span className="shrink-0 pl-3 text-sm text-ink/50">kleff.es/{loc === "es" ? "" : `${loc}/`}</span>
                  <Input
                    value={get(`slug_${loc}`)}
                    onChange={(e) => set(`slug_${loc}`, e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
                    placeholder={slugify(get(`title_${loc}`)) || "se-crea-a-partir-del-titulo"}
                    className="border-0 bg-transparent pl-0.5 text-ink shadow-none focus-visible:ring-0"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => set(`slug_${loc}`, slugify(get(`title_${loc}`)))}
                  disabled={!get(`title_${loc}`).trim()}
                  className="bg-white border-ink/20 text-ink hover:bg-ink/5"
                >
                  Crear desde el título
                </Button>
              </div>
              <p className="text-[11px] text-ink/50 mt-1">
                Si lo dejas vacío se crea a partir del título. Al cambiarlo, el enlace anterior sigue funcionando y lleva al nuevo.
              </p>
            </div>
            <div>
              <Label className="text-ink text-xs uppercase tracking-wider">Extracto ({loc.toUpperCase()})</Label>
              <Textarea rows={2} value={get(`excerpt_${loc}`)} onChange={(e) => set(`excerpt_${loc}`, e.target.value)} className="bg-white border-ink/15 text-ink mt-1" />
            </div>
            <div>
              <Label className="text-ink text-xs uppercase tracking-wider mb-1 block">Contenido ({loc.toUpperCase()})</Label>
              <RichTextEditor
                value={get(`content_${loc}`)}
                onChange={(html) => set(`content_${loc}`, html)}
                placeholder="Escribe el contenido del post…"
                allowImages
              />
            </div>
            <div className="rounded-lg border border-ink/10 bg-ink/[0.02] p-4 space-y-3">
              <div className="text-xs uppercase tracking-wider font-semibold text-ink/70">SEO ({loc.toUpperCase()})</div>
              <div>
                <Label className="text-ink text-xs">Título SEO <span className="text-ink/40">(opcional, máx. 60 car.)</span></Label>
                <Input
                  value={get(`seo_title_${loc}`)}
                  onChange={(e) => set(`seo_title_${loc}`, e.target.value)}
                  placeholder={get(`title_${loc}`) || "Se usará el título del post si se deja en blanco"}
                  maxLength={160}
                  className="bg-white border-ink/15 text-ink mt-1"
                />
                <div className="text-[11px] text-ink/50 mt-1">{get(`seo_title_${loc}`).length}/60 recomendado</div>
              </div>
              <div>
                <Label className="text-ink text-xs">Meta description <span className="text-ink/40">(máx. 160 car.)</span></Label>
                <Textarea
                  rows={2}
                  value={get(`meta_description_${loc}`)}
                  onChange={(e) => set(`meta_description_${loc}`, e.target.value)}
                  placeholder="Descripción que aparecerá en Google y al compartir."
                  maxLength={320}
                  className="bg-white border-ink/15 text-ink mt-1"
                />
                <div className="text-[11px] text-ink/50 mt-1">{get(`meta_description_${loc}`).length}/160 recomendado</div>
              </div>
              {loc === "es" && (
                <div>
                  <Label className="text-ink text-xs">Palabras clave (keywords) <span className="text-ink/40">separadas por comas</span></Label>
                  <Input
                    value={((state.keywords as string[]) ?? []).join(", ")}
                    onChange={(e) =>
                      set(
                        "keywords",
                        e.target.value
                          .split(",")
                          .map((k) => k.trim())
                          .filter(Boolean)
                          .slice(0, 30),
                      )
                    }
                    placeholder="juegos de mesa, barcelona, comunidad"
                    className="bg-white border-ink/15 text-ink mt-1"
                  />
                </div>
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      <div className="sticky bottom-4 flex justify-end gap-2">
        <Button
          variant="outline"
          onClick={() => save({ autoTranslate: true })}
          disabled={saving || translating}
          className="bg-white border-ink/20 text-ink hover:bg-ink/5"
          title="Guarda y traduce automáticamente del español a catalán e inglés"
        >
          {translating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Languages className="h-4 w-4 mr-2" />} Guardar + traducir
        </Button>
        <Button
          variant="outline"
          onClick={() => save({ publish: true })}
          disabled={saving || translating || !hasPublishableSpanishContent()}
          className="bg-white border-coral/40 text-ink hover:bg-coral/10"
          title="Publica el post y lo hace visible en /blog"
        >
          {saving && publishMode ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />} Publicar en /blog
        </Button>
        <Button onClick={() => save()} disabled={saving} className="bg-coral hover:bg-coral/90">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />} Guardar cambios
        </Button>
      </div>
    </div>
  );
}

function readLocalDraft(key: string): Record<string, unknown> | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
