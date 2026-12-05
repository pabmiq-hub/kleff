import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, CalendarDays, Clock, Dices, ExternalLink, MapPin, StickyNote, Users } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useI18n } from "@/i18n/I18nProvider";
import { GAMES_PATHS, GUIDE_PATHS, guideLang } from "@/konektum/lib/eventGames";
import type { HubGame, SlowFriendingHub } from "@/lib/kon-guide.functions";
import { getLudoyaImageUrl } from "@/lib/ludoya-image";
import { UpcomingEvents } from "@/components/slowfriending/UpcomingEvents";
import { formatEventDay, guideCopy, type GuideCopy } from "./slowFriendingGuideCopy";

function players(g: HubGame): string | null {
  if (!g.minPlayers && !g.maxPlayers) return null;
  if (g.minPlayers && g.maxPlayers && g.minPlayers !== g.maxPlayers) return `${g.minPlayers}–${g.maxPlayers}`;
  return String(g.minPlayers ?? g.maxPlayers);
}

function GameCard({ g, c }: { g: HubGame; c: GuideCopy }) {
  const p = players(g);
  return (
    <li className="flex flex-col overflow-hidden rounded-3xl border-2 border-ink bg-card shadow-tactile-sm">
      <div className="relative aspect-[4/3] bg-cream-deep/60 flex items-center justify-center">
        {g.image ? (
          <img
            src={getLudoyaImageUrl(g.image)}
            alt={g.title}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-contain p-3"
          />
        ) : (
          <Dices className="h-10 w-10 text-ink/30" aria-hidden />
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg font-semibold leading-snug break-words">{g.title}</h3>
        <ul className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
          {p && (
            <li className="inline-flex items-center gap-1 rounded-full border border-ink/25 px-2.5 py-1">
              <Users className="h-3.5 w-3.5" aria-hidden /> {p} {c.games.players}
            </li>
          )}
          {g.minutes ? (
            <li className="inline-flex items-center gap-1 rounded-full border border-ink/25 px-2.5 py-1">
              <Clock className="h-3.5 w-3.5" aria-hidden /> {g.minutes} {c.games.minutes}
            </li>
          ) : null}
          {g.weight ? (
            <li className="inline-flex items-center rounded-full bg-primary-soft px-2.5 py-1">{c.games.weight(g.weight)}</li>
          ) : null}
        </ul>
        {g.url && (
          <a
            href={g.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-bold text-coral-deep underline-offset-4 hover:underline"
          >
            {c.games.rules} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        )}
      </div>
    </li>
  );
}

export function SlowFriendingGamesPage({ hub }: { hub: SlowFriendingHub }) {
  const { locale, href } = useI18n();
  const lang = guideLang(locale);
  const c = guideCopy[lang];
  const g = c.games;
  const cat = hub.catalog;
  const others = hub.withGames.filter((e) => e.ref !== cat?.event.ref);

  return (
    <SiteLayout>
      <section className="relative overflow-hidden bg-cream border-b-2 border-ink/10">
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div className="absolute -top-10 right-[4%] size-64 rounded-full bg-coral/25 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-12 md:pt-20 pb-10 md:pb-14">
          <span className="inline-flex items-center gap-2 rounded-full bg-coral text-cream border-2 border-ink px-4 py-1.5 text-xs font-bold uppercase tracking-widest shadow-tactile-sm">
            <Dices className="h-3.5 w-3.5" aria-hidden /> {g.eyebrow}
          </span>
          <h1 className="mt-5 text-4xl sm:text-5xl md:text-6xl font-display font-semibold leading-[1.02] tracking-tight text-balance">
            {g.title}
          </h1>
          <p className="mt-5 max-w-2xl text-lg sm:text-xl text-foreground/75 leading-relaxed">{g.intro}</p>
          <Link
            to={GUIDE_PATHS[lang]}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-ink bg-card px-5 text-sm font-bold shadow-tactile-sm transition-colors hover:bg-cream-deep"
          >
            <BookOpen className="h-4 w-4" /> {g.guideButton}
          </Link>
        </div>
      </section>

      <section className="py-10 md:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {cat ? (
            <>
              <div className="rounded-3xl border-2 border-ink bg-card p-5 sm:p-6 shadow-tactile">
                <p className="text-xs font-bold uppercase tracking-widest text-coral-deep">{g.forEvent}</p>
                <h2 className="mt-1 text-2xl sm:text-3xl font-display font-semibold leading-tight break-words">{cat.event.name}</h2>
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-foreground/80">
                  <li className="inline-flex items-center gap-2 first-letter:uppercase">
                    <CalendarDays className="h-4 w-4 text-coral-deep" aria-hidden /> {formatEventDay(cat.event.date, lang)}
                    {cat.event.time ? ` · ${cat.event.time}` : ""}
                  </li>
                  {cat.event.location && (
                    <li className="inline-flex items-start gap-2">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-coral-deep" aria-hidden /> {cat.event.location}
                    </li>
                  )}
                </ul>
                {cat.note && (
                  <div className="mt-4 flex items-start gap-3 rounded-2xl bg-primary-soft/60 p-4">
                    <StickyNote className="mt-0.5 h-5 w-5 shrink-0 text-coral-deep" aria-hidden />
                    <div className="min-w-0">
                      <p className="text-xs font-bold uppercase tracking-widest">{g.noteLabel}</p>
                      <p className="mt-1 whitespace-pre-line break-words leading-relaxed">{cat.note}</p>
                    </div>
                  </div>
                )}
              </div>

              <p className="mt-8 text-sm font-bold uppercase tracking-widest text-foreground/60">{g.count(cat.games.length)}</p>
              <ul className="mt-3 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
                {cat.games.map((game) => (
                  <GameCard key={game.id} g={game} c={c} />
                ))}
              </ul>
            </>
          ) : (
            <div className="rounded-3xl border-2 border-dashed border-ink/30 bg-card p-6 sm:p-10 text-center">
              <Dices className="mx-auto h-10 w-10 text-coral-deep" aria-hidden />
              <h2 className="mt-4 text-2xl font-display font-semibold">
                {hub.requestedMissing ? g.missingTitle : hub.withGames.length > 1 ? g.chooseEvent : g.emptyTitle}
              </h2>
              {(hub.requestedMissing || hub.withGames.length === 0) && (
                <p className="mt-2 text-foreground/70">{hub.requestedMissing ? g.missingText : g.emptyText}</p>
              )}
              <Link
                to={href("/ludoteca")}
                className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-ink bg-card px-5 text-sm font-bold transition-colors hover:bg-cream-deep"
              >
                {g.fullLibrary} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {others.length > 0 && (
            <div className="mt-10">
              <h2 className="text-xl font-display font-semibold">{cat ? g.otherEvents : g.chooseEvent}</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {others.map((e) => (
                  <li key={e.ref}>
                    <Link
                      to={GAMES_PATHS[lang]}
                      search={{ evento: e.ref } as never}
                      className="flex min-h-16 items-center justify-between gap-3 rounded-2xl border-2 border-ink/25 bg-card p-4 transition-colors hover:border-ink"
                    >
                      <span className="min-w-0">
                        <span className="block font-semibold break-words">{e.name}</span>
                        <span className="block text-sm text-foreground/70 first-letter:uppercase">{formatEventDay(e.date, lang)}</span>
                      </span>
                      <ArrowRight className="h-5 w-5 shrink-0" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <UpcomingEvents events={hub.upcoming} lang={lang} />
    </SiteLayout>
  );
}
