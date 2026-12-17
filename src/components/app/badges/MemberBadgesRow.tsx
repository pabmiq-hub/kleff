import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getMemberBadges } from "@/lib/badges.functions";
import { badgeDescription, badgeName, TIER_LABELS, TIER_RING, type UserBadge } from "@/lib/badges";
import { BadgeGlyph } from "./BadgeIcon";
import { useAppLocale } from "@/i18n/app-i18n";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const TEXT = {
  es: { title: "Insignias", tier: "Rango", unlocked: "Conseguida el", dateLocale: "es-ES" },
  ca: { title: "Insígnies", tier: "Rang", unlocked: "Aconseguida el", dateLocale: "ca-ES" },
  en: { title: "Badges", tier: "Tier", unlocked: "Earned on", dateLocale: "en-GB" },
} as const;

/** One badge: opens its card on hover (mouse) or on tap / keyboard. */
function BadgeWithCard({ item }: { item: UserBadge }) {
  const { locale } = useAppLocale();
  const t = TEXT[locale as keyof typeof TEXT] ?? TEXT.es;
  const [open, setOpen] = useState(false);
  const hovering = useRef(false);
  const name = badgeName(item.badge, locale);
  const description = badgeDescription(item.badge, locale);
  const ring = item.tier ? TIER_RING[item.tier] : "ring-coral/50";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${name}${item.tier ? ` · ${TIER_LABELS[item.tier][locale]}` : ""}`}
          className="rounded-2xl transition-transform hover:-translate-y-0.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-coral"
          onPointerEnter={(e) => {
            if (e.pointerType !== "mouse") return;
            hovering.current = true;
            setOpen(true);
          }}
          onPointerLeave={(e) => {
            if (e.pointerType !== "mouse") return;
            hovering.current = false;
            setOpen(false);
          }}
          onClick={(e) => {
            // With a mouse the card is already open from hovering: a click must not close it.
            if (hovering.current) {
              e.preventDefault();
              setOpen(true);
            }
          }}
        >
          <BadgeGlyph icon={item.badge.icon} unlocked size="sm" tierRing={ring} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        collisionPadding={12}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-64 rounded-2xl border-2 border-ink bg-card p-4 shadow-tactile-sm"
      >
        <div className="flex items-start gap-3">
          <BadgeGlyph icon={item.badge.icon} unlocked size="md" tierRing={ring} />
          <div className="min-w-0">
            <p className="font-display text-base font-bold leading-tight">{name}</p>
            {item.tier && (
              <p className="mt-0.5 text-xs font-semibold text-coral-deep">
                {t.tier} {TIER_LABELS[item.tier][locale]}
              </p>
            )}
          </div>
        </div>
        {description && <p className="mt-3 text-sm text-ink/75">{description}</p>}
        {item.unlockedAt && (
          <p className="mt-2 text-xs text-ink/50">
            {t.unlocked}{" "}
            {new Date(item.unlockedAt).toLocaleDateString(t.dateLocale, {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Unlocked badges of another member, shown in their community profile. */
export function MemberBadgesRow({ userId }: { userId: string }) {
  const fn = useServerFn(getMemberBadges);
  const { locale } = useAppLocale();
  const [items, setItems] = useState<UserBadge[]>([]);

  useEffect(() => {
    let cancelled = false;
    setItems([]);
    void fn({ data: { userId } })
      .then((r) => {
        if (!cancelled) setItems(r.badges as unknown as UserBadge[]);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [fn, userId]);

  if (!items.length) return null;

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">
        {(TEXT[locale as keyof typeof TEXT] ?? TEXT.es).title}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((b) => (
          <BadgeWithCard key={b.badge.id} item={b} />
        ))}
      </div>
    </div>
  );
}
