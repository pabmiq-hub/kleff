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
  getGlobalOverrides,
} from "@/lib/overrides.functions";
import { useAuth } from "@/auth/AuthProvider";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/i18n/config";
import {
  DICT_PREFIX,
  GLOBAL_PAGE_PATH,
  decodeDictKeys,
  readDictValue,
  toPlainText,
  type DictTexts,
} from "@/i18n/dictOverrides";
import { dictionaries } from "@/i18n/dictionaries";
import type { OverrideMap, StyleProps } from "./types";
import { buildOverrideMap, mergeOverrides } from "./types";
import { canonicalPagePath } from "@/cms/pagePaths";

interface SelectedElement {
  id: string;
  kind: "text" | "image";
  rect: DOMRect;
  /** Original dictionary text (global "dict:" entries), shown before any override. */
  defaultText?: string;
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
  /** Text overrides of the translation dictionaries for the current locale. */
  dictTexts: DictTexts;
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
  // Derived here (not from I18nProvider) because I18nProvider reads this provider.
  const locale = useRouterState({ select: (s) => localeFromPath(s.location.pathname) });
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

  // Published dictionary overrides (all locales) fetched by the root route loader.
  const globalRows = useRouterState({
    select: (s) => {
      const ld = s.matches[0]?.loaderData as
        | { globalOverrides?: Array<{ element_id: string; value: string; locale: string }> }
        | undefined;
      return ld?.globalOverrides ?? null;
    },
  });

  const [editMode, setEditMode] = useState(false);
  const [overrides, setOverrides] = useState<OverrideMap>(() =>
    buildOverrideMap([
      ...(loaderOverrides ?? []),
      ...globalToRows(globalRows, locale),
    ]),
  );
  const [loading, setLoading] = useState(false);
  const [hasDrafts, setHasDrafts] = useState(false);
  const [selected, setSelected] = useState<SelectedElement | null>(null);

  const getPublic = useServerFn(getPublishedOverrides);
  const getGlobalPublic = useServerFn(getGlobalOverrides);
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
        const [page, global] = await Promise.all([
          getAll({ data: { pagePath, locale } }),
          getAll({ data: { pagePath: GLOBAL_PAGE_PATH, locale } }),
        ]);
        // Dictionary entries are per-locale with NO fallback to Spanish (each
        // dictionary already has its own translation).
        const rows = [...page.overrides, ...global.overrides.filter((o) => o.locale === locale)];
        // Rows come back unordered: apply published first, drafts on top, so an
        // unpublished edit is never hidden by the older published value.
        setOverrides(
          mergeOverrides(
            rows.filter((o) => o.status === "published"),
            rows.filter((o) => o.status === "draft"),
          ),
        );
        setHasDrafts(rows.some((o) => o.status === "draft"));
      } else {
        const [page, global] = await Promise.all([
          getPublic({ data: { pagePath, locale } }),
          globalRows ? Promise.resolve({ overrides: globalRows }) : getGlobalPublic(),
        ]);
        setOverrides(buildOverrideMap([...page.overrides, ...globalToRows(global.overrides, locale)]));
        setHasDrafts(false);
      }
    } catch (e) {
      console.error("Failed to load overrides", e);
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin, pagePath, locale, globalRows, getAll, getPublic, getGlobalPublic]);

  // Reload when route, locale or admin status changes.
  // For non-admins, if the loader already provided overrides for this page+locale
  // we skip the redundant fetch — the SSR data is authoritative for published.
  useEffect(() => {
    const key = `${pagePath}|${locale}|${isSuperAdmin ? "1" : "0"}`;
    if (lastLoadedKey.current === key) return;
    lastLoadedKey.current = key;
    if (!isSuperAdmin && loaderOverrides) {
      setOverrides(buildOverrideMap([...loaderOverrides, ...globalToRows(globalRows, locale)]));
      setHasDrafts(false);
    } else {
      void reload();
    }
    setSelected(null);
  }, [pagePath, locale, isSuperAdmin, reload, loaderOverrides, globalRows]);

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
          data: { pagePath: pathFor(elementId, pagePath), elementId, property, value: value as never, locale },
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
      // Dictionary entries are plain text (React escapes them); page elements are HTML.
      const clean = elementId.startsWith(DICT_PREFIX) ? toPlainText(text) : text;
      applyLocal(elementId, "text", clean);
      await persist(elementId, "text", clean);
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
        await clear({
          data: { pagePath: pathFor(elementId, pagePath), elementId, property, locale, allLocales: true },
        });
      } catch (e) {
        toast.error((e as Error).message);
      }
    },
    [clear, pagePath, locale]
  );

  const discardDrafts = useCallback(async () => {
    try {
      await Promise.all([
        discardFn({ data: { pagePath } }),
        discardFn({ data: { pagePath: GLOBAL_PAGE_PATH } }),
      ]);
      toast.success("Borradores descartados");
      setSelected(null);
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [discardFn, pagePath, reload]);

  const publish = useCallback(async () => {
    try {
      const [r, g] = await Promise.all([
        publishFn({ data: { pagePath } }),
        publishFn({ data: { pagePath: GLOBAL_PAGE_PATH } }),
      ]);
      toast.success(`Publicados ${r.published + g.published} cambios`);
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [publishFn, pagePath, reload]);

  const dictTexts = useMemo<DictTexts>(() => {
    const out: DictTexts = {};
    for (const [id, ov] of Object.entries(overrides)) {
      if (id.startsWith(DICT_PREFIX) && typeof ov.text === "string") out[id.slice(DICT_PREFIX.length)] = ov.text;
    }
    return out;
  }, [overrides]);

  // Edit mode: clicking ANY text rendered from the dictionaries selects its entry.
  useEffect(() => {
    if (!editMode || typeof document === "undefined") return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("[data-edit-id],[data-editor-ui],aside,[role='dialog'],[data-radix-popper-content-wrapper]")) {
        return;
      }
      const found = findDictKeyAt(e.clientX, e.clientY, target);
      if (!found) return;
      e.preventDefault();
      e.stopPropagation();
      setSelected({
        id: `${DICT_PREFIX}${found.key}`,
        kind: "text",
        rect: found.el.getBoundingClientRect(),
        defaultText: readDictValue(dictionaries[locale], found.key),
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [editMode, locale]);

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
      dictTexts,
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
      dictTexts,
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

function localeFromPath(pathname: string): Locale {
  const first = pathname.split("/").filter(Boolean)[0];
  return first && isLocale(first) ? first : DEFAULT_LOCALE;
}

/** Overrides for dictionary entries live under one global pseudo-page. */
function pathFor(elementId: string, pagePath: string): string {
  return elementId.startsWith(DICT_PREFIX) ? GLOBAL_PAGE_PATH : pagePath;
}

function globalToRows(
  rows: Array<{ element_id: string; value: string; locale: string }> | null,
  locale: Locale,
): Array<{ element_id: string; property: string; value: unknown }> {
  if (!rows) return [];
  return rows
    .filter((r) => r.locale === locale)
    .map((r) => ({ element_id: r.element_id, property: "text", value: r.value }));
}

/** Finds the dictionary key behind the text under the pointer (nearest text node). */
function findDictKeyAt(x: number, y: number, target: HTMLElement): { key: string; el: HTMLElement } | null {
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node } | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  const hit =
    doc.caretPositionFromPoint?.(x, y)?.offsetNode ?? doc.caretRangeFromPoint?.(x, y)?.startContainer ?? null;
  const keyIn = (node: Node | null): string | null =>
    node && node.nodeType === Node.TEXT_NODE ? (decodeDictKeys(node.nodeValue ?? "")[0] ?? null) : null;
  const fromHit = keyIn(hit);
  if (fromHit && hit?.parentElement && target.contains(hit)) return { key: fromHit, el: hit.parentElement };
  // Fallback: own text nodes of the target, then of its ancestors.
  let el: HTMLElement | null = target;
  for (let i = 0; el && i < 4; i++, el = el.parentElement) {
    for (const child of Array.from(el.childNodes)) {
      const k = keyIn(child);
      if (k) return { key: k, el };
    }
  }
  return null;
}

export function useEditor(): EditorContextValue {
  const ctx = useContext(EditorContext);
  if (!ctx) throw new Error("useEditor must be used within EditorProvider");
  return ctx;
}

/** For components that may render outside the editor (e.g. I18nProvider in tests). */
export function useEditorOptional(): EditorContextValue | undefined {
  return useContext(EditorContext);
}
