/** One stable alphabetic order for administration and participant catalogues. */
export function alphabeticalGames<G extends {title:string;id:string}>(games: G[]): G[] {
 return [...games].sort((a,b)=>a.title.localeCompare(b.title,"es",{sensitivity:"base",numeric:true})||a.id.localeCompare(b.id));
}
/** Locations are bound to the exact club game, never guessed by title. */
export function linkedLibraryGame<G extends {id:string}>(game: {library_id?:string|null}, library:G[]):G|undefined {
 return game.library_id ? library.find(g=>g.id===game.library_id) : undefined;
}
