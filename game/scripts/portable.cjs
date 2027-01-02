const fs = require('fs'),
  z = require('zlib'),
  es = require('esbuild')
const files = ['warga.glb', 'male.glb', 'kids.glb', 'site.json', 'bali.jpg', 'region.bin', 'tejakula.bin']
const offline = `
import {settleAgenda} from './home/kitchen.ts'
import {apply} from './home/transition.ts'
import {start} from './home/state.ts'
import {now} from './home/clock.ts'
import {setShop,supply} from './home/warung.ts'
import {setProjects,record} from './home/terrace.ts'
export class Refused extends Error {}
export function connection(){
 const key='WargaLand.Pulang.offline.1',stall='WargaLand.Pulang.offline.warung',site='WargaLand.Pulang.offline.teras'
 function project(){
   try {return JSON.parse(localStorage.getItem(site))??undefined}
   catch {return undefined}
 }
 function shop(){
   try {return JSON.parse(localStorage.getItem(stall))??{stock:12,at:now(),reserved:0}}
   catch {return {stock:12,at:now(),reserved:0}}
 }
 function current(){
    try {return JSON.parse(localStorage.getItem(key))??start()}
    catch {throw new Refused('Izinkan penyimpanan lokal di browser untuk bermain.')}
 }
 const read=async()=>{const state=settleAgenda(current(),now());setShop(shop());const work=project();setProjects(work?[work]:[]);return {state,occupied:state.plot?[state.plot]:[]}}
 return {start:read,read,async act(command,version){
   const state=current()
   if(state.version!==version)throw new Refused('Progres berubah di tab lain.')
   const next=apply(state,command,now(),project())
   const changed=supply(shop(),state,next,now()),work=record(project(),state,next,now())
   try {
     localStorage.setItem(key,JSON.stringify(next))
     localStorage.setItem(stall,JSON.stringify(changed))
     if(work)localStorage.setItem(site,JSON.stringify(work))
   }
   catch{throw new Refused('Gagal menyimpan. Periksa izin penyimpanan browser.')}
   setShop(changed)
   setProjects(work?[work]:[])
   return next
 }}
}
export const api=connection()`
es.build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  format: 'iife',
  outdir: 'out',
  write: false,
  minify: true,
  loader: { '.woff2': 'dataurl' },
  plugins: [
    {
      name: 'offline',
      setup(b) {
        b.onLoad({ filter: /src[\\/]client\.ts$/ }, () => ({
          contents: offline,
          loader: 'ts',
          resolveDir: process.cwd() + '/src',
        }))
        b.onLoad({ filter: /view[\\/](models|atlas)\.ts$/ }, ({ path }) => {
          let contents = fs.readFileSync(path, 'utf8')
          for (const name of files)
            contents = contents.replaceAll("'/" + name + "'", 'assets["' + name + '"]')
          return { contents, loader: 'ts' }
        })
      },
    },
  ],
}).then(({ outputFiles }) => {
  const assetData = files.map((name) => [
    name,
    z.gzipSync(fs.readFileSync('public/' + name), { level: 9 }).toString('base64'),
  ])
  const get = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text
  // A missed replacement would ship a page that calls the server.
  if (!get('.js').includes('WargaLand.Pulang.offline.1') || get('.js').includes('/api/'))
    throw Error('Offline client was not embedded')
  const js = `(async()=>{
 const assets={}
 for(const [name,data] of ${JSON.stringify(assetData)}){
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 const type=name.endsWith('.jpg')?'image/jpeg':'application/octet-stream'
 assets[name]=URL.createObjectURL(new Blob([await new Response(stream).arrayBuffer()],{type}))
 }
 ${get('.js')}
 })().catch(e=>{console.error(e); document.querySelector('main').textContent='Tidak dapat memuat game. Gunakan Chrome atau Edge terbaru dengan WebGL 2 aktif.'})`
  const page = fs
    .readFileSync('index.html', 'utf8')
    .replace('Tejakula · Bali', 'Tejakula · Bali · Offline')
    .replace('</head>', () => '<style>' + get('.css') + '</style></head>')
    .replace(
      /<script .*?<\/script>/,
      () => '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>',
    )
  fs.writeFileSync('offline/WargaLand-Pulang.html', page)
})
