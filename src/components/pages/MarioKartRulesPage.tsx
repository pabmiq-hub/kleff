import { Flag, Maximize2, Medal, RotateCcw, Trophy, ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import rulesImage from "@/assets/mario-kart-rules.webp.asset.json";

const rules = [
  {
    title: "Formato de rondas", icon: Flag, label: "La salida",
    points: ["Partidas de 4 participantes por grupo.", "Cada ronda consiste en una copa completa a 100cc.", "Personajes y copa elegidos de forma aleatoria."],
  },
  {
    title: "Clasificación directa", icon: Trophy, label: "Sigue en carrera",
    points: ["Los 2 participantes con mejor puntuación total de la copa pasan directamente a la siguiente ronda.", "En las rondas sucesivas se clasifican las 2 mejores puntuaciones de cada copa hasta llegar a la Gran Final."],
  },
  {
    title: "Repesca y desempates", icon: RotateCcw, label: "Una segunda oportunidad",
    points: ["Los 4 mejores puntajes entre los no clasificados jugarán una partida de repesca.", "Si hay empate de puntuación, se compara primero la mejor posición en la clasificación general y después la mejor posición en las carreras individuales de la copa."],
  },
  {
    title: "Eliminación", icon: Medal, label: "La meta",
    points: ["El resto de participantes quedan eliminados del torneo.", "¡Máxima concentración en cada curva y carrera!"],
  },
];

export function MarioKartRulesPage() {
  return (
    <SiteLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
        <Link to="/torneos" className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" /> Todos los torneos
        </Link>
        <header className="mt-8 mb-10 max-w-3xl">
          <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
            <Flag className="size-4 text-coral-deep" aria-hidden="true" /> KLEFF · Competición lúdica
          </p>
          <h1 className="font-display text-4xl leading-tight sm:text-6xl">Reglas Torneo <span className="text-coral-deep">Mario Kart</span></h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">Cuatro pilotos, una copa y todo por decidir. Consulta la mecánica del torneo y prepárate para la salida.</p>
          <div className="mt-6 flex flex-wrap gap-2 text-sm font-semibold">
            {["4 participantes por grupo", "Copa completa · 100cc", "Personajes y copa aleatorios"].map((text) => <span key={text} className="rounded-full border border-border bg-card px-4 py-2">{text}</span>)}
          </div>
        </header>

        <figure className="overflow-hidden rounded-2xl border border-border bg-card shadow-lg">
          <img src={rulesImage.url} alt="Infografía de la mecánica del torneo de Mario Kart: formato de rondas, clasificación directa, repesca y desempates y eliminación." width={1176} height={832} fetchPriority="high" className="h-auto w-full" />
          <figcaption className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
            <p className="text-sm text-muted-foreground">El reglamento, de un vistazo.</p>
            <Dialog>
              <DialogTrigger asChild><Button variant="outline" className="gap-2"><Maximize2 className="size-4" aria-hidden="true" /> Ver en grande</Button></DialogTrigger>
              <DialogContent className="w-[calc(100vw_-_2rem)] max-w-6xl rounded-xl p-4 sm:p-6">
                <DialogTitle>Reglamento del Torneo de Mario Kart</DialogTitle>
                <DialogDescription>Desliza horizontalmente para leer la imagen ampliada en el móvil.</DialogDescription>
                <div className="max-h-[75vh] overflow-auto rounded-lg border border-border" tabIndex={0} role="region" aria-label="Imagen ampliada del reglamento">
                  <img src={rulesImage.url} alt="Reglamento completo del Torneo de Mario Kart" width={1176} height={832} className="h-auto w-full min-w-[1000px]" />
                </div>
              </DialogContent>
            </Dialog>
          </figcaption>
        </figure>

        <section className="mt-16" aria-labelledby="rules-heading">
          <div className="mb-8 border-b border-border pb-5">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">Del primer circuito a la final</p>
            <h2 id="rules-heading" className="font-display text-3xl sm:text-4xl">Cómo se juega el torneo</h2>
            <p className="mt-3 text-muted-foreground">Las mismas reglas de la imagen, para leerlas cómodamente en cualquier pantalla.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            {rules.map(({ title, icon: Icon, label, points }, index) => (
              <article key={title} className="rounded-2xl border border-border bg-card p-6 sm:p-8">
                <div className="mb-5 flex items-center justify-between">
                  <Icon className="size-6 text-coral-deep" aria-hidden="true" />
                  <span className="font-display text-3xl text-muted-foreground" aria-hidden="true">0{index + 1}</span>
                </div>
                <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">{label}</p>
                <h3 className="font-display text-2xl">{title}</h3>
                <ul className="mt-4 list-disc space-y-3 pl-5 text-base leading-relaxed marker:text-coral-deep">
                  {points.map((point) => <li key={point}>{point}</li>)}
                </ul>
              </article>
            ))}
          </div>
        </section>
        <div className="mt-10 rounded-2xl bg-secondary px-6 py-8 text-center">
          <Flag className="mx-auto mb-3 size-6 text-coral-deep" aria-hidden="true" />
          <p className="font-display text-2xl sm:text-3xl">¡Que gane el mejor piloto!</p>
          <p className="mt-2 text-muted-foreground">Torneo Mario Kart · KLEFF</p>
        </div>
      </div>
    </SiteLayout>
  );
}