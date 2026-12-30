import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getPublicRentalStatus } from "@/lib/rental.functions";

/** true solo cuando el servidor confirma que el alquiler está en standby. */
export function useRentalsSoon(): boolean {
  const fn = useServerFn(getPublicRentalStatus);
  const [soon, setSoon] = useState(false);
  useEffect(() => {
    let cancelled = false;
    void fn()
      .then((r) => {
        if (!cancelled) setSoon(!r.enabled);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [fn]);
  return soon;
}
