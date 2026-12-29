import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1024,height:600}})
 p.on('pageerror',e=>console.log(e.message))
 await p.goto(process.env.GAME_URL+'/?webgl')
 await p.getByText('Start time trial').click()
 const x=()=>p.evaluate(()=>Number(document.querySelector('svg circle[fill="#ff2037"]').getAttribute('cx')))
 await p.keyboard.down('w')
 await p.waitForFunction(()=>parseInt(document.querySelector('.speed b').innerText)>30)
 const start=await x()
 // Two edges delivered in a single render interval.
 await p.evaluate(()=>{for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code:'ArrowRight'}))})
 await p.waitForFunction(()=>parseInt(document.querySelector('.speed b').innerText)>90)
 const end=await x()
 console.log({start,end})
 if(!process.env.BASELINE)assert.ok(end>start)
 await p.keyboard.down('ArrowLeft')
 await p.waitForFunction(()=>Number(document.querySelector('svg circle[fill="#ff2037"]').getAttribute('cx'))< -1)
 await p.keyboard.up('ArrowLeft')
 await p.keyboard.down('d')
 await p.waitForFunction(()=>Number(document.querySelector('svg circle[fill="#ff2037"]').getAttribute('cx'))>0)
 console.log('left and right passed')
}finally{await b.close()}
