import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1260,height:840},hasTouch:true})
await p.addInitScript(()=>{
 const pad={index:0,mapping:'standard',connected:true,id:'Test pad',axes:[0,0],buttons:Array.from({length:16},()=>({value:0,pressed:false}))}
 window.pad=pad;Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
})
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))});p.setDefaultTimeout(15000)
const click=name=>p.getByRole('button',{name,exact:true}).click()
await p.goto((process.env.GAME_URL||'http://127.0.0.1:2567')+'/?webgl')
await click('Settings');await click('Driving controls')

const first=p.locator('input[readonly]').first()
await first.press('s');await p.getByText('Key already assigned or reserved').waitFor()
await first.press('i')
await click('Automatic')
await p.screenshot({path:'tests/results/controls.jpg'})
await click('Apply & save');await p.reload()
await click('Settings');await click('Driving controls');assert.equal(await first.inputValue(),'KeyI')
await click('Back');await click('Back');await click(/Start time trial/)
await p.keyboard.down('i');await p.waitForFunction(()=>+document.querySelector('.speed b').textContent>10);await p.keyboard.up('i')
await p.evaluate(()=>{window.pad.buttons[7].value=1;window.pad.buttons[5].pressed=true})
await p.waitForFunction(()=>document.querySelector('.speed i').textContent==='2'&&+document.querySelector('.speed b').textContent>40)
await p.evaluate(()=>{window.pad.buttons[7].value=0;window.pad.buttons[5].pressed=false})
await click('Ⅱ');await click('Restart')
await p.setViewportSize({width:932,height:430})
const session=await p.context().newCDPSession(p)
const point=async(locator,id)=>{const box=await locator.boundingBox();return {x:box.x+box.width/2,y:box.y+box.height/2,id}}
const pts=[await point(p.locator('.touch button').last(),1),await point(p.locator('.touch button').nth(1),2)]
const touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
await touch('touchStart',pts)
await p.waitForFunction(()=>+document.querySelector('.speed b').textContent>12)
await touch('touchStart',[...pts,await point(p.locator('.shift button').last(),3)])

await p.waitForFunction(()=>document.querySelector('.speed i').textContent==='2')
await p.screenshot({path:'tests/results/touch-shift.jpg'})
await touch('touchEnd',[])
console.log('passed binding conflict, persistence, remapped throttle, simulated gamepad, multitouch gas + right + shift')
}finally{await b.close()}

