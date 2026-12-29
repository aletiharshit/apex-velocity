import {isIP} from 'node:net'

export function gateway(env=process.env){
 const prod=env.NODE_ENV==='production'
 const allowed=new Set((env.ALLOWED_ORIGINS||'').split(',').map(v=>v.trim()).filter(Boolean))
 if(prod&&!allowed.size)throw Error('Set ALLOWED_ORIGINS to the frontend HTTPS origin')
 for(const value of allowed){
   const u=new URL(value)
   if(u.origin!==value||!['http:','https:'].includes(u.protocol)||prod&&u.protocol!=='https:')
     throw Error('Expected an exact frontend origin without a trailing slash')
 }
 const quota=new Map()
 let until=0
 function check(req,upgrade=false){
   const origin=req.headers.origin
   if(origin&&!allowed.has(origin)){
     const host=req.headers.host
     const dev=!prod&&!allowed.size&&(origin==='http://'+host||origin==='https://'+host||
       /^http:\/\/(localhost|127\.0\.0\.1):(?:5173|4320)$/.test(origin))
     if(!dev)return 403
   }
   const match=req.url.includes('/matchmake')
   if(match){
     if(!/^\/matchmake\/(create\/race|(?:joinById|reconnect)\/[A-Z2-9]{6})(?:\?|$)/.test(req.url))return 404
     if(!['OPTIONS','POST'].includes(req.method))return 405
     if(req.method==='POST'){
       const size=Number(req.headers['content-length'])
       if(!Number.isInteger(size)||size<1||size>8192)return 413
     }
   }
   if(!match&&!upgrade&&!req.url.startsWith('/api/'))return 0
   const now=Date.now()
   if(now>=until){until=now+60000;quota.clear()}
   const forwarded=req.headers['x-forwarded-for']?.split(',').at(-1).trim()
   const ip=env.TRUST_PROXY==='1'&&isIP(forwarded)?forwarded:req.socket.remoteAddress
   const key=(match?'match':upgrade?'ws':'read')+ip
   if(!quota.has(key)&&quota.size>=20000)return 429
   const count=(quota.get(key)||0)+1
   quota.set(key,count)
   return count>(match?100:upgrade?60:300)?429:0
 }
 return {
   verifyClient:({req})=>check(req,true)===0,
   install(server){
     // Colyseus 0.16 installs its own request dispatcher in front of Express.
     const listeners=server.listeners('request')
     server.removeAllListeners('request')
     server.on('request',(req,res)=>{
       const status=check(req)
       res.setHeader('Vary','Origin')
       res.setHeader('X-Content-Type-Options','nosniff')
       if(status){res.writeHead(status);res.end();return}
       if(req.headers.origin)res.setHeader('Access-Control-Allow-Origin',req.headers.origin)
       if(req.url.startsWith('/api/')){
         res.setHeader('Cache-Control','no-store')
         if(req.method==='OPTIONS'){
           res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS')
           res.writeHead(204);res.end();return
         }
       }
       for(const listener of listeners)listener.call(server,req,res)
     })
   }
 }
}
