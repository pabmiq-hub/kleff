import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { IdCard, Dices, CalendarHeart, UserPen, MessageCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { completeMemberOnboarding } from "@/lib/member-area.functions";
import { useMemberArea } from "@/components/app/MemberAreaProvider";
import { useAppLocale } from "@/i18n/app-i18n";
import { memberAreaDict } from "@/i18n/app/memberArea";
import { useRentalsEnabled } from "@/components/app/useRentalsEnabled";
import { withSoon } from "@/i18n/rentals-soon";

const ICONS = [IdCard, Dices, CalendarHeart, UserPen] as const;

/** Guía de primeros pasos: se abre sola la primera vez y se puede reabrir desde el inicio. */
export function MemberOnboarding() {
  const { area, patch, guideOpen, setGuideOpen } = useMemberArea();
  const { locale } = useAppLocale();
  const t = memberAreaDict[locale].guide;
  const doneFn = useServerFn(completeMemberOnboarding);
  const [step, setStep] = useState(0);
  const rentalsOff = useRentalsEnabled() === false;

  const total = t.steps.length;
  const current = t.steps[step] ?? t.steps[0];
  const Icon = ICONS[step] ?? IdCard;
  const last = step === total - 1;

  const close = () => {
    setGuideOpen(false);
    setStep(0);
    if (area && !area.onboarded) {
      patch({ onboarded: true });
      // Si falla, la guía volverá a abrirse en la próxima visita.
      void doneFn({ data: undefined as never }).catch(() => undefined);
    }
  };

  return (
    <Dialog open={guideOpen} onOpenChange={(open) => (open ? setGuideOpen(true) : close())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{t.title}</DialogTitle>
          <DialogDescription>{t.stepOf(step + 1, total)}</DialogDescription>
        </DialogHeader>

        <div className="rounded-2xl border-2 border-ink bg-cream-deep p-5" aria-live="polite">
          <div className="h-12 w-12 rounded-xl bg-coral text-cream flex items-center justify-center mb-3">
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="font-display text-xl font-bold">{withSoon(current.title, locale, rentalsOff && ICONS[step] === Dices)}</h3>
          <p className="mt-2 text-sm text-ink/80">{current.text}</p>
        </div>

        {last && area?.whatsappUrl && (
          <a
            href={area.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl border-2 border-ink/20 hover:border-ink bg-card p-4 transition-colors"
          >
            <MessageCircle className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block font-semibold text-sm">{t.whatsappTitle}</span>
              <span className="block text-xs text-muted-foreground">{t.whatsappText}</span>
            </span>
          </a>
        )}

        <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
          {t.steps.map((s, i) => (
            <span key={s.title} className={`h-1.5 rounded-full ${i === step ? "w-6 bg-coral" : "w-1.5 bg-ink/20"}`} />
          ))}
        </div>

        <div className="flex items-center justify-between gap-2">
          {step === 0 ? (
            <Button type="button" variant="ghost" onClick={close}>
              {t.skip}
            </Button>
          ) : (
            <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))}>
              {t.back}
            </Button>
          )}
          {last ? (
            <Button type="button" onClick={close}>
              {t.finish}
            </Button>
          ) : (
            <Button type="button" onClick={() => setStep((s) => Math.min(total - 1, s + 1))}>
              {t.next}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
