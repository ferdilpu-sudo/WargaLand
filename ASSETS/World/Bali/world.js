import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createIcons,Layers,MapPin,Plus,Minus,Scan,Box,Map,Play,X,Mountain,Waves,Trees,House,Pause} from 'lucide'
const $=id=>document.getElementById(id)
const icons=()=>createIcons({icons:{Layers,MapPin,Plus,Minus,Scan,Box,Map,Play,X,Mountain,Waves,Trees,House,Pause}})
const stories=[
 ['house','Pasar garam','Mulai perjalanan di pasar pesisir. Tukar garam dengan benih dari dataran tinggi dan cari kabar tentang saluran air yang mengering.'],
 ['waves','Jejak air','Ikuti suara air terjun. Temukan tanda pada batu di hulu untuk membuka jalur perbaikan saluran desa.'],
 ['mountain','Pos pengamatan','Dari punggung gunung, petakan celah di antara bukit dan kirim tanda ke penjaga kebun sebelum kabut turun.'],
 ['waves','Dermaga kaldera','Temui awak perahu dan antarkan benih ke kebun tepi danau. Kumpulkan catatan musim untuk dibawa kembali ke pasar.'],
 ['trees','Kebun lereng','Bantu kelompok tani menyusun giliran pengairan. Hasil panen pertama menjadi bekal untuk perjalanan melintasi bukit.'],
 ['mountain','Jalur perbukitan','Periksa jalur pengangkut hasil kebun setelah hujan dan tandai bagian yang perlu diperkuat.'],
 ['waves','Persinggahan nelayan','Bantu nelayan memperbaiki jaring. Perahu yang kembali membawa kiriman garam untuk para petani.'],
 ['trees','Bengkel bambu','Rakit talang bambu untuk membawa air melintasi parit. Bawa hasilnya ke kelompok tani di Tajun.']]
async function main(){
 icons()
 const canvas=$('relief'),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,140000)
 const orbit=new OrbitControls(cam,canvas)
 orbit.maxPolarAngle=1.28;orbit.screenSpacePanning=false;orbit.minZoom=.67;orbit.maxZoom=125
 const light=new T.DirectionalLight(0xffefd4,1.95)
 light.position.set(-4,7,-3)
 scene.add(light,new T.HemisphereLight(0xfffaff,0xe6d9c0,1.87))
 const embedded=$('data')
 const bytes=embedded?await new Response(new Blob([Uint8Array.from(atob(embedded.textContent),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():await (await fetch(new URL('./Bali.glb',import.meta.url))).arrayBuffer()
 const file=await new GLTFLoader().parseAsync(bytes,'')
 const world=file.scene,{places,terrainGrid:[nx,ny]}=file.parser.json.asset.extras
 scene.add(world)
 const get=name=>world.getObjectByName(name)
 // Use a coarser, continuous relief mesh at regional scale.
 const geo=new T.PlaneGeometry(1,1,nx/3,ny/3)
 for(const name of ['DEMNAS','Perairan']){
  const {uv,position}=get(name).geometry.attributes
  for(let i=0;i<uv.count;i++){
   const x=Math.round(uv.getX(i)*nx),y=Math.round(uv.getY(i)*ny)
   if(x%3||y%3)continue
   const j=y/3*(nx/3+1)+x/3
   geo.attributes.position.setXYZ(j,position.getX(i),position.getY(i),position.getZ(i))
   geo.attributes.uv.setXY(j,uv.getX(i),uv.getY(i))
  }
 }
 geo.computeVertexNormals()
 const regional=new T.Mesh(geo,get('DEMNAS').material);world.add(regional)
 const groups=[['Nama lokasi'],['Permukiman','Permukiman','Cubang_1_Kelompok_Asah'],['Vegetasi','Kelapa','Pepohonan'],['Jalan','Jalan'],['Aliran air','Sungai']]
 const enabled=groups.map(()=>true),drawer=$('drawer'),info=$('info')
 let width,flat=false,height=2.35,selected=-1,move,timer,frame,menu
 const vec=(...args)=>new T.Vector3(...args)
 // Share vertex buffers across spatial batches. Only visible batches reach the GPU.
 for(const obj of [...world.children]){
  if(!obj.isMesh||obj===regional||obj.geometry.index.count<30000)continue
  const g=obj.geometry,idx=g.index.array,pos=g.attributes.position.array
  const bins=Array.from({length:96},()=>[])
  for(let i=0;i<idx.length;i+=3){
   const j=idx[i]*3
   const x=T.MathUtils.clamp(Math.floor(pos[j]/2400)+6,0,11)
   const z=T.MathUtils.clamp(Math.floor(pos[j+2]/2400)+4,0,7)
   bins[x+12*z].push(idx[i],idx[i+1],idx[i+2])
  }
  const group=new T.Group();group.name=obj.name
  for(const bin of bins){
   if(!bin.length)continue
   const part=new T.BufferGeometry()
   part.attributes=g.attributes;part.setIndex(bin)
   const box=new T.Box3(),v=vec()
   for(const j of bin)box.expandByPoint(v.fromArray(pos,3*j))
   part.boundingSphere=box.getBoundingSphere(new T.Sphere())
   group.add(new T.Mesh(part,obj.material))
  }
  world.remove(obj);world.add(group)
 }
 const point=i=>vec(...places[i].position).multiply(vec(1,world.scale.y,1))
 const pins=places.map(({name},i)=>{
  const b=document.createElement('button');b.className='pin'
  b.innerHTML='<span><i data-lucide="'+stories[i][0]+'"></i>'+name+'</span>'
  b.onclick=()=>visit(i);$('pins').append(b);return b
 })
 icons()
 function draw(){
  frame=0
  if(move){
   const t=Math.min(1,(performance.now()-move.start)/move.ms),u=t*t*(3-2*t)
   orbit.target.lerpVectors(move.from,move.to,u)
   cam.position.copy(orbit.target).add(move.dir.clone().lerp(move.end,u).normalize().multiplyScalar(50000))
   cam.zoom=Math.exp(T.MathUtils.lerp(Math.log(move.z),Math.log(move.zoom),u))
   cam.updateProjectionMatrix();orbit.update()
   if(t===1)move=null
   else request()
  }
  const detail=width/cam.zoom<7200
  document.body.classList.toggle('near',cam.zoom>1.2)
  regional.visible=!detail
  get('DEMNAS').visible=get('Perairan').visible=detail
  groups.forEach(([, ...names],i)=>names.forEach(n=>{if(get(n))get(n).visible=enabled[i]&&detail&&!flat}))
  renderer.render(scene,cam)
  const used=[]
  for(const i of [0,3,2,5,4,1,6,7].sort((a,b)=>(b===selected)-(a===selected))){
   const p=point(i).project(cam),x=(p.x+1)*innerWidth/2,y=(1-p.y)*innerHeight/2
   const b=pins[i],w=b.offsetWidth/2
   const visible=enabled[0]&&x>w+6&&x<innerWidth-w-6&&y>75&&y<innerHeight-72&&!used.some(([a,c,d])=>Math.abs(x-a)<w+d+8&&Math.abs(y-c)<53)
   b.style.visibility=visible?'visible':'hidden'
   if(visible){used.push([x,y,w]);b.style.left=x+'px';b.style.top=y+'px'}
   b.classList.toggle('selected',i===selected)
  }
  $('needle').style.transform='rotate('+orbit.getAzimuthalAngle()+'rad)'
  const m=width/cam.zoom/innerWidth,s=[10,20,50,100,200,500,1000,2000,5000,10000,20000].filter(v=>v/m<=125).pop()||10
  $('scale').style.width=s/m+'px';$('km').textContent=s>=1000?s/1000+' km':s+' m'
  $('readout').textContent=(8.16753+orbit.target.z/110600).toFixed(3)+'° LS · '+(115.375+orbit.target.x/110200).toFixed(3)+'° BT'
 }
 function request(){if(!frame)frame=requestAnimationFrame(draw)}
 function dir(){return flat?vec(0,1,.00001):vec(-.26,.84,1)}
 function fly(to,zoom,end=cam.position.clone().sub(orbit.target),ms=850){
  move={start:performance.now(),ms,from:orbit.target.clone(),to:to.clone(),dir:cam.position.clone().sub(orbit.target).normalize(),end:end.normalize(),zoom:T.MathUtils.clamp(zoom,.67,125),z:cam.zoom}
  request()
 }
 function stop(){clearTimeout(timer);timer=null;$('trip').innerHTML='<i data-lucide="play"></i>Tur';icons()}
 function close(){stop();selected=-1;info.hidden=true;request()}
 function visit(i,tour=false){
  if(!tour)stop()
  drawer.hidden=true;selected=i;info.hidden=false
  const [icon,title,story]=stories[i]
  info.innerHTML='<div class="row"><div class="caps">'+title+'</div><button aria-label="Tutup" class="icon"><i data-lucide="x"></i></button></div><h2>'+places[i].name+'</h2><p>'+story+'</p><small>Ide misi · '+Math.round(places[i].position[1])+' m dpl</small>'
  info.querySelector('button').onclick=close;icons()
  fly(point(i),width/(tour?4200:1800),dir(),1300)
 }
 function tour(i){
  visit(i,true)
  timer=setTimeout(()=>i<7?tour(i+1):reset(),6800)
  $('trip').innerHTML='<i data-lucide="pause"></i>Jeda';icons()
 }
 $('trip').onclick=()=>timer?stop():tour((selected+1)%8)
 function panel(id){
  if(menu===id&&!drawer.hidden){drawer.hidden=true;return}
  menu=id;drawer.hidden=false;stop()
  drawer.innerHTML='<div class="row"><h2>'+(id==='layers'?'Lapisan':'Lokasi')+'</h2><button class="icon" aria-label="Tutup"><i data-lucide="x"></i></button></div>'
  drawer.querySelector('button').onclick=()=>drawer.hidden=true
  if(id==='places')places.forEach((p,i)=>{
   const b=document.createElement('button');b.className='item'
   b.innerHTML='<i data-lucide="'+stories[i][0]+'"></i>'+p.name+'<small>'+Math.round(p.position[1])+' m</small>'
   b.onclick=()=>visit(i);drawer.append(b)
  })
  else{
   groups.forEach(([label],i)=>{
    const row=document.createElement('label');row.innerHTML='<input type="checkbox">'+label
    const input=row.firstChild;input.checked=enabled[i];input.onchange=()=>{enabled[i]=input.checked;request()};drawer.append(row)
   })
   const box=document.createElement('div')
   box.innerHTML='<p>Detail 3D muncul saat diperbesar dalam mode relief. Jejak jalan dan sungai tetap ada di tekstur dasar.</p><label>Relief <input type="range" min="1" max="3" step=".05" value="'+height+'"><output>'+height+'×</output></label>'
   box.querySelector('input').oninput=e=>{height=+e.target.value;box.querySelector('output').value=height+'×';if(!flat){world.scale.y=height;if(selected>=0)fly(point(selected),cam.zoom,undefined,100);request()}}
   drawer.append(box)
  }
  icons()
 }
 for(const id of ['places','layers'])$(id).onclick=()=>panel(id)
 function mode(map){
  flat=map;orbit.enableRotate=!map;world.scale.y=flat?.025:height
  $('flat').classList.toggle('active',flat);$('persp').classList.toggle('active',!flat)
 }
 function reset(){close();drawer.hidden=true;mode(false);fly(vec(0,800,0),1,dir())}
 $('reset').onclick=reset
 for(const id of ['flat','persp'])$(id).onclick=()=>{stop();mode(id==='flat');const t=orbit.target.clone();t.y=selected>=0?point(selected).y:flat?0:800;fly(t,cam.zoom,dir())}
 $('north').onclick=()=>fly(orbit.target,cam.zoom,flat?dir():vec(0,.84,1))
 $('plus').onclick=()=>fly(orbit.target,cam.zoom*1.8,undefined,330)
 $('minus').onclick=()=>fly(orbit.target,cam.zoom/1.8,undefined,330)
 orbit.addEventListener('change',request)
 orbit.addEventListener('start',()=>{stop();move=null;drawer.hidden=true})
 canvas.ondblclick=e=>{
  const ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),cam)
  const hit=ray.intersectObjects(regional.visible?[regional]:[get('DEMNAS'),get('Perairan')])[0]
  if(hit){close();fly(hit.point,cam.zoom*3)}
 }
 window.onkeydown=e=>{if(e.key==='Escape'){close();drawer.hidden=true}}
 function resize(){
  const w=innerWidth,h=innerHeight
  width=Math.max(35100,24200*w/h)
  cam.left=-width/2;cam.right=-cam.left;cam.top=width*h/w/2;cam.bottom=-cam.top;cam.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h)
  const bg=$('contour'),c=bg.getContext('2d');bg.width=w;bg.height=h
  c.strokeStyle='#43675213'
  for(let j=-500;j<w+550;j+=17){
   c.beginPath()
   for(let y=0;y<h;y+=3)c.lineTo(j+.28*y+60*Math.sin(y/126+j/203)+30*Math.sin(y/65-j/120),y)
   c.stroke()
  }
  request()
 }
 mode(false);orbit.target.set(0,800,0);cam.position.copy(orbit.target).add(dir().normalize().multiplyScalar(50000));orbit.update()
 window.onresize=resize;resize();$('loading').hidden=true
}
main().catch(e=>{console.error(e);$('loading').textContent='Gagal memuat medan. Periksa berkas GLB dan dukungan WebGL 2.'})
