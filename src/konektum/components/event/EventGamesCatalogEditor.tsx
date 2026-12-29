import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Dices } from "lucide-react";
import { toast } from "sonner";
import { konGamesAdminGet, konGamesAdminSaveCatalog } from "@/lib/kon-games.functions";
import { RetoGames } from "@/components/retos/RetoGames";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { gamesPath } from "@/konektum/lib/eventGames";

export default function EventGamesCatalogEditor({eventId}: {eventId:string}) {
 const get = useServerFn(konGamesAdminGet);
 const query = useQuery({queryKey:["kon-event-games",eventId],queryFn:()=>get({data:{eventId}})});
 if(query.isPending) return <p>Cargando juegos…</p>;
 if(query.isError) return <div role="alert">No se pudieron cargar los juegos. <Button onClick={()=>query.refetch()}>Reintentar</Button></div>;
 return <Editor eventId={eventId} data={query.data}/>;
}
function Editor({eventId,data}: {eventId:string;data:Awaited<ReturnType<typeof konGamesAdminGet>>}) {
 const client=useQueryClient();
 const saveFn=useServerFn(konGamesAdminSaveCatalog);
 const [enabled,setEnabled]=useState(data.event.games_catalog_enabled===true);
 const [note,setNote]=useState<string>(data.event.games_catalog_note||"");
 const [dirty,setDirty]=useState(false);
 const [copied,setCopied]=useState(false);
 const reload=()=>client.invalidateQueries({queryKey:["kon-event-games",eventId]});
 const save=useMutation({mutationFn:saveFn,onSuccess:async()=>{setDirty(false);await reload();toast.success("Catálogo de juegos guardado");},onError:()=>toast.error("No se pudo guardar el catálogo")});
 const path=gamesPath(data.event.language,data.event.slug||eventId);
 return <div className="space-y-4 rounded-lg border p-4">
  <div className="flex items-center justify-between gap-3"><Label className="flex items-center gap-2 text-base"><Dices className="h-4 w-4"/>Mostrar los juegos de este evento</Label><Switch checked={enabled} aria-label="Mostrar los juegos de este evento" onCheckedChange={v=>{setEnabled(v);setDirty(true);}}/></div>
  <RetoGames konektum eventId={eventId} eventTitle={data.event.name} slug={data.event.slug||eventId} games={data.games} montaje={data.montaje} reload={reload}/>
  <div className="space-y-2"><Label htmlFor="games-note">Nota para los participantes (opcional)</Label><Textarea id="games-note" value={note} maxLength={600} rows={3} onChange={e=>{setNote(e.target.value);setDirty(true);}}/><p className="text-xs text-muted-foreground">Se muestra tal cual la escribas, encima de los juegos.</p></div>
  <div className="flex flex-wrap gap-2"><Button disabled={!dirty||save.isPending} onClick={()=>save.mutate({data:{eventId,enabled,note}})}>{save.isPending?"Guardando…":"Guardar catálogo"}</Button><Button variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText(`https://kleff.es${path}`);setCopied(true);}catch{toast.error("No se pudo copiar el enlace");}}}>{copied?<Check className="mr-2 h-4 w-4"/>:<Copy className="mr-2 h-4 w-4"/>}Copiar enlace del catálogo</Button></div>
  {dirty&&<p className="text-xs text-muted-foreground">Hay cambios sin guardar en la visibilidad o la nota.</p>}
 </div>;
}
