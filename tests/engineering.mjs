import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const origin=new URL(process.env.GAME_URL)
assert.equal(origin.hostname,'127.0.0.1')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 for(const device of ['keyboard','touch','gamepad']){
  const mobile=device==='touch'
  const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1120,height:630},hasTouch:mobile,isMobile:mobile})
  page.setDefaultTimeout(45000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  const button=name=>page.getByRole('button',{name,exact:true})
  await page.goto(origin.origin+'/?webgl')
  await button('Garage').click()
  await button('Car Setup').click()
  await button('Street Circuit').click()
  await button('Save for circuit').click()
  await button('Back').click()
  await button('Quick Race').click()
  await button('Car Setup').click()
  assert.equal(await button('Street Circuit').getAttribute('aria-pressed'),'true')
  await button('Cancel').click()
  await page.getByLabel('Number of Opponents').selectOption('0')
  await page.getByRole('button',{name:/Fuel consumption/}).click()
  await page.getByLabel('Starting fuel').press('ArrowRight')
  await button('Start Race').click()
  await page.locator('.clock').filter({hasText:'kg'}).waitFor()
  const summary=page.locator('.strategy34 summary')
  await summary.click()
  await page.getByRole('button',{name:/Fuel saving/}).click()
  await page.getByText(/Fuel saving · On/).waitFor()
  await summary.click()
  if(mobile){
   const cdp=await page.context().newCDPSession(page)
   const touchPoints=[]
   for(const name of ['GAS','ERS']){
    const rect=await button(name).boundingBox()
    assert.ok(rect)
    touchPoints.push({x:rect.x+rect.width/2,y:rect.y+rect.height/2,id:touchPoints.length})
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints})
   }
  }else if(device==='gamepad'){
   await page.evaluate(()=>{
    const buttons=Array.from({length:16},(_,i)=>({pressed:i===7||i===11,value:i===7||i===11?1:0}))
    Object.defineProperty(navigator,'getGamepads',{value:()=>[{axes:[0],buttons}]})
   })
  }else{
   await page.keyboard.down('w')
   await page.keyboard.down('o')
  }
  await page.waitForFunction(()=>document.querySelector('.strategy34 summary')?.textContent.includes('⚡'),null,{timeout:30000})
  await page.waitForFunction(()=>/ERS 9[0-9]%/.test(document.querySelector('.strategy34 summary')?.textContent||''))
  await page.screenshot({path:'tests/results/engineering-'+device+'.jpg'})
  console.log(device,await summary.innerText())
  assert.deepEqual(errors,[])
  await page.close()
 }
}finally{await browser.close()}
