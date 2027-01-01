export const presets=['Automatic','Performance','Low','Medium','High','Ultra','Cinematic'] as const
export function preference(name:string|null){
  const index=presets.findIndex(p=>p===name)
  return index<0?0:index
}

// Index zero is a controller, never a physical level. Each step trades
// expensive secondary effects before large changes to render resolution.
export const budgets=[
  {scale:1.45,shadow:0,mirror:0,interval:0,rain:.36,trees:200,rows:7,idle:4},
  {scale:1.26,shadow:512,mirror:0,interval:0,rain:.50,trees:270,rows:9,idle:5},
  {scale:1.12,shadow:768,mirror:256,interval:3,rain:.72,trees:360,rows:10,idle:6},
  {scale:1,shadow:1024,mirror:384,interval:2,rain:1,trees:550,rows:12,idle:6},
  {scale:.8,shadow:2048,mirror:512,interval:1,rain:1,trees:900,rows:12,idle:10},
  {scale:.65,shadow:4096,mirror:512,interval:1,rain:1,trees:Infinity,rows:12,idle:12},
]
export type Budget=typeof budgets[number]

export class FrameBudget {
  level:number
  private elapsed=0
  private frames=0
  private slow=0
  private fast=0
  private cooldown=0
  readonly preset:number
  readonly mobile:boolean
  constructor(preset:number,mobile:boolean){
    this.preset=preset
    this.mobile=mobile
    this.level=preset===0?(mobile?1:3):preset-1
  }
  get current(){return budgets[this.level]}
  sample(ms:number,wet:boolean){
    if(this.preset!==0||!Number.isFinite(ms)||ms<=0||ms>250)return false
    if(this.cooldown>0){this.cooldown-=ms;return false}
    this.elapsed+=Math.min(ms,90)
    if(++this.frames<24||this.elapsed<1000)return false
    const mean=this.elapsed/this.frames
    this.elapsed=this.frames=0
    const target=wet||this.mobile?1000/30:1000/45
    this.slow=mean>target*1.08?this.slow+1:0
    this.fast=mean<target*.79?this.fast+1:0
    const ceiling=this.mobile?2:3
    const next=Math.max(0,Math.min(ceiling,this.level+(this.slow>=2?-1:this.fast>=5?1:0)))
    if(next===this.level)return false
    this.level=next
    this.fast=this.slow=0
    this.cooldown=4500
    return true
  }
}
