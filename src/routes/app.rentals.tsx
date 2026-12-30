import { createFileRoute, Outlet, Link, useRouterState } from "@tanstack/react-router";
import { useAppLocale } from "@/i18n/app-i18n";
import { rentalsDict } from "@/i18n/app/rentals";
import { memberAreaDict } from "@/i18n/app/memberArea";
import { useMemberArea } from "@/components/app/MemberAreaProvider";
import { useRentalsEnabled } from "@/components/app/useRentalsEnabled";
import { useAuth } from "@/auth/AuthProvider";
import { Dices } from "lucide-react";

const SOON = {
  es: { title: "Disponible próximamente", text: "Estamos preparando el alquiler de juegos para socios y socias. Te avisaremos cuando esté en marcha.", preview: "El alquiler está en standby: los socios ven «Próximamente». Tú ves el sistema porque eres super admin." },
  ca: { title: "Disponible properament", text: "Estem preparant el lloguer de jocs per a socis i sòcies. T'avisarem quan estigui en marxa.", preview: "El lloguer està en standby: els socis veuen «Properament». Tu veus el sistema perquè ets super admin." },
  en: { title: "Coming soon", text: "We're getting game rentals ready for members. We'll let you know when they're open.", preview: "Rentals are on standby: members see \u201cComing soon\u201d. You can see the system because you're a super admin." },
} as const;

export const Route = createFileRoute("/app/rentals")({
  component: RentalsLayout,
});

function RentalsLayout() {
  const { locale } = useAppLocale();
  const t = rentalsDict[locale];
  const terms = memberAreaDict[locale].terms;
  const { area } = useMemberArea();
  const enabled = useRentalsEnabled();
  const { isSuperAdmin } = useAuth();
  const soon = SOON[locale];
  const onTerms = useRouterState({ select: (s) => s.location.pathname.startsWith("/app/rentals/terms") });
  if (enabled === null) return null;
  if (!enabled && !isSuperAdmin) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-3xl font-bold">{t.title}</h1>
        <div className="rounded-2xl border-2 border-ink bg-card shadow-tactile-sm p-8 sm:p-12 text-center">
          <Dices className="mx-auto h-10 w-10 text-coral" aria-hidden="true" />
          <h2 className="mt-4 font-display text-2xl font-bold">{soon.title}</h2>
          <p className="mt-2 text-muted-foreground max-w-md mx-auto">{soon.text}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {!enabled && (
        <p role="status" className="rounded-xl border-2 border-dashed border-ink/40 px-4 py-3 text-sm font-semibold">
          {soon.preview}
        </p>
      )}
      <header>
        <h1 className="font-display text-3xl font-bold">{t.title}</h1>
        <p className="text-muted-foreground mt-1">{t.subtitle}</p>
      </header>
      <nav className="flex flex-wrap gap-1 border-b border-ink/15">
        <TabLink to="/app/rentals" exact label={t.tabs.catalog} />
        <TabLink to="/app/rentals/active" label={t.tabs.active} />
        <TabLink to="/app/rentals/requests" label={t.tabs.requests} />
        <TabLink to="/app/rentals/history" label={t.tabs.history} />
        <TabLink to="/app/rentals/terms" label={terms.tab} />
      </nav>
      {area && !area.rentalTermsAccepted && !onTerms && (
        <div className="rounded-2xl border-2 border-ink bg-primary-soft/40 p-4 sm:p-5 grid gap-3 sm:flex sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="font-display font-bold text-lg">{terms.bannerTitle}</p>
            <p className="text-sm text-ink/80">{terms.bannerText}</p>
          </div>
          <Link
            to="/app/rentals/terms"
            className="shrink-0 inline-flex items-center justify-center rounded-full border-2 border-ink bg-coral text-cream font-semibold text-sm px-4 py-2 hover:bg-coral-deep transition-colors"
          >
            {terms.bannerCta}
          </Link>
        </div>
      )}
      <Outlet />
    </div>
  );
}

function TabLink({ to, label, exact }: { to: string; label: string; exact?: boolean }) {
  return (
    <Link
      to={to}
      activeOptions={{ exact }}
      activeProps={{ className: "border-coral text-ink" }}
      className="px-4 py-2 text-sm font-semibold text-ink/60 border-b-2 border-transparent hover:text-ink hover:border-ink/30 -mb-px"
    >
      {label}
    </Link>
  );
}
