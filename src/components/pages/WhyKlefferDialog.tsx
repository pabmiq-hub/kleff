import { useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import type { Locale } from "@/i18n/config";
import friendsArt from "@/assets/socios/porque-amistades.svg";
import gamesArt from "@/assets/socios/porque-juegos.svg";
import weekArt from "@/assets/socios/porque-semana.svg";
import worldArt from "@/assets/socios/porque-mundo.svg";

/** En el mismo orden que `blocks`. */
const ART = [friendsArt, gamesArt, weekArt, worldArt];

/** Panel "¿Por qué ser kleffer?": sube desde abajo en móvil y se centra en escritorio. */
const COPY: Record<
  Locale,
  {
    trigger: string;
    title: string;
    intro: string;
    blocks: { title: string; text: string }[];
    member: string;
    cta: string;
  }
> = {
  es: {
    trigger: "¿Por qué ser kleffer?",
    title: "¿Por qué ser kleffer?",
    intro: "Vienes por los juegos y te quedas por la gente.",
    blocks: [
      {
        title: "Haz amistades jugando",
        text: "Puedes venir sin grupo. Con Slow Friending Lúdico, pensado para conocer gente, rotas de mesa y rompes el hielo con juegos sociales.",
      },
      {
        title: "Tus favoritos y los que aún no conoces",
        text: "Repite ese juego que te encanta o deja que alguien te enseñe uno nuevo.",
      },
      {
        title: "Tu plan de después del trabajo",
        text: "Cada semana hay noche de juegos para desconectar con una partida y buena compañía.",
      },
      {
        title: "Una comunidad internacional que no para",
        text: "Personas de todo el mundo y actividades nuevas: torneos, noches de juegos temáticas y demostraciones de editoriales y autores.",
      },
    ],
    member: "Como kleffer, además, ayudas a decidir la ludoteca y tienes acceso prioritario.",
    cta: "Quiero ser kleffer",
  },
  ca: {
    trigger: "Per què ser kleffer?",
    title: "Per què ser kleffer?",
    intro: "Vens pels jocs i et quedes per la gent.",
    blocks: [
      {
        title: "Fes amistats jugant",
        text: "Pots venir sense colla. Amb Slow Friending Lúdic, pensat per conèixer gent, canvies de taula i trenques el gel amb jocs socials.",
      },
      {
        title: "Els teus preferits i els que encara no coneixes",
        text: "Repeteix aquell joc que t'encanta o deixa que algú te n'ensenyi un de nou.",
      },
      {
        title: "El teu pla després de la feina",
        text: "Cada setmana hi ha nit de jocs per desconnectar amb una partida i bona companyia.",
      },
      {
        title: "Una comunitat internacional que no para",
        text: "Persones de tot el món i activitats noves: tornejos, nits de jocs temàtiques i demostracions d'editorials i autors.",
      },
    ],
    member: "Com a kleffer, a més, ajudes a decidir la ludoteca i tens accés prioritari.",
    cta: "Vull ser kleffer",
  },
  en: {
    trigger: "Why become a kleffer?",
    title: "Why become a kleffer?",
    intro: "You come for the games and stay for the people.",
    blocks: [
      {
        title: "Make friends over games",
        text: "You can come on your own. Slow Friending is designed for meeting people: you switch tables and break the ice with social games.",
      },
      {
        title: "Your favourites and ones you don't know yet",
        text: "Play that game you love again, or let someone teach you a new one.",
      },
      {
        title: "Your after-work plan",
        text: "Every week there's a game night to unwind with good company.",
      },
      {
        title: "An international community that keeps moving",
        text: "People from all over the world and new activities: tournaments, themed game nights and demos by publishers and authors.",
      },
    ],
    member: "As a kleffer you also help shape the game library and get priority access.",
    cta: "I want to be a kleffer",
  },
};

export function WhyKlefferDialog({ locale, className }: { locale: Locale; className: string }) {
  const c = COPY[locale];
  const goToForm = useRef(false);
  return (
    <Dialog>
      <DialogTrigger className={className}>{c.trigger}</DialogTrigger>
      <DialogContent
        className="bottom-0 top-auto flex max-h-[88dvh] max-w-full translate-y-0 flex-col gap-0 overflow-hidden rounded-t-3xl bg-cream p-0 text-ink sm:max-w-lg md:bottom-auto md:top-[50%] md:translate-y-[-50%] md:rounded-3xl"
        onCloseAutoFocus={(e) => {
          if (!goToForm.current) return;
          goToForm.current = false;
          // Sin esto el foco vuelve al botón y la página no llega al formulario.
          e.preventDefault();
          document.getElementById("solicitar-alta")?.scrollIntoView({ behavior: "smooth" });
        }}
      >
        <div className="overflow-y-auto px-5 pb-4 pt-6 sm:px-7">
          <DialogTitle className="pr-6 font-display text-3xl font-black">{c.title}</DialogTitle>
          <DialogDescription className="mt-2 text-base font-semibold text-ink">
            {c.intro}
          </DialogDescription>
          <ul className="mt-5 space-y-4">
            {c.blocks.map((b, i) => (
              <li
                key={b.title}
                className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-start gap-x-3"
              >
                <img src={ART[i]} alt="" width={56} height={56} className="h-14 w-14" />
                <div>
                  <h3 className="font-display text-lg font-bold leading-snug">{b.title}</h3>
                  <p className="text-[0.95rem] leading-relaxed">{b.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-[0.95rem] font-bold leading-relaxed">{c.member}</p>
        </div>
        <div className="border-t border-coral/30 p-4 sm:px-7">
          <DialogClose
            onClick={() => {
              goToForm.current = true;
            }}
            className="min-h-12 w-full rounded-2xl bg-coral px-5 font-display font-bold text-ink"
          >
            {c.cta}
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
