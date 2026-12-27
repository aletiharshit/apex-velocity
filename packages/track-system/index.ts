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
function project(x: number, z: number,near?:number) {
  let best = Infinity,
    index = 0,
    offset = 0;
  for(let j=near===undefined?0:-18;j<(near===undefined?N:19);j++){const i=near===undefined?j:(near+j+N)%N;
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
  const seg=segments[index],next=segments[(index+1)%N]
 const t=Math.min(1,Math.max(0,((x-seg.x)*seg.tx+(z-seg.z)*seg.tz)/seg.len))
 return {index,offset,...seg,y:seg.y+(next.y-seg.y)*t,distance:Math.sqrt(best),pitch:-Math.atan2(next.y-seg.y,seg.len)}
}

const xs=road.map(p=>p.x),zs=road.map(p=>-p.z),x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,h=Math.max(...zs)-z
const span=Math.max(w,h),pad=span*.09
if(N%8||!road.length||segments.some(p=>!Number.isFinite(p.len)||p.len<.05||p.len>6))throw Error('Invalid circuit '+id)
return {id,buildings,sand,height,theme,road,segments,N,length,project,span,view:[x-pad,z-pad,w+2*pad,h+2*pad].join(' '),points:road.filter((_,i)=>i%3===0).map(p=>p.x+','+-p.z).join(' ')}
}
export type Circuit=ReturnType<typeof circuit>
export const ridge=circuit('ridge',ridgeRoad)
export const {N,road,segments,length,project}=ridge
