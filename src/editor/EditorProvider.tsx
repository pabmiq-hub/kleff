import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouterState } from "@tanstack/react-router";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import {
  adminGetPageOverrides,
  adminSaveOverride,
  adminClearOverride,
  adminDiscardDrafts,
  adminPublishPage,
  getPublishedOverrides,
} from "@/lib/overrides.functions";
import { useAuth } from "@/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import type { OverrideMap, StyleProps } from "./types";
import { buildOverrideMap, mergeOverrides } from "./types";
import { canonicalPagePath } from "@/cms/pagePaths";

interface SelectedElement {
  id: string;
  kind: "text" | "image";
  rect: DOMRect;
}

interface EditorContextValue {
  // mode
  isSuperAdmin: boolean;
  editMode: boolean;
  toggleEditMode: () => void;

  // current page
  pagePath: string;

  // overrides
  overrides: OverrideMap;
  loading: boolean;
  hasDrafts: boolean;

  // selection
  selected: SelectedElement | null;
  setSelected: (s: SelectedElement | null) => void;

  // mutations
  setText: (elementId: string, text: string) => Promise<void>;
  setImage: (elementId: string, src: string, alt?: string) => Promise<void>;
  setStyle: (elementId: string, style: Partial<StyleProps>) => Promise<void>;
  setHidden: (elementId: string, hidden: boolean) => Promise<void>;
  clearProperty: (elementId: string, property: string) => Promise<void>;

  // page-level
  discardDrafts: () => Promise<void>;
  publish: () => Promise<void>;
  reload: () => Promise<void>;
}

const EditorContext = createContext<EditorContextValue | undefined>(undefined);

export function EditorProvider({ children }: { children: ReactNode }) {
  const { isSuperAdmin } = useAuth();
  const { locale } = useI18n();
  const pagePath = useRouterState({
    // Same page under /sobre-nosotros, /en/about and /ca/qui-som shares one key.
    select: (s) => canonicalPagePath(s.location.pathname),
  });

  // Read overrides pre-fetched by the page route loader (via getPageContent).
  // Seeding from SSR loader data avoids a flash of the un-overridden content
  // on first paint while we'd otherwise wait for a client-side fetch.
  const loaderOverrides = useRouterState({
    select: (s) => {
      for (const m of s.matches) {
        const ld = m.loaderData as
          | {
              pageContent?: {
                pagePath?: string | null;
                publishedOverrides?: Array<{ element_id: string; property: string; value: unknown }>;
              };
            }
          | undefined;
        const pc = ld?.pageContent;
        if (pc?.pagePath && pc.pagePath === pagePath && Array.isArray(pc.publishedOverrides)) {
          return pc.publishedOverrides;
        }
      }
      return null;
    },
  });

  const [editMode, setEditMode] = useState(false);
  const [overrides, setOverrides] = useState<OverrideMap>(() =>
    loaderOverrides ? buildOverrideMap(loaderOverrides) : {},
  );
  const [loading, setLoading] = useState(false);
  const [hasDrafts, setHasDrafts] = useState(false);
  const [selected, setSelected] = useState<SelectedElement | null>(null);

  const getPublic = useServerFn(getPublishedOverrides);
  const getAll = useServerFn(adminGetPageOverrides);
  const save = useServerFn(adminSaveOverride);
  const clear = useServerFn(adminClearOverride);
  const discardFn = useServerFn(adminDiscardDrafts);
  const publishFn = useServerFn(adminPublishPage);

  const lastLoadedKey = useRef<string>("");

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      if (isSuperAdmin) {
        const r = await getAll({ data: { pagePath, locale } });
        // Rows come back unordered: apply published first, drafts on top, so an
        // unpublished edit is never hidden by the older published value.
        setOverrides(
          mergeOverrides(
            r.overrides.filter((o) => o.status === "published"),
            r.overrides.filter((o) => o.status === "draft"),
          ),
        );
        setHasDrafts(r.overrides.some((o) => o.status === "draft"));
      } else {
        const r = await getPublic({ data: { pagePath, locale } });
        setOverrides(buildOverrideMap(r.overrides));
        setHasDrafts(false);
      }
    } catch (e) {
      console.error("Failed to load overrides", e);
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, pagePath, locale, getAll, getPublic]);

  // Reload when route, locale or admin status changes.
  // For non-admins, if the loader already provided overrides for this page+locale
  // we skip the redundant fetch — the SSR data is authoritative for published.
  useEffect(() => {
    const key = `${pagePath}|${locale}|${isSuperAdmin ? "1" : "0"}`;
    if (lastLoadedKey.current === key) return;
    lastLoadedKey.current = key;
    if (!isSuperAdmin && loaderOverrides) {
      setOverrides(buildOverrideMap(loaderOverrides));
      setHasDrafts(false);
    } else {
      void reload();
    }
    setSelected(null);
  }, [pagePath, locale, isSuperAdmin, reload, loaderOverrides]);

  // Disable edit mode for non-admins automatically
  useEffect(() => {
    if (!isSuperAdmin && editMode) setEditMode(false);
  }, [isSuperAdmin, editMode]);

  const toggleEditMode = useCallback(() => {
    if (!isSuperAdmin) return;
    setEditMode((v) => {
      if (v) setSelected(null);
      return !v;
    });
  }, [isSuperAdmin]);

  // Optimistic mutation helpers
  const applyLocal = useCallback(
    (elementId: string, property: string, value: unknown) => {
      setOverrides((prev) => {
        const next: OverrideMap = { ...prev };
        const cur = { ...(next[elementId] ?? {}) } as Record<string, unknown>;
        if (property === "style") {
          cur.style = { ...(cur.style as object), ...(value as object) };
        } else {
          cur[property] = value;
        }
        next[elementId] = cur as OverrideMap[string];
        return next;
      });
      setHasDrafts(true);
    },
    []
  );

  const persist = useCallback(
    async (elementId: string, property: string, value: unknown) => {
      try {
        await save({
          data: { pagePath, elementId, property, value: value as never, locale },
        });
      } catch (e) {
        toast.error((e as Error).message);
        await reload();
      }
    },
    [save, pagePath, locale, reload]
  );

  const setText = useCallback(
    async (elementId: string, text: string) => {
      applyLocal(elementId, "text", text);
      await persist(elementId, "text", text);
      // If editing in a non-source locale, the backend won't auto-translate;
      // the change stays local to this locale (manual override).
      if (locale === "es") {
        // Source edit → backend will fan out to en+ca; refresh after a beat
        // so the admin sees the same value if they switch locales.
        // (No need to await; UI for current locale is already correct.)
      }
    },
    [applyLocal, persist, locale]
  );

  const setImage = useCallback(
    async (elementId: string, src: string, alt?: string) => {
      applyLocal(elementId, "src", src);
      await persist(elementId, "src", src);
      if (alt !== undefined) {
        applyLocal(elementId, "alt", alt);
        await persist(elementId, "alt", alt);
      }
    },
    [applyLocal, persist]
  );

  const setStyle = useCallback(
    async (elementId: string, style: Partial<StyleProps>) => {
      const current = (overrides[elementId]?.style ?? {}) as StyleProps;
      const merged = { ...current, ...style };
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(merged)) {
        if (v !== undefined && v !== "" && v !== null) clean[k] = v;
      }
      applyLocal(elementId, "style", clean);
      await persist(elementId, "style", clean);
    },
    [overrides, applyLocal, persist]
  );

  const setHidden = useCallback(
    async (elementId: string, hidden: boolean) => {
      applyLocal(elementId, "hidden", hidden);
      await persist(elementId, "hidden", hidden);
    },
    [applyLocal, persist]
  );

  const clearProperty = useCallback(
    async (elementId: string, property: string) => {
      setOverrides((prev) => {
        const next = { ...prev };
        const cur = { ...(next[elementId] ?? {}) } as Record<string, unknown>;
        delete cur[property];
        next[elementId] = cur as OverrideMap[string];
        return next;
      });
      try {
        await clear({ data: { pagePath, elementId, property, locale, allLocales: true } });
      } catch (e) {
        toast.error((e as Error).message);
      }
    },
    [clear, pagePath, locale]
  );

  const discardDrafts = useCallback(async () => {
    try {
      await discardFn({ data: { pagePath } });
      toast.success("Borradores descartados");
      setSelected(null);
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [discardFn, pagePath, reload]);

  const publish = useCallback(async () => {
    try {
      const r = await publishFn({ data: { pagePath } });
      toast.success(`Publicados ${r.published} cambios`);
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [publishFn, pagePath, reload]);

  // URL hint to auto-open edit mode for super admins (e.g. ?edit=1)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!isSuperAdmin) return;
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("edit") === "1") setEditMode(true);
  }, [isSuperAdmin, pagePath]);

  const value = useMemo<EditorContextValue>(
    () => ({
      isSuperAdmin,
      editMode,
      toggleEditMode,
      pagePath,
      overrides,
      loading,
      hasDrafts,
      selected,
      setSelected,
      setText,
      setImage,
      setStyle,
      setHidden,
      clearProperty,
      discardDrafts,
      publish,
      reload,
    }),
    [
      isSuperAdmin,
      editMode,
      toggleEditMode,
      pagePath,
      overrides,
      loading,
      hasDrafts,
      selected,
      setText,
      setImage,
      setStyle,
      setHidden,
      clearProperty,
      discardDrafts,
      publish,
      reload,
    ]
  );

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

export function useEditor(): EditorContextValue {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error("useEditor must be used within EditorProvider");
  return ctx;
}
