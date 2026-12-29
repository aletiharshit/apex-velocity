import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {
 for(const mobile of [false,true]){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1360,height:850},hasTouch:mobile})
 p.setDefaultTimeout(45000)
 const press=name=>p.getByRole('button',{name,exact:true}).click()
 const choose=p.getByLabel('Number of Laps')
 const start=p.getByRole('button',{name:/Start race/i})
 await p.goto(process.env.GAME_URL+'/?webgl')
 let previous=5
 for(const [name,value,n] of mobile?[['Monaco','gp',78]]:[['Ridge Circuit','3',3],['Monza','10',10],['Silverstone','custom',100],['Spa-Francorchamps','gp',44]]){
 await press('Circuits')
 await p.locator('.pick').filter({hasText:name}).first().click()
 await choose.waitFor()
 assert.equal(await choose.inputValue(),previous===100?'custom':String(previous))
 await choose.selectOption(value)
 if(value==='custom'){
 const input=p.getByRole('spinbutton',{name:/Custom laps/})
 for(const v of ['0','101','2.5','']){await input.fill(v);assert.ok(await start.isDisabled())}
 await input.fill(String(n))
 }
 await p.locator('.raceAction').filter({hasText:n+' LAPS'}).waitFor()
 assert.ok(await p.locator('.panel').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
 await p.screenshot({path:'tests/results/config-'+n+'.jpg'})
 await start.click()
 await p.locator('.clock').filter({hasText:'LAP 1/'+n}).waitFor()
 console.log(name,mobile?'touch':'desktop',n,'HUD OK')
 previous=n
 await press('Ⅱ');await press('Main menu')
 }
 await p.close()
 }
}finally{await browser.close()}
