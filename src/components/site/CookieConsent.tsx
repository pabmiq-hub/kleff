import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useI18n } from "@/i18n/I18nProvider";
import { needsAnswer, onConsentChange, readChoice, saveChoices, type Purpose } from "@/lib/consent";

const OPEN_EVENT = "kleff:open-cookie-settings";
const PURPOSES: Purpose[] = ["analytics", "advertising"];

export function openCookieSettings() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_EVENT));
}

const COPY = {
  es: {
    banner: "Usamos cookies y almacenamiento necesarios para que la web funcione y recuerde tus preferencias. Contamos las visitas sin identificarte. Si aceptas, también medimos los clics en botones y enlaces. Nos ayuda a mejorar la web.",
    accept: "Aceptar todas",
    reject: "Rechazar",
    configure: "Configurar",
    more: "Más información",
    title: "Preferencias de cookies",
    desc: "Elige qué cookies quieres permitir. Puedes cambiar esta configuración en cualquier momento desde el pie de página.",
    necessaryTitle: "Estrictamente necesarias",
    necessaryDesc: "Imprescindibles para que la web funcione (sesión, seguridad, recordar tus preferencias).",
    analyticsTitle: "Analíticas",
    analyticsDesc: "Contamos las visitas sin identificarte. Si la activas, también medimos los clics en botones y enlaces. Proporcionada por Lovable.",
    marketingTitle: "Marketing",
    marketingDesc: "Ahora mismo no usamos herramientas de publicidad. Si las incorporamos, solo se activarán si lo has aceptado aquí.",
    save: "Guardar preferencias",
    acceptAll: "Aceptar todas",
    rejectAll: "Rechazar todas",
    always: "Siempre activas",
    gpc: "Tu navegador envía una señal de privacidad (GPC), así que estas opciones permanecen desactivadas.",
    policyHref: "/cookies",
  },
  en: {
    banner: "We use cookies and storage needed for the site to work and remember your preferences. We count visits without identifying you. If you accept, we also measure clicks on buttons and links. This helps us improve the site.",
    accept: "Accept all",
    reject: "Reject",
    configure: "Configure",
    more: "Learn more",
    title: "Cookie preferences",
    desc: "Choose which cookies you allow. You can change this at any time from the footer.",
    necessaryTitle: "Strictly necessary",
    necessaryDesc: "Required for the site to work (session, security, remembering your preferences).",
    analyticsTitle: "Analytics",
    analyticsDesc: "We count visits without identifying you. If you switch this on, we also measure clicks on buttons and links. Provided by Lovable.",
    marketingTitle: "Marketing",
    marketingDesc: "We don't use any advertising tools right now. If we add them, they will only run if you have accepted here.",
    save: "Save preferences",
    acceptAll: "Accept all",
    rejectAll: "Reject all",
    always: "Always active",
    gpc: "Your browser sends a privacy signal (GPC), so these options stay switched off.",
    policyHref: "/cookies",
  },
  ca: {
    banner: "Fem servir galetes i emmagatzematge necessaris perquè la web funcioni i recordi les teves preferències. Comptem les visites sense identificar-te. Si ho acceptes, també mesurem els clics en botons i enllaços. Ens ajuda a millorar la web.",
    accept: "Acceptar-les totes",
    reject: "Rebutjar",
    configure: "Configurar",
    more: "Més informació",
    title: "Preferències de galetes",
    desc: "Tria quines galetes vols permetre. Pots canviar aquesta configuració en qualsevol moment des del peu.",
    necessaryTitle: "Estrictament necessàries",
    necessaryDesc: "Imprescindibles perquè la web funcioni (sessió, seguretat, recordar preferències).",
    analyticsTitle: "Analítiques",
    analyticsDesc: "Comptem les visites sense identificar-te. Si l'actives, també mesurem els clics en botons i enllaços. Proporcionada per Lovable.",
    marketingTitle: "Màrqueting",
    marketingDesc: "Ara mateix no fem servir eines de publicitat. Si n'incorporem, només s'activaran si ho has acceptat aquí.",
    save: "Desar preferències",
    acceptAll: "Acceptar-les totes",
    rejectAll: "Rebutjar-les totes",
    always: "Sempre actives",
    gpc: "El teu navegador envia un senyal de privadesa (GPC), així que aquestes opcions es mantenen desactivades.",
    policyHref: "/cookies",
  },
};

export function CookieConsent() {
  const { locale, href } = useI18n();
  const t = COPY[locale] ?? COPY.es;

  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false); // dialog open
  const [bannerVisible, setBannerVisible] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  const [gpc, setGpc] = useState(false);

  useEffect(() => {
    setMounted(true);
    const sync = () => {
      setAnalytics(readChoice("analytics") === "granted");
      setMarketing(readChoice("advertising") === "granted");
    };
    sync();
    setGpc((navigator as unknown as { globalPrivacyControl?: boolean }).globalPrivacyControl === true);
    let cancelled = false;
    void needsAnswer(PURPOSES).then((needed) => {
      if (!cancelled) setBannerVisible(needed);
    });
    const onOpen = () => {
      sync();
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, onOpen);
    // Follows a choice made in another tab.
    const off = onConsentChange(sync);
    return () => {
      cancelled = true;
      window.removeEventListener(OPEN_EVENT, onOpen);
      off();
    };
  }, []);

  // Reject sends "denied" to the visit statistics, which then stop recording clicks.
  function save(consent: { analytics: boolean; marketing: boolean }) {
    saveChoices({
      analytics: consent.analytics ? "granted" : "denied",
      advertising: consent.marketing ? "granted" : "denied",
    });
    setBannerVisible(false);
    setOpen(false);
  }

  if (!mounted) return null;

  return (
    <>
      {bannerVisible && !open && (
        <div
          role="dialog"
          aria-live="polite"
          aria-label={t.title}
          className="fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:max-w-md"
        >
          <div className="rounded-2xl border border-border/70 bg-card/95 backdrop-blur p-5 shadow-2xl">
            <p className="text-sm text-foreground/85 leading-relaxed">
              {t.banner}{" "}
              <Link to={href(t.policyHref)} className="text-coral-deep underline underline-offset-2 hover:no-underline">
                {t.more}
              </Link>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => save({ analytics: true, marketing: true })}
                className="rounded-full bg-coral px-4 py-2 text-xs font-semibold text-primary-foreground shadow-glow hover:shadow-warm transition-all"
              >
                {t.accept}
              </button>
              <button
                type="button"
                onClick={() => save({ analytics: false, marketing: false })}
                className="rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                {t.reject}
              </button>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                {t.configure}
              </button>
            </div>
          </div>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-foreground/60 backdrop-blur-sm p-3 sm:p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.title}
            className="w-full max-w-lg rounded-2xl bg-card shadow-2xl border border-border/70 overflow-hidden"
          >
            <div className="p-6 border-b border-border/60">
              <h2 className="text-xl font-display font-semibold text-foreground">{t.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{t.desc}</p>
            </div>
            <div className="max-h-[55vh] overflow-y-auto p-6 space-y-4">
              <CategoryRow
                title={t.necessaryTitle}
                desc={t.necessaryDesc}
                checked
                disabled
                badge={t.always}
                onChange={() => undefined}
              />
              <CategoryRow
                title={t.analyticsTitle}
                desc={t.analyticsDesc}
                checked={analytics && !gpc}
                disabled={gpc}
                off={gpc}
                onChange={setAnalytics}
              />
              <CategoryRow
                title={t.marketingTitle}
                desc={t.marketingDesc}
                checked={marketing && !gpc}
                disabled={gpc}
                off={gpc}
                onChange={setMarketing}
              />
              {gpc && <p className="text-xs text-muted-foreground leading-relaxed">{t.gpc}</p>}
            </div>
            <div className="p-6 border-t border-border/60 flex flex-wrap gap-2 justify-end bg-muted/30">
              <button
                type="button"
                onClick={() => save({ analytics: false, marketing: false })}
                className="rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                {t.rejectAll}
              </button>
              <button
                type="button"
                onClick={() => save({ analytics: analytics && !gpc, marketing: marketing && !gpc })}
                className="rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
              >
                {t.save}
              </button>
              <button
                type="button"
                onClick={() => save({ analytics: true, marketing: true })}
                className="rounded-full bg-coral px-4 py-2 text-xs font-semibold text-primary-foreground shadow-glow hover:shadow-warm transition-all"
              >
                {t.acceptAll}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function CategoryRow({
  title,
  desc,
  checked,
  disabled,
  off,
  badge,
  onChange,
}: {
  title: string;
  desc: string;
  checked: boolean;
  disabled?: boolean;
  off?: boolean;
  badge?: string;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-start gap-4 rounded-xl border border-border/60 p-4">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          {badge && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{desc}</p>
      </div>
      <label className="inline-flex items-center cursor-pointer select-none mt-1">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span
          className={`relative h-6 w-11 rounded-full transition-colors ${
            off ? "bg-muted-foreground/20 cursor-not-allowed" : disabled ? "bg-coral/50 cursor-not-allowed" : checked ? "bg-coral" : "bg-muted-foreground/30"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
              checked ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </span>
      </label>
    </div>
  );
}
