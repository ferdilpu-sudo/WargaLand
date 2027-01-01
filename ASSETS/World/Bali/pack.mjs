import fs from 'node:fs'
import {build} from 'esbuild'
import {gzipSync} from 'node:zlib'
import {createRequire} from 'node:module'
const req=createRequire(import.meta.url)
const js=(await build({entryPoints:['world.js'],bundle:true,minify:true,write:false,format:'iife',define:{'import.meta.url':'location.href'}})).outputFiles[0].text
const font=fs.readFileSync(req.resolve('@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')).toString('base64')
const data=gzipSync(fs.readFileSync('Bali.glb'),{level:5}).toString('base64')
const html=fs.readFileSync('index.html','utf8').replace('<style>',()=>`<style>@font-face{font-family:'Inter Variable';src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900}`).replace('<script type="module" src="./world.js"></script>',()=>`<script type="application/octet-stream" id="data">${data}</script><script>${js.replaceAll('</script','<\\/script')}</script>`)
fs.writeFileSync(process.argv[2]||'WargaLand_Bali.html',html)
