import {defineConfig,loadEnv} from 'vite'
export default defineConfig(({mode,command})=>{
  const env=loadEnv(mode,process.cwd(),'VITE_')
  const api=env.VITE_API_ORIGIN?.trim()
  const site=env.VITE_SITE_ORIGIN?.trim()||(process.env.VERCEL_PROJECT_PRODUCTION_URL?'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL:'')
  if(command==='build'&&process.env.VERCEL&&(!api||!site))throw Error('Configure VITE_API_ORIGIN and VITE_SITE_ORIGIN')
  for(const value of [api,site]){
    if(!value)continue
    const url=new URL(value)
    if(url.origin!==value||!['http:','https:'].includes(url.protocol)||process.env.VERCEL&&(url.protocol!=='https:'||['localhost','127.0.0.1','[::1]'].includes(url.hostname)))throw Error('Expected a bare HTTPS origin with no trailing slash')
  }
  return {define:{'import.meta.env.VITE_API_ORIGIN':JSON.stringify(api||'')},
    plugins:[{name:'public-preview',transformIndexHtml(html){return html.replaceAll('__PUBLIC_ORIGIN__',site)}}]}
})
