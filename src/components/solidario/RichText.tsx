// Pinta los textos del organizador de Solidario con su formato (negrita, cursiva, listas y enlaces).
import { Fragment, useRef } from "react";
import { applyRichFormat, richBlocks, type RichInline } from "@/lib/solidario-rich";
import { Textarea } from "@/components/ui/textarea";
import { Bold, Italic, List } from "lucide-react";

function Inline({ parts }: { parts: RichInline[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.kind === "bold" ? <strong key={i} className="font-semibold text-foreground">{p.value}</strong>
          : p.kind === "italic" ? <em key={i}>{p.value}</em>
            : p.kind === "link" ? <a key={i} href={p.value} target="_blank" rel="noopener noreferrer" className="break-words underline underline-offset-2">{p.value}</a>
              : <Fragment key={i}>{p.value}</Fragment>)}
    </>
  );
}

export function RichText({ text, className = "" }: { text: string | null | undefined; className?: string }) {
  const blocks = richBlocks(text);
  if (!blocks.length) return null;
  return (
    <div className={`space-y-2 ${className}`}>
      {blocks.map((b, i) =>
        b.kind === "p" ? (
          <p key={i}>{b.lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}<Inline parts={l} /></Fragment>)}</p>
        ) : b.kind === "ul" ? (
          <ul key={i} className="list-disc space-y-1 pl-5 marker:text-primary">{b.items.map((it, j) => <li key={j}><Inline parts={it} /></li>)}</ul>
        ) : (
          <ol key={i} className="list-decimal space-y-1 pl-5 marker:text-primary">{b.items.map((it, j) => <li key={j}><Inline parts={it} /></li>)}</ol>
        ))}
    </div>
  );
}

const TOOLS = [["bold", "Negrita", Bold], ["italic", "Cursiva", Italic], ["list", "Lista con viñetas", List]] as const;

/** Cuadro de texto del panel con botones de formato y vista previa de cómo se verá en la página. */
export function RichTextarea({ value, onChange, rows = 4, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const apply = (format: (typeof TOOLS)[number][0]) => {
    const el = ref.current;
    if (!el) return;
    const r = applyRichFormat(value, el.selectionStart, el.selectionEnd, format);
    onChange(r.text);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(r.start, r.end); });
  };
  return (
    <div className="space-y-1.5">
      <div className="flex gap-1">
        {TOOLS.map(([format, label, Icon]) => (
          <button key={format} type="button" title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={() => apply(format)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border bg-background text-muted-foreground hover:bg-muted hover:text-foreground">
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>
      <Textarea ref={ref} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {/[*•]|^\s*(-|\d+[.)])\s/m.test(value) && (
        <div className="rounded-md border border-dashed bg-muted/40 p-3 text-sm">
          <div className="mb-1 text-xs uppercase tracking-wide text-muted-foreground">Así se verá</div>
          <RichText text={value} />
        </div>
      )}
    </div>
  );
}
