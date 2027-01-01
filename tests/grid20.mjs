import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
const url=new URL(process.env.GAME_URL)
assert.equal(url.hostname,'127.0.0.1')
const tag=process.argv.includes('--before')?'before':'after'
await mkdir('tests/results',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1120,height:630}})
p.setDefaultTimeout(180000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error'&&/shader|webgl|material|texture/i.test(m.text()))errors.push(m.text().slice(0,200))})
await p.addInitScript(()=>{
 const proto=WebGL2RenderingContext.prototype
 window.counts={calls:0,faces:0}
 for(const method of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']){
   const original=proto[method]
   proto[method]=function(...args){
    counts.calls++
    if(args[0]===4)counts.faces+=args[method.includes('Elements')?1:2]*(method.endsWith('Instanced')?args.at(-1):1)/3
    return original.apply(this,args)
   }
 }
})
const click=name=>p.getByRole('button',{name,exact:true}).click()
const measure=async label=>{
 const result=await p.evaluate(async()=>{
 const frame=()=>new Promise(requestAnimationFrame)
 for(let i=0;i<12;i++)await frame()
 const times=[await frame()]
 counts.calls=counts.faces=0
 for(let i=0;i<48;i++)times.push(await frame())
 const dt=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
 const c=document.querySelector('canvas')
 return {fps:+(48000/(times[48]-times[0])).toFixed(1),median:Math.round(dt[23]),p95:Math.round(dt[45]),calls:Math.round(counts.calls/48),triangles:Math.round(counts.faces/48),buffer:[c.width,c.height]}
 })
 console.log(tag,label,result)
 assert.ok(result.calls>0)
}
await p.goto(url.origin+'/?webgl')
for(const sky of ['0','2']){
 await click('Quick Race')
 await p.getByLabel('Number of Opponents').selectOption('19')
 await p.getByLabel('Starting Grid Position').selectOption('2')
 await p.getByLabel('Weather',{exact:true}).selectOption(sky)
 await click('Start Race')
 await p.locator('.clock').filter({hasText:'P20/20'}).waitFor()
 await p.keyboard.press('Escape')
 await p.getByText('PAUSED',{exact:true}).waitFor()
 await measure('grid-'+sky)
 await p.keyboard.press('Escape')
 await p.getByText('PAUSED',{exact:true}).waitFor({state:'hidden'})
 await p.locator('.lights').waitFor({state:'hidden'})
 await p.keyboard.down('w')
 await p.waitForFunction(()=>parseInt(document.querySelector('.speed b')?.innerText)>5,null,{timeout:30000}).catch(async e=>{console.log(await p.locator('body').innerText(),errors);throw e})
 await p.screenshot({path:'tests/results/grid-'+tag+'-'+sky+'.jpg'})
 await measure('moving-'+sky)
 await p.keyboard.up('w')
 await p.keyboard.press('Escape')
 await click('Main menu')
}
assert.deepEqual(errors,[])
}finally{await browser.close()}
