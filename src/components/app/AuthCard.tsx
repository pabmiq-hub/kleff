import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AppLanguageSwitcher } from "@/components/app/AppLanguageSwitcher";
import { useAppLocale } from "@/i18n/app-i18n";
import { authDict } from "@/i18n/app/auth";

/** Marco común de las pantallas de acceso y contraseña. */
export function AuthCard({
  title,
  intro,
  back = "login",
  children,
}: {
  title: string;
  intro: string;
  back?: "login" | "web";
  children: ReactNode;
}) {
  const { locale } = useAppLocale();
  const t = authDict[locale];
  return (
    <div className="min-h-screen flex items-center justify-center bg-cream-deep px-4 py-10">
      <div className="w-full max-w-md">
        <AppLanguageSwitcher className="mx-auto mb-6 w-fit" />
        <Link to="/" className="block text-center mb-8">
          <span className="font-display font-bold text-3xl tracking-tight text-foreground">KLEFF</span>
          <p className="text-sm text-muted-foreground mt-1">{t.area}</p>
        </Link>
        <div className="bg-card rounded-2xl border-2 border-ink shadow-tactile p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold mb-1">{title}</h1>
          <p className="text-sm text-muted-foreground mb-6">{intro}</p>
          {children}
        </div>
        <div className="text-center mt-6">
          <Link to={back === "web" ? "/" : "/login"} className="text-sm text-muted-foreground hover:text-foreground">
            ← {back === "web" ? t.backWeb : t.backLogin}
          </Link>
        </div>
      </div>
    </div>
  );
}
