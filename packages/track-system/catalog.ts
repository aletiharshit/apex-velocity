import {maps} from './generated.ts'
import {ridge,circuit} from './index.ts'
export type Entry={id:string,name:string,country:string,flag:string,region:string,type:string,turns:number,difficulty:number,theme:string,metres:number,view:string,points:string,direction:string,version:string}
export const catalog:Entry[]=[{id:'ridge',name:'Ridge Circuit',country:'Fictional',flag:'🏁',region:'Original',type:'Permanent',turns:8,difficulty:2,theme:'ridge',metres:Math.round(ridge.length),view:ridge.view,points:ridge.points,direction:'Clockwise',version:'AV-01'},...maps]
export const entry=(id:string)=>catalog.find(c=>c.id===id)
export async function loadCircuit(id:string){
 if(id==='ridge')return ridge
 const meta=entry(id)
 if(!meta)throw Error('Unknown track')
 const response=await fetch('/circuits/'+id+'.json')
 if(!response.ok)throw Error('Circuit unavailable')
 return circuit(id,await response.json(),meta.theme)
}
