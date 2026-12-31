import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { getMyDuesNotice } from "@/lib/dues.functions";
import { useAppLocale } from "@/i18n/app-i18n";

const COPY = {
  es: {
    title: "Tu cuota de socio está pendiente",
    body: (amount: number) => `Haz una transferencia de ${amount} € con estos datos.`,
    iban: "Número de cuenta (IBAN)",
    holder: "Titular",
    concept: "Concepto",
    note: "Si ya la has pagado, no tienes que hacer nada: el aviso desaparecerá cuando registremos el pago.",
    copy: "Copiar",
    copied: "Copiado",
  },
  ca: {
    title: "Tens la quota de soci pendent",
    body: (amount: number) => `Fes una transferència de ${amount} € amb aquestes dades.`,
    iban: "Número de compte (IBAN)",
    holder: "Titular",
    concept: "Concepte",
    note: "Si ja l'has pagada, no cal que facis res: l'avís desapareixerà quan registrem el pagament.",
    copy: "Copiar",
    copied: "Copiat",
  },
  en: {
    title: "Your membership fee is pending",
    body: (amount: number) => `Please make a bank transfer of €${amount} with these details.`,
    iban: "Account number (IBAN)",
    holder: "Account holder",
    concept: "Payment reference",
    note: "If you've already paid, there's nothing to do: this notice will disappear once we record the payment.",
    copy: "Copy",
    copied: "Copied",
  },
};

type Notice = Awaited<ReturnType<typeof getMyDuesNotice>>;

export function DuesNoticeCard() {
  const fn = useServerFn(getMyDuesNotice);
  const { locale } = useAppLocale();
  const t = COPY[locale];
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    let cancelled = false;
    void fn({ data: undefined as never })
      .then((r) => {
        if (!cancelled) setNotice(r);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [fn]);

  if (!notice) return null;

  const copy = (value: string) =>
    void navigator.clipboard.writeText(value).then(() => toast.success(t.copied));

  const rows = [
    { label: t.iban, value: notice.iban, canCopy: true },
    { label: t.holder, value: `${notice.holder} (${notice.bank})`, canCopy: false },
    { label: t.concept, value: notice.concept, canCopy: true },
  ];

  return (
    <section className="rounded-2xl border-2 border-coral bg-card p-5 shadow-tactile-sm">
      <h2 className="font-display text-xl font-bold">{t.title}</h2>
      <p className="mt-1 text-sm">{t.body(notice.amount)}</p>
      <dl className="mt-3 divide-y divide-ink/10">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <dt className="text-xs text-ink/60">{row.label}</dt>
              <dd className="break-words font-semibold">{row.value}</dd>
            </div>
            {row.canCopy && (
              <button
                type="button"
                onClick={() => copy(row.value)}
                aria-label={`${t.copy}: ${row.label}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-ink/20 hover:bg-coral/10"
              >
                <Copy className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-ink/70">{t.note}</p>
    </section>
  );
}
