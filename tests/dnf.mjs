import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1280,height:760}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e);errors.push(e)})
 p.setDefaultTimeout(90000)
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 await p.goto((process.env.GAME_URL||'http://127.0.0.1:2572')+'/?webgl')
 await click('Settings');await click('Race simulation');await click('Professional simulation')
 await click('Back');await click('Back');await click(/Quick Race/i)
 await p.getByLabel('Number of Opponents').selectOption('5')
 await p.getByRole('button',{name:'Start Race',exact:true}).click()
 await p.keyboard.down('w')
 await p.locator('.tyregrid').waitFor()
 assert.equal(await p.locator('.tyregrid b').count(),4)
 await p.screenshot({path:'tests/results/tyres.jpg'})
 await p.getByText(/Race Retired/i).waitFor()
 await p.keyboard.up('w')
 await click('View Race Statistics')
 await p.screenshot({path:'tests/results/retirement.jpg'})
 await click('Spectate Race');await click('Next driver');await click('Chase')
 await p.screenshot({path:'tests/results/follow.jpg'})
 await click('Results');await click('Restart Race')
 await p.locator('.tyregrid').waitFor()
 assert.equal(errors.length,0)
 console.log('race, DNF, spectate, new attempt passed')
}finally{await b.close()}
