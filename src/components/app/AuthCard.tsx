import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

/** Marco común de las pantallas de acceso y contraseña. */
export function AuthCard({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-cream-deep px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="block text-center mb-8">
          <span className="font-display font-bold text-3xl tracking-tight text-foreground">KLEFF</span>
          <p className="text-sm text-muted-foreground mt-1">Zona privada de socios</p>
        </Link>
        <div className="bg-card rounded-2xl border-2 border-ink shadow-tactile p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold mb-1">{title}</h1>
          <p className="text-sm text-muted-foreground mb-6">{intro}</p>
          {children}
        </div>
        <div className="text-center mt-6">
          <Link to="/login" className="text-sm text-muted-foreground hover:text-foreground">
            ← Volver a acceder
          </Link>
        </div>
      </div>
    </div>
  );
}
