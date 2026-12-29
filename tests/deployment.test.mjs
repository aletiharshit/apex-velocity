import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {gateway} from '../apps/server/gateway.mjs'
import {records} from '../apps/server/records.mjs'
import {defaults} from '../packages/networking/protocol.ts'
import {catalog} from '../packages/track-system/catalog.ts'
import http from 'node:http'
import {once} from 'node:events'

const origin='https://av.example'
const env={NODE_ENV:'production',ALLOWED_ORIGINS:origin}
test('production requires exact TLS origins',()=>{
 for(const value of ['', '*','http://av.example','https://av.example/path'])assert.throws(()=>gateway({...env,ALLOWED_ORIGINS:value}))
 const access=gateway(env)
 const req={url:'/room/session',headers:{origin},socket:{remoteAddress:'192.0.2.1'}}
 assert.ok(access.verifyClient({req}))
 req.headers.origin+=' .foreign.example'
 assert.equal(access.verifyClient({req}),false)
})
test('origin, size, rate and method guards before matchmaking',async t=>{
 const server=http.createServer((req,res)=>res.end('ok'))
 gateway(env).install(server)
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const url='http://127.0.0.1:'+server.address().port+'/matchmake/create/race'
 const send=(method='POST',host=origin,body='{}')=>fetch(url,{method,headers:{origin:host},body:method==='POST'?body:undefined})
 assert.equal((await send('POST',origin+'.invalid')).status,403)
 assert.equal((await send('GET')).status,405)
 assert.equal((await send('POST',origin,'x'.repeat(8193))).status,413)
 const response=await send()
 assert.equal(response.headers.get('access-control-allow-origin'),origin)
 for(let i=1;i<100;i++)assert.equal((await send()).status,200)
 assert.equal((await send()).status,429)
})
test('existing lap data survives migration and race results persist',t=>{
 const dir=mkdtempSync(join(tmpdir(),'av-db-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const file=join(dir,'test.sqlite')
 const legacy=new DatabaseSync(file)
 legacy.exec("CREATE TABLE times(name TEXT,class TEXT,seconds REAL,stamp INTEGER); INSERT INTO times VALUES('Test','v1',85,1)")
 legacy.close()
 const store=records(file)
 assert.equal(store.read('v1').rows.length,1)
 store.finish('test',[{info:{name:'Guest',auto:true},finish:90,car:{lap:2}}],defaults)
 store.close()
 const db=new DatabaseSync(file,{readOnly:true})
 assert.equal(db.prepare('SELECT status FROM results').get().status,'finished')
 db.close()
})
test('all catalog entries have deployable circuit and preview files',()=>{
 for(const c of catalog){
   if(c.id!=='ridge')assert.ok(JSON.parse(readFileSync('apps/client/public/circuits/'+c.id+'.json','utf8')).length>10)
   assert.ok(readFileSync('apps/client/public/previews/'+c.id+'.jpg').length>1000)
 }
})
