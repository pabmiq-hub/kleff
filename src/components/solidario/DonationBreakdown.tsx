import { useMemo, useState } from "react";
import { ChartPie } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { donationBreakdown, METHOD_COLORS, METHOD_LABELS, type BreakdownDonation, type BreakdownMethod, type BreakdownStatus } from "@/lib/solidario-breakdown";
import { euros } from "@/lib/solidario";

const percent = (value: number) => `${value.toLocaleString("es-ES", { maximumFractionDigits: 1 })} %`;
const countLabel = (count: number) => `${count} ${count === 1 ? "aportación" : "aportaciones"}`;

export function DonationBreakdown({ donations }: { donations: readonly BreakdownDonation[] }) {
  const [status, setStatus] = useState<BreakdownStatus>("confirmed");
  const [active, setActive] = useState<BreakdownMethod | null>(null);
  const summary = useMemo(() => donationBreakdown(donations, status), [donations, status]);
  const selected = summary.rows.find((row) => row.method === active);
  let offset = 0;

  return (
    <Dialog onOpenChange={(open) => { if (open) { setStatus("confirmed"); setActive(null); } }}>
      <DialogTrigger asChild><Button size="sm" variant="outline"><ChartPie className="mr-1 h-4 w-4" />Ver desglose</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100vw_-_2rem)] max-w-2xl overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>Desglose de aportaciones</DialogTitle>
          <DialogDescription>Importes por forma de abono declarada. Las aportaciones canceladas no se incluyen.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Estado de las aportaciones">
          {([ ["confirmed", "Validadas"], ["pending", "Pendientes"], ["all", "Todas"] ] as const).map(([value, label]) => (
            <Button key={value} size="sm" variant={status === value ? "default" : "outline"} aria-pressed={status === value}
              onClick={() => { setStatus(value); setActive(null); }}>{label}</Button>
          ))}
        </div>
        <div className="grid items-center gap-5 sm:grid-cols-2">
          <div className="relative mx-auto h-64 w-64 max-w-full">
            <svg viewBox="0 0 240 240" className="h-full w-full" aria-label="Gráfico de aportaciones por forma de abono">
              <circle cx="120" cy="120" r="90" fill="none" stroke="var(--muted)" strokeWidth="30" />
              {summary.rows.map((row) => {
                const start = offset;
                offset += row.percent;
                return <circle key={row.method} cx="120" cy="120" r="90" fill="none" pathLength="100"
                  stroke={METHOD_COLORS[row.method]} strokeWidth={active === row.method ? 36 : 30}
                  strokeDasharray={`${row.percent} ${100 - row.percent}`} strokeDashoffset={-start} transform="rotate(-90 120 120)"
                  className="cursor-pointer focus:outline-none" style={{ opacity: active && active !== row.method ? 0.3 : 1 }}
                  role="button" tabIndex={0} aria-pressed={active === row.method}
                  aria-label={`${METHOD_LABELS[row.method]}: ${euros(row.amount)}, ${percent(row.percent)}, ${countLabel(row.count)}`}
                  onMouseEnter={() => setActive(row.method)} onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(row.method)} onBlur={() => setActive(null)} onClick={() => setActive(row.method)}
                  onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setActive(row.method); } }} />;
              })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-12 text-center" aria-live="polite" aria-atomic="true">
              <span className="text-xs text-muted-foreground">{selected ? METHOD_LABELS[selected.method] : status === "confirmed" ? "Total validado" : status === "pending" ? "Total pendiente" : "Total sin canceladas"}</span>
              <strong className="mt-1 font-display text-2xl tabular-nums">{euros(selected?.amount ?? summary.total)}</strong>
              <span className="mt-1 text-xs text-muted-foreground">{selected ? `${percent(selected.percent)} · ` : ""}{countLabel(selected?.count ?? summary.count)}</span>
            </div>
          </div>
          <div className="min-w-0 space-y-2">
            {summary.rows.map((row) => <button key={row.method} type="button" aria-pressed={active === row.method}
              onClick={() => setActive(row.method)} onMouseEnter={() => setActive(row.method)} onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(row.method)} onBlur={() => setActive(null)}
              className={`grid w-full grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-lg border p-3 text-left focus-visible:outline-2 focus-visible:outline-ring ${active === row.method ? "border-primary bg-muted" : "border-border"}`}>
              <span className="min-w-0"><span className="flex items-center gap-2 text-sm font-medium"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: METHOD_COLORS[row.method] }} />{METHOD_LABELS[row.method]}</span><span className="mt-1 block text-xs text-muted-foreground">{countLabel(row.count)}</span></span>
              <span className="text-right tabular-nums"><strong className="block text-sm">{euros(row.amount)}</strong><span className="text-xs text-muted-foreground">{percent(row.percent)}</span></span>
            </button>)}
            {!summary.rows.length && <p className="text-sm text-muted-foreground">No hay aportaciones en este estado.</p>}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-t pt-3 text-sm"><span>{countLabel(summary.count)}</span><strong>Total: {euros(summary.total)}</strong></div>
        <p className="text-xs text-muted-foreground">Toca un tramo del gráfico o una forma de abono para ver su detalle.{status === "all" ? " «Todas» suma validadas y pendientes; no es el total recaudado." : ""}</p>
      </DialogContent>
    </Dialog>
  );
}