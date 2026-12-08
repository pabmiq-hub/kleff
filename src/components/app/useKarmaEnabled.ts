import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getKarmaStatus } from "@/lib/karma.functions";

/** null while loading; karma stays hidden until the server says it is on. */
export function useKarmaEnabled(): boolean | null {
  const fn = useServerFn(getKarmaStatus);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let cancelled = false;
    void fn({ data: undefined as never })
      .then((r) => {
        if (!cancelled) setEnabled(r.enabled);
      })
      .catch(() => {
        if (!cancelled) setEnabled(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fn]);
  return enabled;
}
