import { NO_DONOR, prizeExportData, type CatalogPrize, type ExportWinner, type PrizeExportOptions } from "./solidario-prize-catalog";

export async function buildPrizeFile(prizes: readonly CatalogPrize[], options: PrizeExportOptions, winnerOf: (id: string) => ExportWinner | undefined, title: string, format: "xlsx" | "pdf"): Promise<Blob> {
  const data = prizeExportData(prizes, options, winnerOf);
  if (format === "xlsx") {
    const XLSX = await import("xlsx");
    const wb = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet([data.header, ...data.rows]);
    sheet["!cols"] = data.header.map((_, i) => ({ wch: i < 2 ? 38 : i === 5 ? 36 : 20 }));
    sheet["!autofilter"] = { ref: sheet["!ref"] ?? "A1:C1" };
    XLSX.utils.book_append_sheet(wb, sheet, "Premios");
    const summary = XLSX.utils.aoa_to_sheet([["Donante", "Juegos distintos", "Unidades"], ...data.donors.map((d) => [d.label, d.titles, d.units]), ["TOTAL", data.titles, data.units]]);
    const last = data.donors.length + 2;
    if (data.donors.length) {
      summary[`B${last}`] = { t: "n", f: `SUM(B2:B${last - 1})`, v: data.titles };
      summary[`C${last}`] = { t: "n", f: `SUM(C2:C${last - 1})`, v: data.units };
    }
    summary["!cols"] = [{ wch: 40 }, { wch: 20 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, summary, "Resumen por donante");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["Evento", title], ["Generado", new Date().toLocaleString("es-ES")], ["Contenido", "Listado administrativo. No publica resultados."], ["Donante sin nombre", NO_DONOR]]), "Información");
    return new Blob([XLSX.write(wb, { type: "array", bookType: "xlsx" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  }
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const pdf = new jsPDF({ orientation: data.header.length > 5 ? "landscape" : "portrait" });
  const width = pdf.internal.pageSize.getWidth();
  pdf.setFont("helvetica", "bold"); pdf.setFontSize(16); pdf.text("KLEFF · Premios solidarios", 14, 18);
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(11);
  const titleLines = pdf.splitTextToSize(title, width - 28);
  pdf.text(titleLines, 14, 26);
  const top = 28 + titleLines.length * 5;
  pdf.setFontSize(9); pdf.text(`${data.titles} juegos / premios · ${data.units} unidades · ${new Date().toLocaleDateString("es-ES")}`, 14, top);
  let y = top + 6;
  const table = (rows: (string | number)[][]) => {
    autoTable(pdf, { head: [data.header], body: rows, startY: y, margin: { top: 14, bottom: 18, left: 14, right: 14 }, styles: { font: "helvetica", fontSize: 9, cellPadding: 3, overflow: "linebreak" }, headStyles: { fillColor: [41, 48, 44] }, rowPageBreak: "avoid" });
    y = (pdf as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  };
  if (options.order === "donor") {
    for (const donor of data.donors) {
      if (y > pdf.internal.pageSize.getHeight() - 45) { pdf.addPage(); y = 18; }
      const lines = pdf.splitTextToSize(`${donor.label} · ${donor.titles} títulos · ${donor.units} unidades`, width - 28);
      pdf.setFont("helvetica", "bold"); pdf.setFontSize(10); pdf.text(lines, 14, y);
      y += lines.length * 5 + 3;
      table(data.rows.filter((r) => r[1] === donor.label));
    }
  } else table(data.rows);
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i); pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(90);
    pdf.text("Listado administrativo · KLEFF", 14, pdf.internal.pageSize.getHeight() - 9);
    pdf.text(`${i} / ${pages}`, width - 14, pdf.internal.pageSize.getHeight() - 9, { align: "right" });
  }
  return pdf.output("blob");
}

export async function deliverPrizeFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
    catch (e) { if ((e as DOMException).name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
