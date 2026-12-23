import {build} from 'esbuild'
import fs from 'node:fs'
const readText=file=>fs.readFileSync(file,'utf8').replaceAll('\r\n','\n')
const js=(await build({entryPoints:['app.js'],bundle:true,write:false,minify:true,format:'iife',loader:{'.jpg':'dataurl','.webp':'dataurl','.png':'dataurl'}})).outputFiles[0].text
const font=fs.readFileSync('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2').toString('base64')
fs.writeFileSync('index.html',`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><link rel="icon" href="./icon-192.png"><meta name="application-name" content="Spaced"><title>Spaced — Room & packing planner</title><meta name="viewport" content="width=device-width, initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#faf8f3"><script>if(location.protocol.startsWith('http')){const link=document.createElement('link');link.rel='manifest';link.href='./manifest.webmanifest';document.head.append(link)}</script><style>@font-face{font-family:M;src:url(data:font/woff2;base64,${font})} ${readText('style.css')} ${readText('rooms.css')} ${readText('studio-ui.css')} ${readText('fresh.css')}</style><body><script>${js.replaceAll('</script','<\\/script')}</script></body></html>`)
import {createHash} from 'node:crypto'
const assets=['index.html','manifest.webmanifest','icon-192.png','icon-512.png']
const hash=createHash('sha256')
for(const file of assets)hash.update(fs.readFileSync(file))
fs.writeFileSync('sw.js',`const version='${hash.digest('hex').slice(0,16)}'
const files=${JSON.stringify(assets)}
`+readText('worker.js'))
await build({entryPoints:['recognize.js'],bundle:true,minify:true,format:'esm',outfile:'detector/vision.js'})
// Publish only the browser app and the on-device recognition assets.
fs.mkdirSync('dist',{recursive:true})
for (const path of [...assets,'sw.js','LICENSES.txt']) fs.copyFileSync(path,'dist/'+path)
fs.cpSync('detector','dist/detector',{recursive:true})
fs.copyFileSync('spaced-demo.mp4','dist/spaced-demo.mp4')
