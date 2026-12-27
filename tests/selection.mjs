import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1280,height:800}})
p.on('pageerror',console.error)
p.setDefaultTimeout(75000)
await p.goto(process.env.GAME_URL||'http://127.0.0.1:4320/?webgl')
const click=name=>p.getByRole('button',{name,exact:true}).click()
await click('Circuits')
await p.screenshot({path:'tests/results/circuits.jpg'})
for(const choice of process.argv.slice(2).concat('Ridge Circuit')){
await p.locator('.pick').filter({hasText:choice}).first().click()
await click(/Start race/i)
await p.locator('.speed b').waitFor()
await p.keyboard.down('w')
await p.waitForFunction(()=>Number(document.querySelector('.speed b').textContent)>25)
await p.keyboard.up('w')
console.log('Driving',choice,await p.locator('svg polygon').getAttribute('points').then(v=>v.slice(0,42)))
await p.screenshot({path:'tests/results/'+choice+'.jpg'})
await click('Ⅱ');await click('Main menu');await click('Circuits')
}
}finally{await b.close()}
