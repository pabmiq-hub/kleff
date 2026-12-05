import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, Clock, Dices, MapPin } from "lucide-react";
import type { HubEvent } from "@/lib/kon-guide.functions";
import { GAMES_PATHS, type GuideLang } from "@/konektum/lib/eventGames";
import { formatEventDay, guideCopy } from "@/components/pages/slowFriendingGuideCopy";
import { useI18n } from "@/i18n/I18nProvider";

/** Upcoming events with a sign-up button; shared by the guide and the games page. */
export function UpcomingEvents({ events, lang }: { events: HubEvent[]; lang: GuideLang }) {
  const c = guideCopy[lang].events;
  const { href } = useI18n();

  return (
    <section className="py-14 md:py-20 bg-cream-deep/40 border-y-2 border-ink/10" id="eventos">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl sm:text-4xl font-display font-semibold leading-tight">{c.title}</h2>
        <p className="mt-2 text-base sm:text-lg text-foreground/70">{c.subtitle}</p>

        {events.length === 0 ? (
          <div className="mt-8 rounded-3xl border-2 border-dashed border-ink/30 bg-card p-6 sm:p-8">
            <p className="text-base text-foreground/80">{c.empty}</p>
            <Link
              to={href("/slowfriending")}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border-2 border-ink bg-card px-5 py-3 text-sm font-bold shadow-tactile-sm hover:bg-cream-deep transition-colors"
            >
              {c.emptyCta} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <ul className="mt-8 grid gap-4 md:grid-cols-2">
            {events.map((e) => (
              <li key={e.ref} className="flex flex-col rounded-3xl border-2 border-ink bg-card p-5 sm:p-6 shadow-tactile">
                <h3 className="text-xl font-display font-semibold leading-snug break-words">{e.name}</h3>
                <dl className="mt-4 space-y-2 text-sm text-foreground/80">
                  <div className="flex items-start gap-2">
                    <CalendarDays className="h-4 w-4 mt-0.5 shrink-0 text-coral-deep" aria-hidden />
                    <dd className="first-letter:uppercase">{formatEventDay(e.date, lang)}</dd>
                  </div>
                  {e.time && (
                    <div className="flex items-start gap-2">
                      <Clock className="h-4 w-4 mt-0.5 shrink-0 text-coral-deep" aria-hidden />
                      <dd>{e.time}</dd>
                    </div>
                  )}
                  {e.location && (
                    <div className="flex items-start gap-2">
                      <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-coral-deep" aria-hidden />
                      <dd className="break-words">{e.location}</dd>
                    </div>
                  )}
                </dl>
                <div className="mt-auto flex flex-wrap gap-3 pt-5">
                  <a
                    href={e.joinPath}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-coral text-cream border-2 border-ink px-5 py-2.5 text-sm font-bold shadow-tactile-sm hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all"
                  >
                    {c.signUp} <ArrowRight className="h-4 w-4" />
                  </a>
                  {e.hasGames && (
                    <Link
                      to={GAMES_PATHS[lang]}
                      search={{ evento: e.ref } as never}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-ink bg-card px-5 py-2.5 text-sm font-bold hover:bg-cream-deep transition-colors"
                    >
                      <Dices className="h-4 w-4" /> {c.seeGames}
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
