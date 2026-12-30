import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.setDefaultTimeout(60000)
 await p.addInitScript(()=>localStorage.raceRules=JSON.stringify({contacts:false,red:false}))
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:2577/?webgl')
 await p.getByText(/Quick Race/i).click()
 await p.getByLabel('Number of Opponents').selectOption('5')
 await p.getByRole('button',{name:'Start Race',exact:true}).click()
 // Remain stationary on the racing line until race control detects the stranded vehicle.
 const banner=p.locator('.broadcast[data-phase="VSC"]')
 await banner.waitFor()
 await p.waitForTimeout(480)
 await p.screenshot({path:'tests/results/vsc-banner.jpg'})
 await p.keyboard.down('w')
 await p.waitForTimeout(3700)
 assert.ok(await banner.locator('small').evaluate(el=>el.offsetHeight<4))
 await p.screenshot({path:'tests/results/vsc-compact.jpg'})
 console.log('VSC',await banner.innerText())
}finally{await b.close()}
