import assert from 'node:assert/strict'
import {version} from '../packages/networking/protocol.ts'

const [web,api]=process.argv.slice(2)
for(const value of [web,api]){
  assert.ok(value,'Usage: node tests/public-site.mjs FRONTEND_ORIGIN BACKEND_ORIGIN')
  assert.equal(new URL(value).origin,value)
  assert.equal(new URL(value).protocol,'https:')
}
async function get(path,options={}){
  const r=await fetch(path,{signal:AbortSignal.timeout(20000),...options})
  assert.ok(r.ok,path+' returned '+r.status)
  return r
}
const html=await (await get(web)).text()
assert.ok(html.includes('<title>Apex Velocity</title>'))
assert.ok(html.includes(web+'/previews/ridge.jpg'))
assert.equal(await (await get(web+'/join/ABC234')).text(),html)
const module=html.match(/src="(\/assets\/index-[^"]+\.js)"/)?.[1]
assert.ok(module)
assert.ok((await (await get(web+module)).text()).includes(api),'Check VITE_API_ORIGIN and rebuild')
for(const path of ['/models/AV01-hero.glb','/models/ReadyOperator.glb','/models/AV01-mobile.glb','/circuits/it-1922.json','/av.svg']){
 const asset=await get(web+path,{method:'HEAD'})
 assert.ok(!asset.headers.get('content-type')?.includes('text/html'),path)
}
assert.equal((await (await get(api+'/health')).json()).version,version)
for(const path of ['/api/rooms','/api/times','/matchmake/create/race']){
 const r=await get(api+path,{method:path.startsWith('/matchmake')?'OPTIONS':'GET',headers:{Origin:web}})
 assert.equal(r.headers.get('access-control-allow-origin'),web)
}
console.log('Public HTML, invitation routing, frontend bundle, assets, server version and CORS passed. Run online.mjs separately for real rooms.')
