import {describe,it,expect} from "vitest";
import {alphabeticalGames,linkedLibraryGame} from "./kon-games";
import {montajeAccess,applyMontajeDraft,checklistGroups} from "./retos";
describe("juegos de Konektum como Misiones",()=>{
 it("ordena alfabéticamente juegos propios y externos por defecto",()=>{
  const games=[{id:"z",title:"Zooloretto"},{id:"c",title:"Catan"},{id:"a",title:"Ázul"}];
  expect(alphabeticalGames(games).map(g=>g.title)).toEqual(["Ázul","Catan","Zooloretto"]);
  expect(games[0]?.title).toBe("Zooloretto");
 });
 it("no introduce ningún tope de juegos",()=>{
  const games=Array.from({length:1500},(_,i)=>({id:String(i),title:`Juego ${i}`}));
  expect(alphabeticalGames(games)).toHaveLength(1500);
 });
 it("la ubicación sigue al juego exacto y no confunde ediciones o cambios de nombre",()=>{
  const library=[{id:"old",title:"Nombre cambiado",shelf:"A"},{id:"new",title:"Nombre original",shelf:"D"}];
  expect(linkedLibraryGame({library_id:"old"},library)?.shelf).toBe("A");
  expect(linkedLibraryGame({library_id:null},library)).toBeUndefined();
 });
 it("requiere contraseña o enlace activo y rechaza el enlace renovado",()=>{
  const s={enabled:true,password:"CLAVE1",token:"nuevo",fails:0,failAt:null};
  expect(montajeAccess(s,{key:"antiguo"})).toBe("locked");
  expect(montajeAccess(s,{password:"clave1"})).toBe("ok");
  expect(montajeAccess({...s,enabled:false},{key:"nuevo"})).toBe("off");
 });
 it("añade, quita y marca solo los cambios del borrador",()=>{
  const draft={removed:["a"],added:[{title:"Catan"}],marks:{b:true}};
  expect(applyMontajeDraft([{id:"a",title:"Azul",montaje_done:false},{id:"b",title:"Dixit",montaje_done:false}],draft)).toEqual([
   {id:"b",title:"Dixit",montaje_done:true,unsaved:false},{id:"new:catan",title:"Catan",montaje_done:false,unsaved:true}
  ]);
 });
 it("agrupa el montaje por ubicación y deja al final los juegos que hay que traer",()=>{
  expect(checklistGroups([{title:"Z",group:"Estantería A"},{title:"Externo",group:null},{title:"A",group:"Estantería A"}]).map(([group,games])=>[group,games.map(g=>g.title)])).toEqual([
   ["Estantería A",["A","Z"]],["No están en la ludoteca (hay que traerlos)",["Externo"]]
  ]);
 });
});
