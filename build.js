import {build} from 'esbuild'
import fs from 'node:fs'
const js=(await build({entryPoints:['app.js'],bundle:true,write:false,minify:true,format:'iife'})).outputFiles[0].text
const font=fs.readFileSync('node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2').toString('base64')
fs.writeFileSync('index.html',`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><title>Spaced — Will it fit?</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>@font-face{font-family:M;src:url(data:font/woff2;base64,${font})} ${fs.readFileSync('style.css')}</style><body><script>${js.replaceAll('</script','<\\/script')}</script></body></html>`)
