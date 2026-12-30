import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { getRentalSettings } from "@/lib/rental.functions";
import { acceptRentalTerms } from "@/lib/member-area.functions";
import { RENTAL_TERMS_VERSION } from "@/lib/member-area";
import { useMemberArea } from "@/components/app/MemberAreaProvider";
import { useAppLocale } from "@/i18n/app-i18n";
import { memberAreaDict, type RentalRules } from "@/i18n/app/memberArea";
import { rentalsDict, localeToIntl } from "@/i18n/app/rentals";

/** Condiciones del alquiler con su aceptación; solo se monta dentro de la zona de socios. */
export function RentalTerms() {
  const { area, patch } = useMemberArea();
  const { locale } = useAppLocale();
  const t = memberAreaDict[locale].terms;
  const settingsFn = useServerFn(getRentalSettings);
  const acceptFn = useServerFn(acceptRentalTerms);
  const [rules, setRules] = useState<RentalRules | null>(null);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void settingsFn()
      .then(({ settings }) => {
        if (cancelled) return;
        setRules({
          weekday: rentalsDict[locale].weekdays[settings.game_night_weekday] ?? "—",
          cooldownWeeks: settings.cooldown_weeks,
          monthlyQuota: settings.monthly_quota,
          blockIfOverdue: settings.block_if_overdue,
        });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [settingsFn, locale]);

  const accept = async () => {
    setSaving(true);
    try {
      const res = await acceptFn({ data: { version: RENTAL_TERMS_VERSION } });
      patch({ rentalTermsAccepted: true, rentalTermsAcceptedAt: res.acceptedAt });
      toast.success(t.acceptedToast);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.error);
    } finally {
      setSaving(false);
    }
  };

  if (!rules || !area) {
    return <p className="text-muted-foreground">{rentalsDict[locale].catalog.loading}</p>;
  }

  return (
    <article className="bg-card border-2 border-ink rounded-2xl p-5 md:p-8 space-y-6 max-w-3xl">
      <header>
        <h2 className="font-display text-2xl font-bold">{t.title}</h2>
        <p className="mt-2 text-sm text-ink/80">{t.intro}</p>
      </header>

      {t.sections(rules)
        .filter((s) => s.paragraphs.length > 0)
        .map((s) => (
          <section key={s.title}>
            <h3 className="font-display font-bold text-lg">{s.title}</h3>
            {s.paragraphs.map((p) => (
              <p key={p} className="mt-1.5 text-sm text-ink/80">
                {p}
              </p>
            ))}
          </section>
        ))}

      <footer className="border-t border-ink/15 pt-5">
        {area.rentalTermsAccepted ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" aria-hidden="true" />
              {t.acceptedOn(
                area.rentalTermsAcceptedAt
                  ? new Date(area.rentalTermsAcceptedAt).toLocaleDateString(localeToIntl(locale), {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : "—",
              )}
            </p>
            <Button asChild variant="outline">
              <Link to="/app/rentals">{t.goCatalog}</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <label className="flex items-start gap-3 text-sm font-medium cursor-pointer">
              <Checkbox
                checked={checked}
                onCheckedChange={(v) => setChecked(v === true)}
                className="mt-0.5"
              />
              <span>{t.checkbox}</span>
            </label>
            <Button type="button" disabled={!checked || saving} onClick={accept}>
              {saving ? t.accepting : t.accept}
            </Button>
          </div>
        )}
      </footer>
    </article>
  );
}
