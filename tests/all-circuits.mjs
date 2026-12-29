import {chromium} from 'playwright'
import {catalog} from '../packages/track-system/catalog.ts'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:768,height:432}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e)})
 await mkdir('apps/client/public/previews',{recursive:true})
 p.setDefaultTimeout(60000)
 await p.goto((process.env.GAME_URL||'http://127.0.0.1:2567')+'/?webgl')
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const shapes=new Set()
 for(const c of catalog){
 await click('Circuits')
 await p.locator('.pick').filter({hasText:c.name}).first().click()
 await p.getByRole('button',{name:/Start race/i}).click()
 await p.locator('.clock').filter({hasText:c.name}).waitFor()
 assert.equal(await p.locator('canvas').count(),1)
 shapes.add(await p.locator('svg polygon').getAttribute('points'))
 await p.keyboard.down('w')
 await p.waitForFunction(()=>Number(document.querySelector('.speed b')?.textContent)>35)
 await p.keyboard.up('w')
 await p.screenshot({type:'jpeg',quality:85,path:'apps/client/public/previews/'+c.id+'.jpg',timeout:12000})
 console.log('PASS',c.id,c.name,await p.evaluate(()=>Math.round(performance.memory?.usedJSHeapSize/1048576)))
 await click('Ⅱ');await click('Main menu')
 }
 assert.equal(errors.length,0)
 assert.equal(shapes.size,catalog.length)
 console.log('distinct',shapes.size)
}finally{await b.close()}
