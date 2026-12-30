import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getMemberArea } from "@/lib/member-area.functions";
import type { MemberArea } from "@/lib/member-area";
import { MemberOnboarding } from "@/components/app/MemberOnboarding";

interface Ctx {
  /** null mientras se carga (o si falla la carga). */
  area: MemberArea | null;
  refresh: () => Promise<void>;
  patch: (changes: Partial<MemberArea>) => void;
  guideOpen: boolean;
  setGuideOpen: (open: boolean) => void;
}

const MemberAreaContext = createContext<Ctx | null>(null);

/** Estado compartido de la zona de socios; montar solo con sesión iniciada. */
export function MemberAreaProvider({ children }: { children: ReactNode }) {
  const loadFn = useServerFn(getMemberArea);
  const [area, setArea] = useState<MemberArea | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  const refresh = useCallback(async () => {
    const next = await loadFn({ data: undefined as never });
    setArea(next);
  }, [loadFn]);

  useEffect(() => {
    let cancelled = false;
    void loadFn({ data: undefined as never })
      .then((next) => {
        if (cancelled) return;
        setArea(next);
        // La guía se abre sola únicamente la primera vez.
        if (!next.onboarded) setGuideOpen(true);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [loadFn]);

  const patch = useCallback((changes: Partial<MemberArea>) => {
    setArea((prev) => (prev ? { ...prev, ...changes } : prev));
  }, []);

  const value = useMemo(
    () => ({ area, refresh, patch, guideOpen, setGuideOpen }),
    [area, refresh, patch, guideOpen],
  );

  return (
    <MemberAreaContext.Provider value={value}>
      {children}
      <MemberOnboarding />
    </MemberAreaContext.Provider>
  );
}

export function useMemberArea(): Ctx {
  const ctx = useContext(MemberAreaContext);
  if (!ctx) throw new Error("useMemberArea must be used inside MemberAreaProvider");
  return ctx;
}
