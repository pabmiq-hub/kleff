import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getRentalStatus } from "@/lib/rental.functions";

/** null while loading; rentals stay closed until the server says they are on. */
export function useRentalsEnabled(): boolean | null {
  const fn = useServerFn(getRentalStatus);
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
