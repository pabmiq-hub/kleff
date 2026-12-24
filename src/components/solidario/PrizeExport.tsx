import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CATALOG_ORDERS, type CatalogOrder, type CatalogPrize, type ExportWinner } from "@/lib/solidario-prize-catalog";
import { buildPrizeFile, deliverPrizeFile } from "@/lib/solidario-prize-export";

export function PrizeExport({ prizes, filtered, eventTitle, slug, winnerOf }: { prizes: readonly CatalogPrize[]; filtered: readonly CatalogPrize[]; eventTitle: string; slug: string; winnerOf: (id: string) => ExportWinner | undefined }) {
  const [format, setFormat] = useState<"xlsx" | "pdf">("xlsx");
  const [scope, setScope] = useState("all");
  const [order, setOrder] = useState<CatalogOrder>("donor");
  const [perUnit, setPerUnit] = useState(false);
  const [boxes, setBoxes] = useState(false);
  const [winners, setWinners] = useState(false);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<Blob | null>(null);
  useEffect(() => { setFile(null); }, [format, scope, order, perUnit, boxes, winners, review, prizes, filtered]);
  const source = scope === "all" ? prizes : filtered;
  const generate = async () => {
    setBusy(true); setFile(null);
    try { setFile(await buildPrizeFile(source, { order, perUnit, boxes, winners, review }, winnerOf, eventTitle, format)); }
    catch (e) { toast.error(e instanceof Error ? e.message : "No se pudo generar el archivo"); }
    finally { setBusy(false); }
  };
  const selectClass = "h-10 w-full rounded-md border bg-background px-2 text-sm";
  return <Dialog onOpenChange={() => setFile(null)}>
    <DialogTrigger asChild><Button size="sm" variant="outline" disabled={!prizes.length}><Download className="mr-1 h-4 w-4" />Exportar premios</Button></DialogTrigger>
    <DialogContent className="max-h-[90dvh] min-w-0 overflow-y-auto rounded-xl" style={{ width: "min(32rem, calc(100vw - 2rem))" }}>
      <DialogHeader><DialogTitle>Exportar premios</DialogTitle><DialogDescription>Descarga un listado administrativo. No cambia el catálogo ni publica ganadores.</DialogDescription></DialogHeader>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 [&>label]:min-w-0">
        <label className="space-y-1 text-sm">Formato<select className={selectClass} value={format} onChange={(e) => setFormat(e.target.value as "xlsx" | "pdf")}><option value="xlsx">Excel (.xlsx)</option><option value="pdf">PDF para imprimir</option></select></label>
        <label className="space-y-1 text-sm">Qué incluir<select className={selectClass} value={scope} onChange={(e) => setScope(e.target.value)}><option value="all">Todos los premios ({prizes.length})</option><option value="filtered">Solo los filtrados ({filtered.length})</option></select></label>
        <label className="space-y-1 text-sm">Orden del archivo<select className={selectClass} value={order} onChange={(e) => setOrder(e.target.value as CatalogOrder)}>{Object.entries(CATALOG_ORDERS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label className="space-y-1 text-sm">Filas del archivo<select className={selectClass} value={perUnit ? "unit" : "title"} onChange={(e) => setPerUnit(e.target.value === "unit")}><option value="title">Una fila por título</option><option value="unit">Una fila por unidad / caja</option></select></label>
      </div>
      <div className="space-y-3 rounded-lg border p-3">
        {([ ["Número de caja", boxes, setBoxes], ["Número y pseudónimo ganador", winners, setWinners], ["Columna en blanco para revisar", review, setReview] ] as const).map(([label, checked, setter]) => <label key={label} className="flex items-center gap-3 text-sm"><Checkbox checked={checked} onCheckedChange={(v) => setter(v === true)} />{label}</label>)}
      </div>
      <p className="text-xs text-muted-foreground">Excel incluye un resumen por donante. El PDF agrupa con subtotales al elegir «Por donante». Los ganadores son opcionales; no se incluyen correos.</p>
      <p className="text-sm" aria-live="polite">{source.length} títulos · {source.reduce((n, p) => n + p.units, 0)} unidades{file ? " · Archivo listo" : ""}</p>
      {file ? <Button onClick={() => { void deliverPrizeFile(file, `premios-${slug}.${format}`).catch(() => toast.error("No se pudo descargar el archivo")); }}><Download className="mr-2 h-4 w-4" />Descargar {format === "xlsx" ? "Excel" : "PDF"}</Button> : <Button disabled={busy || !source.length} onClick={() => void generate()}>{busy ? "Generando archivo…" : "Generar archivo"}</Button>}
    </DialogContent>
  </Dialog>;
}
