import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const base=new URL(process.env.GAME_URL||'http://127.0.0.1:2602')
assert.equal(base.hostname,'127.0.0.1')
const phase=process.argv.includes('--baseline')?'baseline':'phase1'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
for(const mobile of [false,true]){
const p=await b.newPage({viewport:mobile?{width:844,height:390}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile})
await p.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort())
p.setDefaultTimeout(90000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const press=name=>p.getByRole('button',{name,exact:typeof name==='string'}).click()
const snap=label=>p.screenshot({path:'tests/results/'+phase+'-'+label+(mobile?'-touch':'')+'.jpg'})
await p.goto(base.origin+'/?webgl')
await p.getByText(/Start time trial/i).waitFor()
const startup=Math.round(await p.evaluate(()=>performance.now()))
const sample=()=>p.evaluate(async()=>{
 let a=[]
 for(let i=0;i<61;i++)a.push(await new Promise(requestAnimationFrame))
 const times=a.slice(1).map((t,i)=>t-a[i]).sort((a,b)=>a-b)
 return {fps:+(60000/(a[60]-a[0])).toFixed(1),p50:Math.round(times[29]),p95:Math.round(times[56]),heapMB:Math.round(performance.memory.usedJSHeapSize/1048576)}
})
const menu=await sample()
await snap('home')
await press(/Quick Race/i)
assert.equal(await p.locator('.lights').count(),0)
await p.getByLabel('Number of Opponents').selectOption('5')
await press('Start Race')
await p.locator('.lights').waitFor()
await p.locator('.lights').waitFor({state:'hidden'})
await p.keyboard.down('w')
await p.waitForFunction(()=>Number(document.querySelector('.speed b')?.textContent)>18)
await p.keyboard.up('w')
await snap('race')
console.log(JSON.stringify({phase,mobile,startup,menu,race:await sample(),errors}))
assert.deepEqual(errors,[])
await p.close()
}
}finally{await b.close()}
