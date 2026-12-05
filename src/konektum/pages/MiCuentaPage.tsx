import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Camera, Heart, Loader2, LogOut, MapPin, Settings2, Shuffle, Sparkle, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AvatarEditor, avatarUri, randomAvatarConfig, type AvatarConfig } from "@/components/retos/AvatarEditor";
import { ACCOUNT_SESSION_STORAGE_KEY, type AccountEventStatus } from "@/konektum/lib/account";
import { requestKonProfileCode, verifyKonProfileCode } from "@/lib/kon-recovery.functions";
import { getKonAccount, saveKonAccountAvatar, type AccountEvent, type KonAccount } from "@/lib/kon-account.functions";

type Lang = "es" | "ca" | "en";

const COPY = {
  es: {
    title: "Mi cuenta",
    intro: "Escribe el correo con el que te apuntaste a algún evento y te enviamos un código para entrar. Sin contraseñas.",
    email: "Tu correo",
    send: "Enviar código",
    sent: "Si ese correo ya participó en algún evento, acabas de recibir un código de 6 cifras. Caduca en 15 minutos.",
    code: "Código de 6 cifras",
    enter: "Entrar",
    wrong: "El código no es correcto o ha caducado. Pide uno nuevo.",
    failed: "No hemos podido enviar el código. Inténtalo de nuevo.",
    again: "Usar otro correo",
    loading: "Cargando tu cuenta…",
    loadError: "No hemos podido cargar tu cuenta. Inténtalo de nuevo.",
    retry: "Reintentar",
    hello: "Hola",
    logout: "Salir",
    tabEvents: "Eventos",
    tabConnections: "Conexiones",
    tabAvatar: "Avatar",
    attendedCount: "asistidos",
    connectionsCount: "conexiones",
    noEvents: "Aún no tienes eventos en tu historial.",
    upcoming: "Próximo",
    attended: "Asistido",
    cancelled: "Baja",
    missed: "No asististe",
    past: "Finalizado",
    openPanel: "Abrir mi panel del evento",
    noConnections: "Cuando termine un evento y enviemos los resultados, aquí verás a las personas con las que has conectado.",
    noneInEvent: "En este evento no hubo coincidencias.",
    friendship: "Amistad",
    dating: "Ligue",
    superMatch: "Super match",
    avatarHelp: "Este es tu avatar en KLEFF. Puedes generarlo al azar, personalizarlo o subir una foto.",
    random: "Aleatorio",
    customise: "Personalizar",
    upload: "Subir foto",
    save: "Guardar avatar",
    saved: "Avatar guardado",
    saveError: "No se ha podido guardar el avatar.",
    imageError: "No se ha podido leer la imagen.",
    unsaved: "Tienes cambios sin guardar.",
  },
  ca: {
    title: "El meu compte",
    intro: "Escriu el correu amb què et vas apuntar a algun esdeveniment i t'enviem un codi per entrar. Sense contrasenyes.",
    email: "El teu correu",
    send: "Enviar codi",
    sent: "Si aquest correu ja ha participat en algun esdeveniment, acabes de rebre un codi de 6 xifres. Caduca en 15 minuts.",
    code: "Codi de 6 xifres",
    enter: "Entrar",
    wrong: "El codi no és correcte o ha caducat. Demana'n un de nou.",
    failed: "No hem pogut enviar el codi. Torna-ho a provar.",
    again: "Fer servir un altre correu",
    loading: "Carregant el teu compte…",
    loadError: "No hem pogut carregar el teu compte. Torna-ho a provar.",
    retry: "Tornar-ho a provar",
    hello: "Hola",
    logout: "Sortir",
    tabEvents: "Esdeveniments",
    tabConnections: "Connexions",
    tabAvatar: "Avatar",
    attendedCount: "assistits",
    connectionsCount: "connexions",
    noEvents: "Encara no tens esdeveniments a l'historial.",
    upcoming: "Proper",
    attended: "Assistit",
    cancelled: "Baixa",
    missed: "No hi vas assistir",
    past: "Finalitzat",
    openPanel: "Obrir el meu panell de l'esdeveniment",
    noConnections: "Quan acabi un esdeveniment i enviem els resultats, aquí veuràs les persones amb qui has connectat.",
    noneInEvent: "En aquest esdeveniment no hi va haver coincidències.",
    friendship: "Amistat",
    dating: "Lligar",
    superMatch: "Super match",
    avatarHelp: "Aquest és el teu avatar a KLEFF. El pots generar a l'atzar, personalitzar-lo o pujar una foto.",
    random: "Aleatori",
    customise: "Personalitzar",
    upload: "Pujar foto",
    save: "Desar avatar",
    saved: "Avatar desat",
    saveError: "No s'ha pogut desar l'avatar.",
    imageError: "No s'ha pogut llegir la imatge.",
    unsaved: "Tens canvis sense desar.",
  },
  en: {
    title: "My account",
    intro: "Enter the email you used to sign up for an event and we'll send you a code to get in. No passwords.",
    email: "Your email",
    send: "Send code",
    sent: "If that email has joined one of our events, you've just received a 6-digit code. It expires in 15 minutes.",
    code: "6-digit code",
    enter: "Sign in",
    wrong: "That code is wrong or has expired. Request a new one.",
    failed: "We couldn't send the code. Please try again.",
    again: "Use another email",
    loading: "Loading your account…",
    loadError: "We couldn't load your account. Please try again.",
    retry: "Try again",
    hello: "Hi",
    logout: "Sign out",
    tabEvents: "Events",
    tabConnections: "Connections",
    tabAvatar: "Avatar",
    attendedCount: "attended",
    connectionsCount: "connections",
    noEvents: "You have no events in your history yet.",
    upcoming: "Upcoming",
    attended: "Attended",
    cancelled: "Cancelled",
    missed: "Didn't attend",
    past: "Finished",
    openPanel: "Open my event panel",
    noConnections: "Once an event ends and we send the results, you'll see the people you connected with here.",
    noneInEvent: "There were no matches at this event.",
    friendship: "Friendship",
    dating: "Dating",
    superMatch: "Super match",
    avatarHelp: "This is your KLEFF avatar. Generate a random one, customise it or upload a photo.",
    random: "Random",
    customise: "Customise",
    upload: "Upload photo",
    save: "Save avatar",
    saved: "Avatar saved",
    saveError: "The avatar couldn't be saved.",
    imageError: "The image couldn't be read.",
    unsaved: "You have unsaved changes.",
  },
} as const;

type Copy = (typeof COPY)[Lang];
const LOCALE: Record<Lang, string> = { es: "es-ES", ca: "ca-ES", en: "en-GB" };
const LANG_KEY = "kon_account_lang";

async function compressImage(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 256, 256);
  return c.toDataURL("image/jpeg", 0.8);
}

function formatDate(value: string | null, lang: Lang): string {
  if (!value) return "";
  const d = new Date(`${value.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(LOCALE[lang], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function MiCuentaPage() {
  const [lang, setLang] = useState<Lang>("es");
  const [session, setSession] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(LANG_KEY);
      if (stored === "es" || stored === "ca" || stored === "en") setLang(stored);
      else if (navigator.language.startsWith("en")) setLang("en");
      else if (navigator.language.startsWith("ca")) setLang("ca");
      setSession(localStorage.getItem(ACCOUNT_SESSION_STORAGE_KEY));
    } catch {
      /* private mode: stay signed out */
    }
    setReady(true);
  }, []);

  const saveSession = useCallback((value: string | null) => {
    setSession(value);
    try {
      if (value) localStorage.setItem(ACCOUNT_SESSION_STORAGE_KEY, value);
      else localStorage.removeItem(ACCOUNT_SESSION_STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const pickLang = (value: Lang) => {
    setLang(value);
    try {
      localStorage.setItem(LANG_KEY, value);
    } catch {
      /* ignore */
    }
  };

  const c = COPY[lang];
  return (
    <main className="mx-auto min-h-[70dvh] w-full max-w-md px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl leading-tight">{c.title}</h1>
        <div className="flex rounded-full border p-0.5" role="group" aria-label="Idioma">
          {(["es", "ca", "en"] as const).map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={lang === l}
              onClick={() => pickLang(l)}
              className={`min-h-9 rounded-full px-3 text-xs font-semibold uppercase ${lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            >
              {l}
            </button>
          ))}
        </div>
      </div>
      {!ready ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
      ) : session ? (
        <Dashboard c={c} lang={lang} session={session} onLogout={() => saveSession(null)} />
      ) : (
        <SignIn c={c} lang={lang} onSession={saveSession} />
      )}
    </main>
  );
}

function SignIn({ c, lang, onSession }: { c: Copy; lang: Lang; onSession: (s: string) => void }) {
  const requestCode = useServerFn(requestKonProfileCode);
  const verifyCode = useServerFn(verifyKonProfileCode);
  const [stage, setStage] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const send = async () => {
    if (busy || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return;
    setBusy(true);
    setError("");
    try {
      await requestCode({ data: { email, lang: lang === "en" ? "en" : "es" } });
      setCode("");
      setStage("code");
    } catch {
      setError(c.failed);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (busy || code.length !== 6) return;
    setBusy(true);
    setError("");
    try {
      const res = await verifyCode({ data: { email, code } });
      if (res.ok) onSession(res.session);
      else setError(c.wrong);
    } catch {
      setError(c.wrong);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="space-y-4 rounded-xl border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        void (stage === "email" ? send() : verify());
      }}
    >
      {stage === "email" ? (
        <>
          <p className="text-sm text-muted-foreground">{c.intro}</p>
          <div className="space-y-2">
            <Label htmlFor="account-email">{c.email}</Label>
            <Input id="account-email" type="email" inputMode="email" autoComplete="email" className="h-12 text-base" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <Button type="submit" className="h-12 w-full text-base" disabled={busy}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {c.send}
          </Button>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">{c.sent}</p>
          <div className="space-y-2">
            <Label htmlFor="account-code">{c.code}</Label>
            <Input
              id="account-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className="h-12 text-center text-lg tracking-[0.4em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
          </div>
          <Button type="submit" className="h-12 w-full text-base" disabled={busy || code.length !== 6}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {c.enter}
          </Button>
          <Button type="button" variant="ghost" className="min-h-11 w-full" onClick={() => { setStage("email"); setError(""); }}>
            {c.again}
          </Button>
        </>
      )}
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
    </form>
  );
}

function Dashboard({ c, lang, session, onLogout }: { c: Copy; lang: Lang; session: string; onLogout: () => void }) {
  const load = useServerFn(getKonAccount);
  const [account, setAccount] = useState<KonAccount | null>(null);
  const [failed, setFailed] = useState(false);
  const [avatar, setAvatar] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setFailed(false);
    try {
      const data = await load({ data: { session } });
      setAccount(data);
      setAvatar(data.avatarUrl);
    } catch (e) {
      if (e instanceof Error && e.message.includes("SESSION_EXPIRED")) onLogout();
      else setFailed(true);
    }
  }, [load, session, onLogout]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (failed) {
    return (
      <div className="space-y-3 rounded-xl border bg-card p-5 text-center">
        <p className="text-sm">{c.loadError}</p>
        <Button className="min-h-11" onClick={() => void refresh()}>{c.retry}</Button>
      </div>
    );
  }
  if (!account) {
    return (
      <p className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        {c.loading}
      </p>
    );
  }

  const attended = account.events.filter((e) => e.status === "attended").length;
  const withResults = account.events.filter((e) => e.connections !== null);
  const connections = withResults.reduce((n, e) => n + (e.connections?.length ?? 0), 0);

  return (
    <div className="space-y-5">
      <section className="flex items-center gap-4 rounded-xl border bg-card p-4">
        {avatar ? (
          <img src={avatar} alt="" className="h-16 w-16 shrink-0 rounded-full border-2 border-primary/20 bg-muted object-cover" />
        ) : (
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-primary/10 text-xl font-semibold text-primary">
            {(account.firstName[0] ?? "?").toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold">{c.hello}, {account.firstName || account.email}</p>
          <p className="truncate text-xs text-muted-foreground">{account.email}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            <strong className="text-foreground">{attended}</strong> {c.attendedCount} · <strong className="text-foreground">{connections}</strong> {c.connectionsCount}
          </p>
        </div>
        <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" onClick={onLogout} aria-label={c.logout} title={c.logout}>
          <LogOut className="h-4 w-4" />
        </Button>
      </section>

      <Tabs defaultValue="events">
        <TabsList className="grid h-11 w-full grid-cols-3">
          <TabsTrigger value="events" className="h-9">{c.tabEvents}</TabsTrigger>
          <TabsTrigger value="connections" className="h-9">{c.tabConnections}</TabsTrigger>
          <TabsTrigger value="avatar" className="h-9">{c.tabAvatar}</TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="space-y-3 pt-2">
          {account.events.length === 0 && <Empty text={c.noEvents} />}
          {account.events.map((e) => (
            <article key={e.id} className="space-y-2 rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-base font-semibold leading-snug">{e.name}</h2>
                <StatusBadge status={e.status} c={c} />
              </div>
              <EventMeta event={e} lang={lang} />
              {e.link && (
                <Button asChild variant="outline" className="min-h-11 w-full">
                  <a href={e.link}>{c.openPanel}</a>
                </Button>
              )}
            </article>
          ))}
        </TabsContent>

        <TabsContent value="connections" className="space-y-3 pt-2">
          {withResults.length === 0 && <Empty text={c.noConnections} />}
          {withResults.map((e) => (
            <article key={e.id} className="space-y-3 rounded-xl border bg-card p-4">
              <div>
                <h2 className="text-base font-semibold leading-snug">{e.name}</h2>
                <EventMeta event={e} lang={lang} />
              </div>
              {e.connections?.length === 0 && <p className="text-sm text-muted-foreground">{c.noneInEvent}</p>}
              <ul className="space-y-2">
                {e.connections?.map((p, i) => (
                  <li key={`${p.name}-${i}`} className="rounded-lg bg-muted/50 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{p.name}</span>
                      {p.friendship && <Badge variant="secondary" className="gap-1"><Users className="h-3 w-3" />{c.friendship}</Badge>}
                      {p.dating && <Badge variant="secondary" className="gap-1"><Heart className="h-3 w-3" />{c.dating}</Badge>}
                      {p.isSuperMatch && <Badge className="gap-1"><Sparkle className="h-3 w-3" />{c.superMatch}</Badge>}
                    </div>
                    {p.contact && (
                      <a className="mt-1 block break-all text-sm text-primary underline" href={p.contact.includes("@") ? `mailto:${p.contact}` : `tel:${p.contact.replace(/\s/g, "")}`}>
                        {p.contact}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </TabsContent>

        <TabsContent value="avatar" className="pt-2">
          <AvatarPanel c={c} lang={lang} session={session} account={account} onSaved={setAvatar} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-xl border border-dashed p-5 text-center text-sm text-muted-foreground">{text}</p>;
}

function EventMeta({ event, lang }: { event: AccountEvent; lang: Lang }) {
  const date = formatDate(event.date, lang);
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
      {date && <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{date}</span>}
      {event.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{event.location}</span>}
    </p>
  );
}

function StatusBadge({ status, c }: { status: AccountEventStatus; c: Copy }) {
  const variant = status === "upcoming" ? "default" : status === "attended" ? "secondary" : "outline";
  return <Badge variant={variant} className="shrink-0">{c[status]}</Badge>;
}

function AvatarPanel({ c, lang, session, account, onSaved }: { c: Copy; lang: Lang; session: string; account: KonAccount; onSaved: (url: string) => void }) {
  const save = useServerFn(saveKonAccountAvatar);
  const [cfg, setCfg] = useState<AvatarConfig | null>((account.avatarConfig as AvatarConfig | null) ?? null);
  const [photo, setPhoto] = useState<string | null>(account.avatarConfig ? null : account.avatarUrl);
  const [dirty, setDirty] = useState(false);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!account.avatarUrl && !account.avatarConfig) {
      setCfg(randomAvatarConfig());
      setDirty(true);
    }
  }, [account.avatarUrl, account.avatarConfig]);

  const generated = useMemo(() => (cfg ? avatarUri(cfg) : ""), [cfg]);
  const current = photo ?? generated;

  const persist = async () => {
    if (busy || !current) return;
    setBusy(true);
    try {
      await save({ data: { session, avatar: current, config: photo ? null : cfg } });
      onSaved(current);
      setDirty(false);
      toast.success(c.saved);
    } catch {
      toast.error(c.saveError);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border bg-card p-5">
      <p className="text-sm text-muted-foreground">{c.avatarHelp}</p>
      <div className="flex flex-col items-center gap-3">
        {current ? (
          <img src={current} alt="" className="h-32 w-32 rounded-full border-4 border-primary/20 bg-muted object-cover" />
        ) : (
          <div className="h-32 w-32 rounded-full bg-muted" />
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <Button type="button" variant="outline" className="min-h-11" onClick={() => { setPhoto(null); setCfg(randomAvatarConfig()); setDirty(true); }}>
            <Shuffle className="mr-1 h-4 w-4" />{c.random}
          </Button>
          <Button type="button" variant="outline" className="min-h-11" onClick={() => { if (!cfg) setCfg(randomAvatarConfig()); setEditing(true); }}>
            <Settings2 className="mr-1 h-4 w-4" />{c.customise}
          </Button>
          <Button type="button" variant="outline" className="min-h-11" onClick={() => fileRef.current?.click()}>
            <Camera className="mr-1 h-4 w-4" />{c.upload}
          </Button>
        </div>
        {cfg && (
          <AvatarEditor open={editing} onOpenChange={setEditing} initial={cfg} lang={lang} onSave={(next) => { setPhoto(null); setCfg(next); setDirty(true); }} />
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              setPhoto(await compressImage(file));
              setDirty(true);
            } catch {
              toast.error(c.imageError);
            }
          }}
        />
      </div>
      {dirty && <p className="text-center text-xs text-muted-foreground">{c.unsaved}</p>}
      <Button className="h-12 w-full text-base" disabled={busy || !dirty} onClick={() => void persist()}>
        {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {c.save}
      </Button>
    </div>
  );
}
