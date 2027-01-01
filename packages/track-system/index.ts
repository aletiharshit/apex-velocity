const anchors = [
  [0, 0],
  [0, 160],
  [25, 225],
  [120, 260],
  [210, 226],
  [236, 145],
  [205, 80],
  [130, 35],
  [135, -32],
  [250, -110],
  [246, -194],
  [170, -235],
  [50, -200],
  [0, -135],
];
const ridgeRoad = anchors.flatMap((_, i, a) =>
  Array.from({ length: 64 }, (_, j) => {
    const t = j / 64;
    function axis(k: number) {
      const [p, q, r, s] = [-1, 0, 1, 2].map(
        (n) => a[(i + n + a.length) % a.length][k],
      );
      return (
        q +
        0.5 *
          t *
          (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)))
      );
    }
    return { x: axis(0), z: axis(1) };
  }),
);
export function circuit(id:string,road:{x:number,z:number}[],theme='ridge'){
const N = road.length;
const buildings=['harbour','neon','oldtown','urban','skyline','metropolis','corniche','marina','palm'].includes(theme)
const sand=['desert','sand','marina','dunes','scrub','plateau','yamuna','texas','highveld'].includes(theme)
const height=({ardenne:42,alpine:32,yamuna:12,urban:15,valley:14,forest:24,texas:20,coastal:24,tuscany:18,park:10} as Record<string,number>)[theme]||0
function elevation(i:number){
 const t=i/N
 if(theme==='bridge')return 9*Math.exp(-(((i-2346)/41)**2))
 return height*Math.sin(Math.PI*t)**2*(.66+.31*Math.sin(6*Math.PI*t))
}
// Limit the envelope where nearby return straights share a wall.
const clearance=road.map((p,i)=>{
 let d=28
 if(['oldtown','harbour','island','palm'].includes(theme))
 for(let j=0;j<N;j++)if(Math.abs(j-i)>25&&Math.abs(j-i)<N-25&&Math.abs(road[j].x-p.x)<d&&Math.abs(road[j].z-p.z)<d)d=Math.min(d,Math.hypot(road[j].x-p.x,road[j].z-p.z))
 return d*.49
})
const segments = road.map(({ x, z }, i) => {
  const b = road[(i + 1) % N],
    dx = b.x - x,
    dz = b.z - z,
    len = Math.hypot(dx, dz);
  const wall=clearance[i]>13.7?14:clearance[i]
 return {x,z,len,tx:dx/len,tz:dz/len,y:elevation(i),wall,width:Math.min(8,wall-1.25)}
});
const length = segments.reduce((a, b) => a + b.len, 0);
// All layouts contain whole blocks of eight segments. Include the last
// endpoint and pad for projection roundoff at a shared vertex.
const bounds=Array.from({length:N/8},(_,block)=>{
  const points=Array.from({length:9},(_,j)=>segments[(block*8+j)%N])
  const xs=points.map(p=>p.x),zs=points.map(p=>p.z)
  return {left:Math.min(...xs)-1e-6,right:Math.max(...xs)+1e-6,
          low:Math.min(...zs)-1e-6,high:Math.max(...zs)+1e-6}
})
function project(x: number, z: number,near?:number) {
  let best = Infinity,
    index = 0,
    offset = 0;
  // The hint is a known point on the path. Use it as an upper bound
  // only, preserving original scan order and ties across the finish line.
  let radius=Infinity
  if(near!==undefined){
    const hint=segments[(near+N)%N]
    radius=(x-hint.x)**2+(z-hint.z)**2+1e-8
  }
  let i=near===undefined?0:(near-18+N)%N
  for(let remaining=near===undefined?N:37;remaining>0;){
    const b=bounds[i>>3],count=Math.min(remaining,8-(i&7))
    remaining-=count
    const bx=Math.max(0,b.left-x,x-b.right),bz=Math.max(0,b.low-z,z-b.high)
    const end=i+count
    if(bx*bx+bz*bz<=Math.min(radius,best)){
    for(;i<end;i++){
    const s = segments[i],
      dx = x - s.x,
      dz = z - s.z;
    const along = Math.min(s.len, Math.max(0, dx * s.tx + dz * s.tz));
    const d = (dx - along * s.tx) ** 2 + (dz - along * s.tz) ** 2;
    if (d < best) {
      best = d;
      index = i;
      offset = dx * s.tz - dz * s.tx;
    }
    }
    }
    i=end===N?0:end
  }
  const seg=segments[index],next=segments[(index+1)%N]
 const t=Math.min(1,Math.max(0,((x-seg.x)*seg.tx+(z-seg.z)*seg.tz)/seg.len))
 const station=pit.at[index]+t*seg.len
 const apron=station>=0&&station<=pit.length
 const divider=pit.divided(station)
 const right=apron?pit.outer(station):seg.wall
 return {index,offset,...seg,station,divider,right,apron,y:seg.y+(next.y-seg.y)*t,distance:Math.sqrt(best),pitch:-Math.atan2(next.y-seg.y,seg.len)}
}

const xs=road.map(p=>p.x),zs=road.map(p=>-p.z),x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,h=Math.max(...zs)-z
const span=Math.max(w,h),pad=span*.09
if(N%8||!road.length||segments.some(p=>!Number.isFinite(p.len)||p.len<.05||p.len>6))throw Error('Invalid circuit '+id)
// Fit a protected service apron to the straightest available 144 m.
let bestScore=Infinity,start=0,end=0
for(let i=0;i<N;i+=4){
 const a=segments[i]
 let score=0,j=i,d=0
 while(d<144&&j<N-1){
  const b=segments[j++]
  score+=Math.hypot(a.tx-b.tx,a.tz-b.tz)+(14-b.wall)*10
  d+=b.len
 }
 if(d>=144&&score<bestScore){start=i;end=j;bestScore=score}
 if(id==='ridge')break
}
const miles=[0]
for(const p of segments)miles.push(miles.at(-1)!+p.len)
const at=miles.map(d=>d-miles[start]), extent=at[end]
// Longitudinal station stays in main-track metres for common timing gates.
const limit=id==='mc-1929'||buildings?60:80
const bay=buildings?16:18
const split=at[at.findIndex(d=>d>=42)], merge=at[at.findIndex(d=>d>=extent-43)]
const smooth=(u:number)=>{const t=Math.min(1,Math.max(0,u));return t*t*(3-2*t)}
const center=(d:number)=>bay*smooth(d/split)*smooth((extent-d)/(extent-merge))
const outer=(d:number)=>14+(bay-10)*smooth(Math.min(d,extent-d)/32)
const divided=(d:number)=>d>=split&&d<=merge
function point(i:number,offset=center(at[i])){
 const a=segments[i]
 return {x:a.x+a.tz*offset,z:a.z-a.tx*offset,y:a.y}
}
const route=segments.slice(start,end+1).map((_,j)=>point(j+start))
const boxes=[0,-12,12,-24,24].map(delta=>extent/2+delta)
const portals=boxes.map(station=>{
 const i=at.findIndex(a=>a>=station)-1,p=segments[i],d=station-at[i]
 const x=p.x+bay*p.tz+p.tx*d,z=p.z-bay*p.tx+p.tz*d
 return {x,z,y:projectHeight(),tx:p.tx,tz:p.tz,half:2.1,entry:-4.8,exit:1}
 function projectHeight(){return p.y+(segments[i+1].y-p.y)*d/p.len}
})
const pit={portals,start,end,at,length:extent,limit,bay,split,merge,center,outer,divided,point,route,boxes}

// A contact patch centre is at most hypot(.795,1.854) metres
// from the chassis origin. Distance to the same segment set is
// 1-Lipschitz. Leave a margin for roundoff and the pit classification.
const asphaltRadius=Math.min(7.4,...segments.map(s=>s.width-.3))-2.02
return {asphaltRadius,pit,id,buildings,sand,height,theme,road,segments,N,length,project,span,view:[x-pad,z-pad,w+2*pad,h+2*pad].join(' '),points:road.filter((_,i)=>i%3===0).map(p=>p.x+','+-p.z).join(' ')}
}
export type Circuit=ReturnType<typeof circuit>
export const ridge=circuit('ridge',ridgeRoad)
export const {N,road,segments,length,project}=ridge
