import type {Car} from './index.ts'
export const corners=['FL','FR','RL','RR']
export const bands=['#ff344d','#ffda35','#fff','#37d57d','#46a1ff']
const optimum=[96,90,86,77,69]
const life=[16000,24000,35000,19000,16500]
export function health(w:number){return w>=1?0:Math.ceil((1-w)*100-1e-10)||1}
export function pressure(c:Car,i:number){
 return ((i<2?24:22)+c.setup[5])*((c.temp[i]+273)/363)*(1-.78*c.mechanical*c.tyres[i])
}
export function thermalGrip(compound:number,heat:number){
 return 1-Math.min(.19,Math.max(0,Math.abs(heat-optimum[compound])-10)*.0035)
}
export function tyreGrip(c:Car,thermal=true){
 const worst=Math.max(...c.wear)
 const dry=[1.045,1,.96,.86,.76][c.compound],wet=[.61,.6,.57,.85,.95][c.compound]
 const water=c.water<0?Number(c.wet):c.water
 const inter=c.compound===3?.45*water*(1-water):0
 return (dry+(wet-dry)*water+inter)*
 (1-.18*worst-.29*worst**3)*(thermal?thermalGrip(c.compound,(c.temp[0]+c.temp[1]+c.temp[2]+c.temp[3])*.25):1)
}
export function degrade(c:Car,dt:number,v:number,lateral:number,braking:number,gas:number,offset:number,width:number){
 const compound=c.compound,km=v*dt/1000
 const wet=c.wet?1:0,road=c.water<0?(wet?20:38):c.roadTemp
 
 const load=1+.000045*v*v
 const slip=Math.abs(lateral)/22
 for(let i=0;i<4;i++){
 const front=i<2
 const transfer=Math.max(.45,1+(i%2?-1:1)*lateral*.015+(front?1:-1)*(braking*.25-gas*.12))
 const lock=front?Math.max(0,braking+.3*slip-.87+c.wear[i]*.22):0
 const spin=front?0:Math.max(0,gas+slip*.32-.8+c.wear[i]*.2)*Math.max(0,1-v/55)
 const stress=gas*(front?.05:.26)+braking*(front?.56:.21)+slip*.38+lock+spin
 const target=road+(Math.min(1,v/26)*39+stress*27+Math.abs(c.wheels[i].driveSlip)*11)*transfer+(!wet&&compound>=3?25:0)
 c.temp[i]+=dt*(target-c.temp[i])/[17,23,29,18,14][compound]
 if(!c.degradation)continue
 const heat=Math.max(0,c.temp[i]-optimum[compound])/40
 const pressureError=Math.abs(pressure(c,i)/(front?24:22)-1)
 const mismatch=wet&&compound<3?1.18:!wet&&compound>=3?2:1
 const damage=c.mechanical*c.tyres[i]
 const rate=(.58+stress+c.wheels[i].slip*.32)*transfer*c.wheels[i].wear*load*(1+heat+pressureError+.9*damage)*mismatch
 c.wear[i]=Math.min(1,c.wear[i]+km*1000/life[compound]*rate*(1+Math.max(0,c.wear[i]-.9)*12))
 }
 c.tyreMetres+=km*1000
}
export function reason(c:Car){
 const i=c.wear.findIndex(w=>w>=1)
 if(i>=0)return corners[i]+' tyre failure'
 if(c.fuel===0)return 'Fuel exhausted'
 if(!c.failures||!c.mechanical)return ''
 if(c.engine>=1)return 'Engine failure'
 if(c.suspension>=1)return 'Suspension failure'
 if(c.floor>=1)return 'Structural failure'
 return ''
}
