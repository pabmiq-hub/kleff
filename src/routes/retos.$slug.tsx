import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AvatarEditor, avatarUri, randomAvatarConfig, type AvatarConfig } from "@/components/retos/AvatarEditor";
import { retosSetLanguage, retosPublicEvent, retosJoin, retosRecover, retosDashboard, retosComplete, retosConfirm, retosMessages, retosSendMessage } from "@/lib/retos.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ArrowLeft, Dices, HelpCircle, Search, Camera, Settings2, Check, Clock, Instagram, MessageCircle, Send, Shuffle, Target, Ticket, Trophy, Users } from "lucide-react";
import { toast } from "sonner";
import { createContext, useContext } from "react";
import { playersLabel, type RetoLang } from "@/lib/retos";
import { getLudoyaImageUrl } from "@/lib/ludoya-image";

const EN: Record<string, string> = {
  "Este reto no existe o aún no está publicado.": "This challenge doesn't exist or isn't published yet.",
  "Cargando…": "Loading…",
  "No se ha podido leer la imagen.": "The image couldn't be read.",
  "Misiones KLEFF": "KLEFF Missions",
  "Este reto está cerrado.": "This challenge is closed.",
  "Cumple misiones durante el evento y gana números para el sorteo. ¿Eres socio de KLEFF?": "Complete missions during the event and win raffle numbers. Are you a KLEFF member?",
  "No, crear mi perfil": "No, create my profile",
  "Sí, soy socio": "Yes, I'm a member",
  "Ya tengo perfil en este reto": "I already have a profile in this challenge",
  "Muy pronto podrás entrar con tu cuenta de socio. De momento, crea un perfil rápido con un pseudónimo: solo te llevará un momento.": "Soon you'll be able to log in with your member account. For now, create a quick profile with a nickname: it only takes a moment.",
  "Crear perfil": "Create profile",
  "Volver": "Back",
  "Tu avatar": "Your avatar",
  "Otro avatar": "Another avatar",
  "Aleatorio": "Random",
  "Personalizar": "Customise",
  "Mi foto": "My photo",
  "Subir foto": "Upload photo",
  "Pseudónimo": "Nickname",
  "Ej. MeepleVeloz": "E.g. SpeedyMeeple",
  "No pedimos tu nombre, correo ni teléfono.": "We don't ask for your name, email or phone.",
  "Entrar": "Enter",
  "¿En qué idioma quieres participar?": "Which language do you want to play in?",
  "Guarda tu código. Lo necesitarás si cambias de móvil o se borra el navegador.": "Save your code. You'll need it if you change phones or your browser data is cleared.",
  "Copiar código": "Copy code",
  "Código copiado": "Code copied",
  "Empezar misiones": "Start missions",
  "Tus 3 misiones secretas": "Your 3 secret missions",
  "Al entrar recibes 3 misiones secretas de conexión y varias misiones sociales. No reveles las secretas: juega, habla y comparte mesa con la gente del evento para cumplirlas.": "You get 3 secret connection missions and several social missions. Don't reveal the secret ones: play, chat and share a table with people at the event to complete them.",
  "Confirmación cruzada": "Cross-confirmation",
  "Algunas misiones necesitan a otra persona. Cuando la cumplas, pulsa «Completar» y elige su pseudónimo. A esa persona le aparecerá un aviso para confirmarlo y, en cuanto confirme, recibís vuestro número.": "Some missions need another person. When you complete one, tap “Complete” and pick their nickname. They'll get a notice to confirm it, and once they do, you both get your number.",
  "Números y sorteo": "Numbers and raffle",
  "Cada misión cumplida te da números para el sorteo del evento. En la pestaña «Sorteo» verás tus números y cuáles salen premiados.": "Every completed mission gives you numbers for the event raffle. In the “Raffle” tab you'll see your numbers and the winning ones.",
  "Personas y mensajes": "People and messages",
  "En «Personas» verás a todos por su avatar y pseudónimo. En «Mensajes» puedes escribirles para quedar o coordinaros.": "In “People” you'll see everyone by avatar and nickname. In “Messages” you can write to them to meet up or coordinate.",
  "Saltar": "Skip",
  "Anterior": "Back",
  "Siguiente": "Next",
  "¡A jugar!": "Let's play!",
  "Cómo funciona": "How it works",
  "Tu código de acceso": "Your access code",
  "código": "code",
  "Misiones": "Missions",
  "Personas": "People",
  "Mensajes": "Messages",
  "Sorteo": "Raffle",
  "dice que ha cumplido contigo esta misión:": "says they completed this mission with you:",
  "No es verdad": "Not true",
  "¡Confirmada!": "Confirmed!",
  "Confirmar": "Confirm",
  "número": "number",
  "números": "numbers",
  " · secreta": " · secret",
  "Hecha": "Done",
  "Pendiente": "Pending",
  "Ya os sigo": "I follow you",
  "Registrar partida": "Log game",
  "¡Lo he conseguido!": "I did it!",
  "Hecho": "Done",
  "El reto está cerrado: ya no se pueden enviar misiones.": "The challenge is closed: missions can no longer be submitted.",
  "Tus misiones secretas": "Your secret missions",
  "No las enseñes hasta cumplirlas. La otra persona tendrá que confirmarlo.": "Don't show them until you complete them. The other person will have to confirm it.",
  "No tienes misiones de conexión.": "You have no connection missions.",
  "Misiones sociales": "Social missions",
  "Abrir": "Open",
  "Tu usuario de Instagram": "Your Instagram username",
  "@tuusuario": "@yourusername",
  "Lo comprobaremos antes de entregar un premio.": "We'll check it before handing out a prize.",
  "¿Qué partida has registrado?": "Which game did you log?",
  "Ej. Catan": "E.g. Catan",
  "¿Con quién lo has conseguido?": "Who did you do it with?",
  "¿Con quién has jugado?": "Who did you play with?",
  "Buscar pseudónimo": "Search nickname",
  "No hay nadie más con ese nombre.": "There's nobody else with that name.",
  "¡Misión completada!": "Mission completed!",
  "Enviada. Falta que la otra persona la confirme.": "Sent. The other person still needs to confirm it.",
  "Pedir confirmación": "Ask for confirmation",
  "Enviar": "Send",
  "Participantes": "Participants",
  "Mensaje": "Message",
  "Todavía no hay nadie más.": "Nobody else yet.",
  "Todavía no hay nadie con quien hablar.": "Nobody to talk to yet.",
  "Escribe el primer mensaje.": "Write the first message.",
  "Mensaje…": "Message…",
  "¡Te ha tocado!": "You won!",
  "Número": "Number",
  "Tus números": "Your numbers",
  "Cumple misiones para conseguir números.": "Complete missions to get numbers.",
  "Números premiados": "Winning numbers",
  "Premio": "Prize",
  "Juegos": "Games",
  "Juegos del evento": "Games at the event",
  "Estos son los juegos que encontrarás hoy en las mesas.": "These are the games you'll find on the tables today.",
  "Buscar juego": "Search game",
  "No hay juegos con ese nombre.": "No games with that name.",
  "jugadores": "players",
  "Juegos disponibles": "Available games",
  "En «Juegos» verás las cajas que hay en el evento, con cuántas personas se juegan y cuánto duran, para elegir tu próxima partida.": "In “Games” you'll see the boxes available at the event, how many people can play and how long they take, so you can pick your next game.",
};
const LangCtx = createContext<{ lang: RetoLang; setLang: (l: RetoLang) => void }>({ lang: "es", setLang: () => {} });
function useT() {
  const { lang } = useContext(LangCtx);
  return (s: string) => (lang === "en" ? EN[s] ?? s : s);
}
function LangSwitch({ onChange }: { onChange?: (l: RetoLang) => void }) {
  const { lang, setLang } = useContext(LangCtx);
  return (
    <div className="inline-flex shrink-0 overflow-hidden rounded-full border text-xs font-semibold" role="group" aria-label="Idioma / Language">
      {(["es", "en"] as const).map((l) => (
        <button key={l} type="button" onClick={() => { setLang(l); onChange?.(l); }} className={`px-2.5 py-1 ${lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{l.toUpperCase()}</button>
      ))}
    </div>
  );
}

export const Route = createFileRoute("/retos/$slug")({
  loader: ({ params }) => retosPublicEvent({ data: { slug: params.slug } }),
  head: ({ loaderData }) => {
    const t = loaderData ? `${loaderData.title} · Misiones KLEFF` : "Misiones · KLEFF";
    const desc = "Completa misiones durante el evento de KLEFF y consigue números para el sorteo.";
    return { meta: [
      { title: t }, { name: "description", content: desc },
      { property: "og:title", content: t }, { property: "og:description", content: desc },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: loaderData?.cover_url ? "summary_large_image" : "summary" },
      ...(loaderData?.cover_url?.startsWith("https://") ? [{ property: "og:image", content: loaderData.cover_url }, { name: "twitter:image", content: loaderData.cover_url }] : []),
      { name: "robots", content: "noindex" },
    ] };
  },
  component: RetoPage,
});

const err = (e: unknown) => toast.error((e as Error).message);
type Dash = Awaited<ReturnType<typeof retosDashboard>>;

function RetoPage() {
  const ev = Route.useLoaderData();
  const { slug } = Route.useParams();
  const key = `kleff-reto-${slug}`;
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => { setToken(localStorage.getItem(key)); }, [key]);
  const [lang, setLangState] = useState<RetoLang>("es");
  useEffect(() => { const l = localStorage.getItem(`${key}-lang`); if (l === "en" || l === "es") setLangState(l); else if (navigator.language?.toLowerCase().startsWith("en")) setLangState("en"); }, [key]);
  const setLang = useCallback((l: RetoLang) => { localStorage.setItem(`${key}-lang`, l); setLangState(l); }, [key]);
  const [fresh, setFresh] = useState(false);
  const save = (t: string | null, isNew = false) => { if (t) localStorage.setItem(key, t); else localStorage.removeItem(key); setFresh(!!t && isNew); setToken(t); };
  return <LangCtx.Provider value={{ lang, setLang }}><RetoInner ev={ev} slug={slug} token={token} save={save} fresh={fresh} /></LangCtx.Provider>;
}

function RetoInner({ ev, slug, token, save, fresh }: { ev: ReturnType<typeof Route.useLoaderData>; slug: string; token: string | null | undefined; save: (t: string | null, isNew?: boolean) => void; fresh: boolean }) {
  const t = useT();
  if (!ev) return <Shell><div className="grid min-h-[60vh] place-items-center p-6 text-center text-muted-foreground">{t("Este reto no existe o aún no está publicado.")}</div></Shell>;
  if (token === undefined) return <Shell><div className="p-6 text-center text-muted-foreground">{t("Cargando…")}</div></Shell>;
  return <Shell>{token ? <Dashboard token={token} onLogout={() => save(null)} firstTime={fresh} /> : <Welcome ev={ev} slug={slug} onToken={save} />}</Shell>;
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto min-h-[100dvh] w-full max-w-md bg-background">{children}</div>;
}

// ---------- Bienvenida / registro ----------
async function compressImage(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const s = Math.min(bmp.width, bmp.height);
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 256, 256);
  return c.toDataURL("image/jpeg", 0.8);
}

function Welcome({ ev, slug, onToken }: { ev: NonNullable<ReturnType<typeof Route.useLoaderData>>; slug: string; onToken: (t: string, isNew?: boolean) => void }) {
  const t = useT();
  const join = useServerFn(retosJoin);
  const { lang } = useContext(LangCtx);
  const recover = useServerFn(retosRecover);
  const [step, setStep] = useState<"ask" | "member" | "create" | "recover" | "code">("ask");
  const [nickname, setNickname] = useState("");
  const [cfg, setCfg] = useState<AvatarConfig | null>(null);
  const [editing, setEditing] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [created, setCreated] = useState<{ token: string; code: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setCfg(randomAvatarConfig()); }, []);
  const generated = useMemo(() => (cfg ? avatarUri(cfg) : ""), [cfg]);
  const avatar = photo ?? generated;

  return (
    <div className="flex min-h-[100dvh] flex-col">
      {ev.cover_url ? <img src={ev.cover_url} alt="" className="aspect-video w-full object-cover" /> : <div className="grid aspect-[3/1] place-items-center bg-primary/10"><Target className="h-10 w-10 text-primary" /></div>}
      <div className="flex-1 space-y-5 p-5">
        <div>
          <div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold uppercase tracking-widest text-primary">{t("Misiones KLEFF")}</p><LangSwitch /></div>
          <h1 className="font-display text-3xl leading-tight">{ev.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {ev.event_date && new Date(ev.event_date).toLocaleString(lang === "en" ? "en-GB" : "es-ES", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" })}
            {ev.location && `${ev.event_date ? " · " : ""}${ev.location}`}
          </p>
        </div>
        {!ev.open && <p className="rounded-lg bg-muted p-3 text-sm">{t("Este reto está cerrado.")}</p>}

        {step === "ask" && ev.open && (
          <div className="space-y-3">
            <p className="text-base">{t("Cumple misiones durante el evento y gana números para el sorteo. ¿Eres socio de KLEFF?")}</p>
            <Button className="h-12 w-full text-base" onClick={() => setStep("create")}>{t("No, crear mi perfil")}</Button>
            <Button className="h-12 w-full text-base" variant="outline" onClick={() => setStep("member")}>{t("Sí, soy socio")}</Button>
            <button className="w-full py-2 text-sm text-muted-foreground underline" onClick={() => setStep("recover")}>{t("Ya tengo perfil en este reto")}</button>
          </div>
        )}
        {step === "member" && (
          <div className="space-y-3">
            <p className="rounded-lg bg-muted p-4 text-sm">{t("Muy pronto podrás entrar con tu cuenta de socio. De momento, crea un perfil rápido con un pseudónimo: solo te llevará un momento.")}</p>
            <Button className="h-12 w-full" onClick={() => setStep("create")}>{t("Crear perfil")}</Button>
            <Button variant="ghost" className="w-full" onClick={() => setStep("ask")}>{t("Volver")}</Button>
          </div>
        )}
        {step === "create" && (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-3">
              <img src={avatar} alt={t("Tu avatar")} className="h-28 w-28 rounded-full border-4 border-primary/20 bg-muted object-cover" />
              <div className="flex flex-wrap justify-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => { setPhoto(null); setCfg(randomAvatarConfig()); }}><Shuffle className="mr-1 h-4 w-4" />{t("Aleatorio")}</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}><Settings2 className="mr-1 h-4 w-4" />{t("Personalizar")}</Button>
                <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()}><Camera className="mr-1 h-4 w-4" />{t("Subir foto")}</Button>
                {cfg && <AvatarEditor open={editing} onOpenChange={setEditing} initial={cfg} lang={lang} onSave={(c) => { setPhoto(null); setCfg(c); }} />}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { setPhoto(await compressImage(f)); } catch { toast.error("No se ha podido leer la imagen."); } } }} />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <span className="text-sm font-medium">{t("¿En qué idioma quieres participar?")}</span>
              <LangSwitch />
            </div>
            <div>
              <label className="text-sm font-medium" htmlFor="nick">{t("Pseudónimo")}</label>
              <Input id="nick" className="h-12 text-base" maxLength={30} value={nickname} onChange={(e) => setNickname(e.target.value)} placeholder={t("Ej. MeepleVeloz")} />
              <p className="mt-1 text-xs text-muted-foreground">{t("No pedimos tu nombre, correo ni teléfono.")}</p>
            </div>
            <Button className="h-12 w-full text-base" disabled={busy || nickname.trim().length < 2} onClick={async () => {
              setBusy(true);
              try { const r = await join({ data: { slug, nickname, avatar, language: lang } }); setCreated({ token: r.token, code: r.accessCode }); setStep("code"); } catch (e) { err(e); } finally { setBusy(false); }
            }}>{t("Entrar")}</Button>
            <Button variant="ghost" className="w-full" onClick={() => setStep("ask")}>{t("Volver")}</Button>
          </div>
        )}
        {step === "code" && created && (
          <div className="space-y-4 text-center">
            <p className="text-sm">{t("Guarda tu código. Lo necesitarás si cambias de móvil o se borra el navegador.")}</p>
            <div className="rounded-xl border-2 border-dashed border-primary p-4 font-mono text-3xl tracking-[0.3em]">{created.code}</div>
            <Button variant="outline" className="w-full" onClick={() => { void navigator.clipboard?.writeText(created.code); toast.success("Código copiado"); }}>{t("Copiar código")}</Button>
            <Button className="h-12 w-full text-base" onClick={() => onToken(created.token, true)}>{t("Empezar misiones")}</Button>
          </div>
        )}
        {step === "recover" && (
          <div className="space-y-3">
            <label className="text-sm font-medium" htmlFor="code">{t("Tu código de acceso")}</label>
            <Input id="code" className="h-12 text-center font-mono text-xl uppercase tracking-widest" maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} placeholder="ABC234" />
            <Button className="h-12 w-full" disabled={busy || code.trim().length < 4} onClick={async () => { setBusy(true); try { const r = await recover({ data: { slug, code } }); onToken(r.token); } catch (e) { err(e); } finally { setBusy(false); } }}>{t("Entrar")}</Button>
            <Button variant="ghost" className="w-full" onClick={() => setStep("ask")}>{t("Volver")}</Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Panel del participante ----------
type Tab = "misiones" | "juegos" | "personas" | "mensajes" | "numeros";

function Dashboard({ token, onLogout, firstTime }: { token: string; onLogout: () => void; firstTime: boolean }) {
  const t = useT();
  const [tour, setTour] = useState(firstTime);
  const fetchDash = useServerFn(retosDashboard);
  const setLanguage = useServerFn(retosSetLanguage);
  const { setLang } = useContext(LangCtx);
  const [d, setD] = useState<Dash | null>(null);
  const [tab, setTab] = useState<Tab>("misiones");
  const [chat, setChat] = useState<string | null>(null);
  const load = useCallback(() => fetchDash({ data: { token } }).then(setD).catch((e) => { err(e); if (/caducado/.test((e as Error).message)) onLogout(); }), [fetchDash, token, onLogout]);
  useEffect(() => { void load(); const iv = setInterval(() => { if (document.visibilityState === "visible") void load(); }, 10000); return () => clearInterval(iv); }, [load]);
  const myLang = d?.me.language;
  useEffect(() => { if (myLang) setLang(myLang); }, [myLang, setLang]);
  if (!d) return <div className="p-6 text-center text-muted-foreground">{t("Cargando…")}</div>;
  const unread = d.participants.reduce((s, p) => s + p.unread, 0);
  const people = new Map(d.participants.map((p) => [p.id, p]));
  const openChat = (id: string) => { setChat(id); setTab("mensajes"); };

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur">
        <img src={d.me.avatar_url ?? ""} alt="" className="h-10 w-10 rounded-full bg-muted object-cover" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{d.me.nickname}</div>
          <div className="truncate text-xs text-muted-foreground">{d.event.title} · {t("código")} {d.me.access_code}</div>
        </div>
        <LangSwitch onChange={async (l) => { try { await setLanguage({ data: { token, language: l } }); await load(); } catch (e) { err(e); } }} />
        <button aria-label={t("Cómo funciona")} onClick={() => setTour(true)} className="shrink-0 text-muted-foreground hover:text-foreground"><HelpCircle className="h-5 w-5" /></button>
        <Badge className="shrink-0"><Ticket className="mr-1 h-3 w-3" />{d.tickets.length}</Badge>
      </header>

      <main className="flex-1 px-4 pb-24 pt-4">
        {d.toConfirm.length > 0 && tab !== "mensajes" && <ConfirmList d={d} token={token} reload={load} people={people} />}
        {tab === "misiones" && <MissionsTab d={d} token={token} reload={load} />}
        {tab === "juegos" && <GamesTab d={d} />}
        {tab === "personas" && <PeopleTab d={d} onMessage={openChat} />}
        {tab === "mensajes" && <MessagesTab d={d} token={token} chat={chat} setChat={setChat} reload={load} people={people} />}
        {tab === "numeros" && <NumbersTab d={d} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-md border-t bg-background pb-[env(safe-area-inset-bottom)]">
        {([
          ["misiones", t("Misiones"), Target, d.toConfirm.length],
          ...(d.games.length ? [["juegos", t("Juegos"), Dices, 0] as const] : []),
          ["personas", t("Personas"), Users, 0],
          ["mensajes", t("Mensajes"), MessageCircle, unread],
          ["numeros", t("Sorteo"), Trophy, d.draws.filter((x) => x.mine).length],
        ] as const).map(([k, label, Icon, n]) => (
          <button key={k} onClick={() => { setTab(k); if (k !== "mensajes") setChat(null); }} className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 py-2.5 text-xs ${tab === k ? "text-primary" : "text-muted-foreground"}`}>
            <Icon className="h-5 w-5" />{label}
            {n > 0 && <span className="absolute right-1/4 top-1 min-w-4 rounded-full bg-primary px-1 text-[10px] leading-4 text-primary-foreground">{n}</span>}
          </button>
        ))}
      </nav>
      {tour && <Onboarding onClose={() => setTour(false)} withGames={d.games.length > 0} />}
    </div>
  );
}

const TOUR_BASE = [
  { Icon: Target, title: "Tus 3 misiones secretas", body: "Al entrar recibes 3 misiones secretas de conexión y varias misiones sociales. No reveles las secretas: juega, habla y comparte mesa con la gente del evento para cumplirlas." },
  { Icon: Users, title: "Confirmación cruzada", body: "Algunas misiones necesitan a otra persona. Cuando la cumplas, pulsa «Completar» y elige su pseudónimo. A esa persona le aparecerá un aviso para confirmarlo y, en cuanto confirme, recibís vuestro número." },
  { Icon: Ticket, title: "Números y sorteo", body: "Cada misión cumplida te da números para el sorteo del evento. En la pestaña «Sorteo» verás tus números y cuáles salen premiados." },
  { Icon: MessageCircle, title: "Personas y mensajes", body: "En «Personas» verás a todos por su avatar y pseudónimo. En «Mensajes» puedes escribirles para quedar o coordinaros." },
] as const;
const TOUR_GAMES = { Icon: Dices, title: "Juegos disponibles", body: "En «Juegos» verás las cajas que hay en el evento, con cuántas personas se juegan y cuánto duran, para elegir tu próxima partida." } as const;

function Onboarding({ onClose, withGames }: { onClose: () => void; withGames: boolean }) {
  const t = useT();
  const [i, setI] = useState(0);
  const [x0, setX0] = useState<number | null>(null);
  const TOUR = useMemo(() => (withGames ? [...TOUR_BASE, TOUR_GAMES] : [...TOUR_BASE]), [withGames]);
  const step = TOUR[i]!;
  const last = i === TOUR.length - 1;
  const go = (n: number) => setI(Math.max(0, Math.min(TOUR.length - 1, n)));
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true">
      <div className="mx-auto w-full max-w-md rounded-t-2xl border bg-card p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-lg sm:rounded-2xl"
        onTouchStart={(e) => setX0(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => { const x1 = e.changedTouches[0]?.clientX; if (x0 !== null && x1 !== undefined && Math.abs(x1 - x0) > 50) go(i + (x1 < x0 ? 1 : -1)); setX0(null); }}>
        <div className="mb-2 flex justify-end"><button className="text-sm text-muted-foreground underline" onClick={onClose}>{t("Saltar")}</button></div>
        <div key={i} className="animate-in fade-in slide-in-from-right-4 text-center duration-300">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-primary/10 text-primary"><step.Icon className="h-8 w-8" /></div>
          <h2 className="mb-2 text-xl font-semibold">{t(step.title)}</h2>
          <p className="min-h-[7rem] text-sm leading-relaxed text-muted-foreground">{t(step.body)}</p>
        </div>
        <div className="my-4 flex justify-center gap-2">{TOUR.map((_, k) => <button key={k} aria-label={String(k + 1)} onClick={() => go(k)} className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-primary" : "w-2 bg-muted"}`} />)}</div>
        <div className="flex gap-2">
          {i > 0 && <Button variant="outline" className="h-12 flex-1" onClick={() => go(i - 1)}>{t("Anterior")}</Button>}
          <Button className="h-12 flex-1" onClick={() => (last ? onClose() : go(i + 1))}>{t(last ? "¡A jugar!" : "Siguiente")}</Button>
        </div>
      </div>
    </div>
  );
}

function ConfirmList({ d, token, reload, people }: { d: Dash; token: string; reload: () => void; people: Map<string, Dash["participants"][number]> }) {
  const t = useT();
  const confirm = useServerFn(retosConfirm);
  return (
    <div className="mb-4 space-y-2">
      {d.toConfirm.map((c) => (
        <div key={c.id} className="rounded-xl border-2 border-primary bg-primary/5 p-3">
          <p className="text-sm"><strong>{people.get(c.from)?.nickname}</strong> dice que ha cumplido contigo esta misión:</p>
          <p className="mt-1 text-sm italic">«{c.title}»</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={async () => { try { await confirm({ data: { token, completionId: c.id, accept: false } }); reload(); } catch (e) { err(e); } }}>{t("No es verdad")}</Button>
            <Button onClick={async () => { try { await confirm({ data: { token, completionId: c.id, accept: true } }); toast.success("¡Confirmada!"); reload(); } catch (e) { err(e); } }}><Check className="mr-1 h-4 w-4" />{t("Confirmar")}</Button>
          </div>
        </div>
      ))}
    </div>
  );
}

type M = Dash["missions"][number];
function MissionsTab({ d, token, reload }: { d: Dash; token: string; reload: () => void }) {
  const t = useT();
  const complete = useServerFn(retosComplete);
  const [active, setActive] = useState<M | null>(null);
  const [partners, setPartners] = useState<string[]>([]);
  const [evidence, setEvidence] = useState("");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const others = d.participants.filter((p) => p.id !== d.me.id && p.nickname.toLowerCase().includes(q.toLowerCase()));
  const conn = d.missions.filter((m) => m.category === "conexion");
  const social = d.missions.filter((m) => m.category === "social");
  const open = (m: M) => { setActive(m); setPartners([]); setEvidence(""); setQ(""); };
  const needsPartners = active && (active.category === "conexion" || active.kind === "ludoya");
  const single = active?.category === "conexion";
  const needsIg = active && ["follow", "post", "story"].includes(active.kind);
  const accounts = d.event.social_accounts.map((a) => `@${a}`).join(", ");

  const card = (m: M, secret: boolean) => (
    <div key={m.id} className={`rounded-xl border p-4 ${m.status === "confirmed" ? "border-primary/40 bg-primary/5" : "bg-card"}`}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-snug">{m.title}{["follow", "post", "story"].includes(m.kind) && <span className="text-muted-foreground"> ({accounts})</span>}</p>
          <p className="mt-1 text-xs text-muted-foreground"><Ticket className="mr-1 inline h-3 w-3" />{m.tickets} {m.tickets === 1 ? t("número") : t("números")}{secret && t(" · secreta")}</p>
        </div>
        {m.status === "confirmed" && <Badge className="shrink-0"><Check className="mr-1 h-3 w-3" />{t("Hecha")}</Badge>}
        {m.status === "pending" && <Badge variant="secondary" className="shrink-0"><Clock className="mr-1 h-3 w-3" />{t("Pendiente")}</Badge>}
      </div>
      {m.status === "todo" && d.event.open && <Button className="mt-3 h-11 w-full" variant={secret ? "default" : "outline"} onClick={() => open(m)}>{m.kind === "follow" ? t("Ya os sigo") : m.kind === "ludoya" ? t("Registrar partida") : secret ? t("¡Lo he conseguido!") : t("Hecho")}</Button>}
    </div>
  );

  return (
    <div className="space-y-6">
      {!d.event.open && <p className="rounded-lg bg-muted p-3 text-sm">{t("El reto está cerrado: ya no se pueden enviar misiones.")}</p>}
      <section className="space-y-3">
        <div><h2 className="font-display text-xl">{t("Tus misiones secretas")}</h2><p className="text-xs text-muted-foreground">{t("No las enseñes hasta cumplirlas. La otra persona tendrá que confirmarlo.")}</p></div>
        {conn.map((m) => card(m, true))}
        {!conn.length && <p className="text-sm text-muted-foreground">{t("No tienes misiones de conexión.")}</p>}
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-xl">{t("Misiones sociales")}</h2>
        {social.map((m) => card(m, false))}
      </section>

      <Dialog open={!!active} onOpenChange={(o) => !o && setActive(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader><DialogTitle className="pr-6 text-left text-base leading-snug">{active?.title}</DialogTitle></DialogHeader>
          {needsIg && (
            <div className="space-y-3">
              {active?.kind === "follow" && d.event.social_accounts.map((a) => (
                <a key={a} href={`https://instagram.com/${a}`} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border p-3 text-sm"><Instagram className="h-4 w-4" />{t("Abrir")} @{a}</a>
              ))}
              <label className="text-sm font-medium" htmlFor="ig">{t("Tu usuario de Instagram")}</label>
              <Input id="ig" className="h-11" value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder={t("@tuusuario")} />
              <p className="text-xs text-muted-foreground">{t("Lo comprobaremos antes de entregar un premio.")}</p>
            </div>
          )}
          {active?.kind === "ludoya" && (
            <div className="space-y-1">
              <label className="text-sm font-medium" htmlFor="game">{t("¿Qué partida has registrado?")}</label>
              <Input id="game" className="h-11" value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder={t("Ej. Catan")} />
            </div>
          )}
          {needsPartners && (
            <div className="space-y-2">
              <p className="text-sm font-medium">{single ? t("¿Con quién lo has conseguido?") : t("¿Con quién has jugado?")}</p>
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Buscar pseudónimo")} />
              <div className="max-h-64 space-y-1 overflow-y-auto">
                {others.map((p) => {
                  const on = partners.includes(p.id);
                  return (
                    <button key={p.id} onClick={() => setPartners(single ? [p.id] : on ? partners.filter((x) => x !== p.id) : [...partners, p.id])} className={`flex w-full items-center gap-3 rounded-lg border p-2 text-left ${on ? "border-primary bg-primary/10" : ""}`}>
                      <img src={p.avatar_url ?? ""} alt="" className="h-9 w-9 rounded-full bg-muted object-cover" />
                      <span className="flex-1">{p.nickname}</span>{on && <Check className="h-4 w-4 text-primary" />}
                    </button>
                  );
                })}
                {!others.length && <p className="text-sm text-muted-foreground">{t("No hay nadie más con ese nombre.")}</p>}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button className="h-11 w-full" disabled={busy || (!!needsPartners && !partners.length) || ((needsIg || active?.kind === "ludoya") && !evidence.trim())} onClick={async () => {
              if (!active) return;
              setBusy(true);
              try {
                const r = await complete({ data: { token, missionId: active.id, partnerIds: partners, evidence: evidence || undefined } });
                toast.success(r.status === "confirmed" ? t("¡Misión completada!") : "Enviada. Falta que la otra persona la confirme.");
                setActive(null); reload();
              } catch (e) { err(e); } finally { setBusy(false); }
            }}>{single ? t("Pedir confirmación") : t("Enviar")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function GamesTab({ d }: { d: Dash }) {
  const t = useT();
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const list = term ? d.games.filter((g) => g.title.toLowerCase().includes(term)) : d.games;
  return (
    <div className="space-y-3">
      <div>
        <h2 className="font-display text-xl">{t("Juegos del evento")} ({d.games.length})</h2>
        <p className="text-xs text-muted-foreground">{t("Estos son los juegos que encontrarás hoy en las mesas.")}</p>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Buscar juego")} className="h-11 pl-9" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {list.map((g) => {
          const players = playersLabel(g.min_players, g.max_players);
          return (
            <div key={g.id} className="overflow-hidden rounded-xl border bg-card">
              {g.image_url
                ? <img src={getLudoyaImageUrl(g.image_url)} alt="" loading="lazy" className="aspect-square w-full bg-muted object-contain p-2" />
                : <div className="grid aspect-square w-full place-items-center bg-muted"><Dices className="h-8 w-8 text-muted-foreground" /></div>}
              <div className="p-3">
                <div className="text-sm font-medium leading-snug">{g.title}</div>
                {(players || g.duration_minutes) && (
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    {players && <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{players} <span className="sr-only">{t("jugadores")}</span></span>}
                    {!!g.duration_minutes && <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{g.duration_minutes} min</span>}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {!list.length && <p className="text-sm text-muted-foreground">{t("No hay juegos con ese nombre.")}</p>}
    </div>
  );
}

function PeopleTab({ d, onMessage }: { d: Dash; onMessage: (id: string) => void }) {
  const t = useT();
  const [q, setQ] = useState("");
  const list = d.participants.filter((p) => p.id !== d.me.id && p.nickname.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3">
      <h2 className="font-display text-xl">{t("Participantes")} ({d.participants.length})</h2>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Buscar pseudónimo")} className="h-11" />
      <div className="grid grid-cols-2 gap-3">
        {list.map((p) => (
          <div key={p.id} className="flex flex-col items-center gap-2 rounded-xl border bg-card p-3 text-center">
            <img src={p.avatar_url ?? ""} alt="" className="h-16 w-16 rounded-full bg-muted object-cover" />
            <div className="w-full truncate text-sm font-medium">{p.nickname}</div>
            <Button size="sm" variant="outline" className="w-full" onClick={() => onMessage(p.id)}><MessageCircle className="mr-1 h-4 w-4" />{t("Mensaje")}</Button>
          </div>
        ))}
      </div>
      {!list.length && <p className="text-sm text-muted-foreground">{t("Todavía no hay nadie más.")}</p>}
    </div>
  );
}

function MessagesTab({ d, token, chat, setChat, reload, people }: { d: Dash; token: string; chat: string | null; setChat: (id: string | null) => void; reload: () => void; people: Map<string, Dash["participants"][number]> }) {
  const t = useT();
  const fetchMsgs = useServerFn(retosMessages);
  const send = useServerFn(retosSendMessage);
  const [msgs, setMsgs] = useState<Awaited<ReturnType<typeof retosMessages>>>([]);
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const load = useCallback(() => { if (chat) fetchMsgs({ data: { token, withId: chat } }).then(setMsgs).catch(err); }, [chat, fetchMsgs, token]);
  useEffect(() => { setMsgs([]); load(); if (!chat) return; const iv = setInterval(load, 5000); return () => clearInterval(iv); }, [chat, load]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);

  if (!chat) {
    const withUnread = d.participants.filter((p) => p.id !== d.me.id).sort((a, b) => b.unread - a.unread);
    return (
      <div className="space-y-3">
        <h2 className="font-display text-xl">{t("Mensajes")}</h2>
        <div className="divide-y rounded-xl border bg-card">
          {withUnread.map((p) => (
            <button key={p.id} onClick={() => setChat(p.id)} className="flex w-full items-center gap-3 p-3 text-left">
              <img src={p.avatar_url ?? ""} alt="" className="h-10 w-10 rounded-full bg-muted object-cover" />
              <span className={`flex-1 ${p.unread ? "font-semibold" : ""}`}>{p.nickname}</span>
              {p.unread > 0 && <Badge>{p.unread}</Badge>}
            </button>
          ))}
          {!withUnread.length && <p className="p-4 text-sm text-muted-foreground">{t("Todavía no hay nadie con quien hablar.")}</p>}
        </div>
      </div>
    );
  }
  const other = people.get(chat);
  return (
    <div className="flex h-[calc(100dvh-10rem)] flex-col">
      <div className="mb-2 flex items-center gap-2">
        <Button size="icon" variant="ghost" onClick={() => { setChat(null); reload(); }}><ArrowLeft className="h-5 w-5" /></Button>
        <img src={other?.avatar_url ?? ""} alt="" className="h-8 w-8 rounded-full bg-muted object-cover" />
        <span className="font-medium">{other?.nickname}</span>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto rounded-xl bg-muted/40 p-3">
        {msgs.map((m) => (
          <div key={m.id} className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 text-sm ${m.mine ? "ml-auto bg-primary text-primary-foreground" : "bg-card"}`}>{m.body}</div>
        ))}
        {!msgs.length && <p className="text-center text-sm text-muted-foreground">{t("Escribe el primer mensaje.")}</p>}
        <div ref={endRef} />
      </div>
      <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const body = text.trim(); if (!body) return; setText(""); try { await send({ data: { token, toId: chat, body } }); load(); } catch (x) { err(x); setText(body); } }}>
        <Input className="h-11" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Mensaje…")} maxLength={1000} />
        <Button type="submit" size="icon" className="h-11 w-11 shrink-0" aria-label={t("Enviar")}><Send className="h-4 w-4" /></Button>
      </form>
    </div>
  );
}

function NumbersTab({ d }: { d: Dash }) {
  const t = useT();
  const won = d.draws.filter((x) => x.mine);
  return (
    <div className="space-y-5">
      {won.map((w) => (
        <div key={w.id} className="rounded-xl border-2 border-primary bg-primary/10 p-4 text-center">
          <Trophy className="mx-auto h-8 w-8 text-primary" />
          <p className="mt-1 font-display text-2xl">{t("¡Te ha tocado!")}</p>
          <p className="text-sm">{t("Número")} #{w.number}{w.prize ? ` · ${w.prize}` : ""}</p>
        </div>
      ))}
      <section>
        <h2 className="font-display text-xl">{t("Tus números")} ({d.tickets.length})</h2>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {d.tickets.map((t) => <div key={t.number} className="rounded-lg border bg-card py-3 text-center font-mono text-lg">#{t.number}</div>)}
        </div>
        {!d.tickets.length && <p className="mt-2 text-sm text-muted-foreground">{t("Cumple misiones para conseguir números.")}</p>}
      </section>
      {d.draws.length > 0 && (
        <section>
          <h2 className="font-display text-xl">{t("Números premiados")}</h2>
          <div className="mt-2 divide-y rounded-xl border bg-card">
            {d.draws.map((w) => <div key={w.id} className="flex justify-between p-3 text-sm"><span className="font-mono">#{w.number}</span><span className="text-muted-foreground">{w.prize ?? t("Premio")}</span></div>)}
          </div>
        </section>
      )}
    </div>
  );
}
