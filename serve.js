import http from 'node:http'
import fs from 'node:fs'
const types={...Object.fromEntries(fs.readdirSync(new URL('./detector/',import.meta.url)).map(n=>['detector/'+n,n.endsWith('.js')?'text/javascript':n.endsWith('.json')?'application/json':'application/octet-stream'])),'index.html':'text/html; charset=utf-8','manifest.webmanifest':'application/manifest+json','sw.js':'text/javascript','icon-192.png':'image/png','icon-512.png':'image/png'}
export function serve(port=4173){
 return http.createServer((req,res)=>{
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(!Object.hasOwn(types,file)){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':types[file],'Cache-Control':'no-cache'})
 fs.createReadStream(new URL(file,import.meta.url)).pipe(res)
 }).listen(port,'127.0.0.1')
}
if(import.meta.main)serve().on('listening',()=>console.log('Spaced is local at http://127.0.0.1:4173/ · Ctrl+C to stop'))
