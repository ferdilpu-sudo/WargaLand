"""Build the WargaLand Bali tile from the supplied DEMNAS/OSM archive."""
import sys,zipfile,json,struct,io,math,subprocess,tempfile
from collections import Counter
from pathlib import Path
import numpy as np
import scipy.ndimage as nd
from PIL import Image, ImageDraw
from shapely.geometry import shape
from shapely.ops import linemerge
from pyproj import Transformer
out=Path(__file__).resolve().parent
rng=np.random.default_rng(170764)
with zipfile.ZipFile(sys.argv[1]) as z:
 meta=json.loads(z.read('manifest.json'))
 features=json.loads(z.read('WargaLand_OSM.geojson'))['features']
 with tempfile.TemporaryDirectory() as tmp:
  tif=Path(tmp)/'dem.tif'
  tif.write_bytes(z.read('WargaLand_DEMNAS.tif'))
  subprocess.run(['gdal_translate','-q','-of','ENVI',str(tif),str(tif.with_suffix('.bin'))],check=True)
  dem=np.fromfile(tif.with_suffix('.bin'),'<f4').reshape(meta['height'],meta['width'])
assert np.isfinite(dem).all()
W,S,E,N=meta['bbox_wsen']
ny,nx=dem.shape
project=Transformer.from_crs(4326,32750,always_xy=True).transform
cx,cy=project((W+E)/2,(N+S)/2)
def uv(coords):
 a=np.asarray(coords)
 return (a[...,:2]-[W,N])/[E-W,S-N]
def metric(t):
 x,y=project(W+t[...,0]*(E-W),N+t[...,1]*(S-N))
 return np.stack([x-cx,cy-y],axis=-1)
def pixels(points):return [tuple(v) for v in (uv(points)*[nx,ny]).round().astype(int)]
def canvas():return Image.new('L',(nx,ny))
def paint(mask,poly,id):
 ctx=ImageDraw.Draw(mask)
 ctx.polygon(pixels(poly.exterior.coords),id)
 for hole in poly.interiors:ctx.polygon(pixels(hole.coords),0)
classes=['wood','scrub','grassland','farmland','orchard','residential','wetland']
land=canvas();water=canvas();road=canvas();rivers=canvas()
coast=[];lakes=[];paths=[];hydro=[];zones=[];building=None
for f in features:
 p=f['properties'];g=shape(f['geometry'])
 for part in getattr(g,'geoms',[g]):
  if part.geom_type=='Polygon':
   if p.get('natural')=='water':lakes.append((part,p.get('name')))
   if p.get('building'):building=part
   for k in ['natural','landuse']:
    if p.get(k) in classes:zones.append((classes.index(p[k])+1,part))
  elif part.geom_type=='LineString':
   if p.get('natural')=='coastline':coast.append(part)
   if 'highway' in p:
    rank={'trunk':5,'secondary':5,'trunk_link':5,'secondary_link':5,'tertiary':4,'residential':3,'unclassified':3,'living_street':3,'service':2,'track':2}.get(p['highway'],1)
    paths.append((rank,part))
   if 'waterway' in p:hydro.append((2 if p['waterway']=='river' else 1,part))
for k,p in sorted(zones,key=lambda a:a[0]):paint(land,p,k)
for k,l in sorted(paths,key=lambda a:a[0]):ImageDraw.Draw(road).line(pixels(l.coords),k,width=[0,1,1,1,2,3][k])
for k,l in hydro:ImageDraw.Draw(rivers).line(pixels(l.coords),k,width=k)
coastline=list(linemerge(coast).coords)
if coastline[0][0]>coastline[-1][0]:coastline.reverse()
ocean=coastline+[(E,N),(W,N)]
ImageDraw.Draw(water).polygon(pixels(ocean),1)
for i,(poly,name) in enumerate(lakes):paint(water,poly,i+2)
zone=np.array(land);wet=np.array(water);rd=np.array(road);river=np.array(rivers)
dist=nd.distance_transform_edt(wet==0).astype('f')
offshore=nd.distance_transform_edt(wet!=0).astype('f')
h=nd.gaussian_filter(dem,.95)
levels=[0,0]
for i,(_,name) in enumerate(lakes):
 values=dem[wet==i+2]
 levels.append(float(np.median(values)) if len(values) else 0)
for i in range(1,len(levels)):h[wet==i]=levels[i]
print('Water levels',levels,flush=True)
# Mesh in UTM metres, with a regular texture domain. Diagonal matches height sampling.
gx,gy=1008,672
V,U=np.mgrid[0:1:complex(gy+1),0:1:complex(gx+1)]
tex=np.stack([U,V],axis=-1)
XZ=metric(tex)
def read(a,t):return nd.map_coordinates(a,[t[...,1]*ny-.5,t[...,0]*nx-.5],order=1,mode='nearest')
H=read(h,tex)
def height(t):
 t=np.clip(t,0,1)*[gx,gy]
 k=np.minimum(t.astype(int),[gx-1,gy-1]);x,y=k[...,0],k[...,1];a,b=np.moveaxis(t-k,-1,0)
 return H[y,x]*(1-np.maximum(a,b))+H[y+1,x+1]*np.minimum(a,b)+H[y,x+1]*np.maximum(a-b,0)+H[y+1,x]*np.maximum(b-a,0)
def xyz(xz,y):return np.stack([xz[...,0],y,xz[...,1]],-1)
def pos(t):return xyz(metric(t),height(t))
# Relief colour, land use and procedural surface detail, baked at DEM resolution.
def field(w):
 t=rng.normal(size=(ny//w+2,nx//w+2)).astype('f')
 return np.asarray(Image.fromarray(t).resize((nx,ny),Image.Resampling.BICUBIC))
def blend(a,b,t):return a+(np.array(b,dtype='f')-a)*np.clip(t,0,1)[...,None]
z,x=np.gradient(h,8.32,8.27)
slope=np.hypot(z,x)
cloud=field(96);grain=field(3);fine=field(1)
alt=h+cloud*62+field(22)*27
base=blend(np.array([153,178,94],'f'),[75,137,82],alt/650)
base=blend(base,[122,163,78],(alt-780)/600)
base=blend(base,[179,167,111],(alt-1370)/370)
base=blend(base,[69,119,81],slope*1.1)
for k,rgb in enumerate([(43,104,73),(119,145,76),(180,183,96),(179,191,92),(96,144,73),(185,166,129),(55,132,108)],1):
 base=blend(base,rgb,(zone==k)*.75)
base=blend(base,[129,126,111],(slope-.57)*1.7)
base=blend(base,[230,205,151],(4.1-dist)/2.7)
shading=(1.0+.44*(x+.78*z)/np.sqrt(1+slope**2)+.045*grain+.029*fine+.036*cloud+.036*field(13))
shading+=np.clip((h-nd.gaussian_filter(h,8))*.009,-.16,.16)
shading+=np.clip((h-nd.gaussian_filter(h,25))*.003,-.12,.12)
# Contour-following crop strips
shading+=((zone==4)|(zone==5)|((zone==0)&(slope<.22)&(h<1300)))*np.sin(.47*h+cloud*1.3)*.071
base*=shading[...,None]
base=blend(base,[89,170,175],(river>0)*.83)
base=blend(base,[219,188,137],(rd>0)*.48)
base=blend(base,[248,223,172],(rd>=3)*.65)
sea=blend(np.array([59,192,184],'f'),[18,107,143],1-np.exp(-offshore/52))
sea=blend(sea,[17,71,112],offshore/690)
sea=blend(sea,[41,147,158],(wet>1)*.74)
sea=blend(sea,[200,248,222],np.exp(-offshore/2.85)*.98)
sea+=((np.sin(offshore*.38+.4*grain)*np.exp(-offshore/26)*8)+cloud*2+fine*1.3+field(27)*1.4)[...,None]
base[wet>0]=sea[wet>0]
# glTF binary writer
doc={'asset':{'version':'2.0','generator':'WargaLand | Bali 1707-64','copyright':'Elevations BIG DEMNAS | Map data © OpenStreetMap contributors, ODbL https://www.openstreetmap.org/copyright'},'scenes':[{'nodes':[]}],'scene':0,'nodes':[],'materials':[],'meshes':[],'bufferViews':[],'accessors':[]}
blob=bytearray()
def add(b):
 i=len(doc['bufferViews']);doc['bufferViews'].append(dict(buffer=0,byteOffset=len(blob),byteLength=len(b)))
 blob.extend(b);blob.extend(b'\0'*(-len(blob)%4));return i
def acc(a,typ='VEC3',idx=False,color=False):
 a=np.ascontiguousarray(a,dtype='u1' if color else '<u4' if idx else '<f4')
 d=dict(bufferView=add(a.tobytes()),componentType=5121 if color else 5125 if idx else 5126,count=len(a),type=typ)
 doc['bufferViews'][d['bufferView']]['target']=34963 if idx else 34962
 if color:d['normalized']=True
 if not idx and not color:d.update(min=a.min(0).tolist(),max=a.max(0).tolist())
 doc['accessors'].append(d);return len(doc['accessors'])-1
def mesh(name,P,F,C=None,T=None,mat=0):
 P=np.asarray(P).reshape(-1,3);F=np.asarray(F).reshape(-1,3).astype('i')
 assert np.isfinite(P).all() and F.min()>=0 and F.max()<len(P)
 A=dict(POSITION=acc(P))
 if T is not None:A['TEXCOORD_0']=acc(T.reshape(-1,2),'VEC2')
 if C is not None:
  colors=(np.clip(np.array(C)/255,0,1)**2.2*255).round()
  A['COLOR_0']=acc(np.column_stack((colors,np.full(len(colors),255))),'VEC4',color=True)
 normals=np.zeros_like(P,dtype='f')
 vec=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
 for j in range(3):np.add.at(normals,F[:,j],vec)
 normals/=np.maximum(np.linalg.norm(normals,axis=1)[:,None],1e-8)
 normals[np.linalg.norm(normals,axis=1)<.5]=[0,1,0]
 A['NORMAL']=acc(normals)
 doc['scenes'][0]['nodes'].append(len(doc['nodes']))
 doc['nodes'].append(dict(name=name,mesh=len(doc['meshes'])))
 doc['meshes'].append(dict(name=name,primitives=[dict(attributes=A,indices=acc(F.ravel(),'SCALAR',True),material=mat)]))
 print(name,len(P),len(F),flush=True)
for i,name in enumerate(['Arsitektur','Relief','Air','Jalur']):
 pbr=dict(roughnessFactor=.96 if i!=2 else .42,metallicFactor=0)
 if i in [1,2]:pbr['baseColorTexture']={'index':0}
 doc['materials'].append(dict(name=name,doubleSided=True,pbrMetallicRoughness=pbr))
# Draped ribbons, continuous at road vertices. Coordinates share the DEM diagonal.
def ribbons(rows,name,widths,palette):
 groups=[];ranks=[];cuts=[]
 for rank,line in rows:
  pts=uv(line.simplify(.000023).coords)
  n=np.maximum(1,np.ceil(np.linalg.norm(np.diff(pts,axis=0)*[27600,18250],axis=1)/19).astype(int))
  groups.append(pts);cuts.append(n);ranks.extend([rank]*len(n))
 count=np.concatenate(cuts)
 span=np.repeat(np.arange(len(count)),count)
 start=np.concatenate([p[:-1] for p in groups])[span]
 step=np.concatenate([np.diff(p,axis=0) for p in groups])[span]/count[span,None]
 start+=step*(np.arange(len(span))-np.repeat(np.cumsum(count)-count,count))[:,None]
 r=np.array(ranks)[span]
 width=np.array(widths)[r]
 tangent=step*[27600,18250]
 tangent/=np.maximum(1e-12,np.linalg.norm(tangent,axis=1)[:,None])
 side=tangent[:,::-1]*[-1,1]*width[:,None]/[55200,36500]
 extra=tangent*.38/[27600,18250]
 t=np.stack([start-side-extra,start+side-extra,start+step+side+extra,start+step-side+extra],axis=1)
 p=pos(t);p[:,:,1]+=.21 if name=='Sungai' else .42
 idx=np.arange(len(r))[:,None,None]*4+np.array([[0,1,2],[0,2,3]])
 mesh(name,p,idx,np.repeat(np.array(palette)[r],4,axis=0),mat=3)
ribbons(paths,'Jalan',[0,1.5,2.8,4.6,6,8.2],[[0]*3,[188,160,113],[194,164,124],[209,191,158],[208,188,150],[226,189,119]])
ribbons(hydro,'Sungai',[0,2.8,6.4],[[0]*3,[95,170,175],[64,158,183]])
# Sample OSM settlement polygons. Reject roof footprints on roads, water or steep slopes.
avoid=nd.distance_transform_edt((rd==0)&(river==0))*8.3
Y,X=np.where(((zone==6)|((zone==0)&(nd.maximum_filter(rd==3,size=9))))&(avoid>10)&(dist>3)&(slope<.32)&(avoid<72))
order=rng.permutation(len(X))
cells=set();homes=[]
for j in order:
 x,y=X[j],Y[j]
 key=(x//3,y//3)
 if key in cells:continue
 cells.add(key)
 if rng.random()<.48:homes.append((x,y))
print('House plots',len(homes))
P=[];F=[];C=[]
def flush(name):
 if len(P):mesh(name,P,F,C)
 P.clear();F.clear();C.clear()
def poly(verts,faces,col):
 n=len(P);P.extend(verts);C.extend([col]*len(verts))
 F.extend([(n+a,n+b,n+c) for a,b,c in faces])
sides=[(i,(i+1)%4,i+4) for i in range(4)]+[((i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
sides=[(a,c,b) for a,b,c in sides]+[(4,7,6),(4,6,5),(0,1,2),(0,2,3)]
def ring(x,y,z,w,d):
 return [(x-w,y,z-d),(x+w,y,z-d),(x+w,y,z+d),(x-w,y,z+d)]
def block(x,y,z,w,d,h,col):
 poly(ring(x,y,z,w,d)+ring(x,y+h,z,w,d),sides,col)
def roof(x,y,z,w,d,h,col):
 poly(ring(x,y,z,w,d)+ring(x,y+h,z,w*.38,d*.055),sides,col)
walls=[[228,199,147],[222,196,164],[204,164,121],[174,135,95]]
roofs=[[159,68,40],[184,81,41],[137,67,39],[202,108,62],[86,78,62],[126,73,51]]
# Density cap for the browser edition.
rng.shuffle(homes);homes=homes[:5200]
shadow=canvas();sd=ImageDraw.Draw(shadow)
for (px,py),(x,y,z) in zip(homes,pos((np.array(homes)+.5)/[nx,ny])):
 w=rng.uniform(4.5,7);d=rng.uniform(3,4.9);e=rng.uniform(3.3,5.5)
 block(x,y-3,z,w,d,e+3,walls[rng.integers(4)])
 roof(x,y+e,z,w+.77,d+.72,2.9,roofs[rng.integers(6)])
 if rng.random()<.019:
  for j in range(3):
   block(x,y+e+2.6+j*2,z,1.15,1.15,1.2,[128,77,39])
   roof(x,y+e+3.6+j*2,z,4-j,4-j,1.4,[63,61,49])
 sd.ellipse((px-1,py-1,px+1.7,py+1.6),135)
 if rng.random()<.13:
  block(x,y-2,z+7,5,.34,3.62,[146,99,68])
  for k in [-1,1]:block(x+k*5,y-2,z+4,.3,3,3.65,[164,109,78])
flush('Permukiman')
# A mapped water storage building.
pt=pos(uv(np.array(building.centroid.coords)))[0]
x,y,z=pt
w,d=np.maximum(1,np.ptp(metric(uv(building.exterior.coords)),axis=0)*.5)
block(x,y-2,z,w,d,5,[158,160,153]);block(x,y+3,z,w+.22,d+.22,.32,[101,114,115])
flush('Cubang 1 Kelompok Asah')
# Deterministic wooded patches and roadside orchard stands.
chance=np.choose(zone,[.55,1,.49,.12,.07,.68,.14,.14])
prob=chance*np.clip(.8+cloud*.16+grain*.32,.04,1)
mask=(dist>2)&(avoid>6)&(rng.random(dem.shape)<prob*.029)&(slope<1.2)
Y,X=np.where(mask)
which=rng.permutation(len(X))[:39000]
forest=np.stack([X[which],Y[which]],1)
leaf=[[29,88,58],[52,118,61],[68,132,68],[71,121,49],[104,148,59],[61,105,54],[101,140,70]]
for (px,py),(x,y,z) in zip(forest,pos((forest+rng.random(forest.shape))/[nx,ny])):
 if (px//3,py//3) in cells:continue
 size=rng.uniform(5,10)
 sd.ellipse((px-.4,py-.6,px+1.4,py+1.4),115)
 color=leaf[rng.integers(len(leaf))]
 # Low poly clustered crowns. A deeper base seats the tree on sloping terrain.
 verts=[(x,y-2,z),(x+1,y+size*1.84,z)]
 for j in range(5):
  a=j*math.tau/5+x
  verts.append((x+size*math.cos(a)*.84,y+size*.87,z+size*math.sin(a)*.84))
 poly(verts,[(j,2+(j-1)%5,1) for j in range(2,7)]+[(2+(j-1)%5,j,0) for j in range(2,7)],color)
flush('Pepohonan')
# Coastal coconut trees
Y,X=np.where((dist>1.4)&(dist<11)&(rd==0)&(rng.random(dem.shape)<.065))
palms=np.stack([X,Y],axis=1)
for x,y,z in pos((palms+.5)/[nx,ny]):
 h0=rng.uniform(9,16)
 poly(ring(x,y-2,z,.38,.38)+ring(x+1,y+h0,z,.19,.19),sides,[128,94,66])
 for k in range(7):
  a=math.tau*k/7+x;dx=math.cos(a);dz=math.sin(a)
  tx=x+1;ty=y+h0
  poly([(tx,ty,z),(tx+dx*3-dz,ty+1,z+dz*3+dx),(tx+dx*6,ty-1,z+dz*6),(tx+dx*3+dz,ty+1,z+dz*3-dx)],[(0,1,3),(1,2,3)],leaf[k])
flush('Kelapa')
base*=1-.48*nd.gaussian_filter(np.array(shadow,dtype='f'),.64)[...,None]/255
buf=io.BytesIO()
Image.fromarray(base.clip(0,255).astype('uint8')).save(buf,'JPEG',quality=94,subsampling=0)
doc['images']=[dict(bufferView=add(buf.getvalue()),mimeType='image/jpeg')]
doc['textures']=[dict(source=0,sampler=0)];doc['samplers']=[dict(wrapS=33071,wrapT=33071)]
# Index the water separately so the viewer can switch materials.
P0=xyz(XZ,H)
def grid(x,y):
 i=np.arange((x+1)*(y+1)).reshape(y+1,x+1)[:-1,:-1].ravel()
 return i[:,None,None]+np.array([[0,x+1,x+2],[0,x+2,1]])
faces=grid(gx,gy)
wm=read(wet,(tex[1:,1:]+tex[:-1,:-1])/2).ravel()>0
for flag,name in [(False,'DEMNAS'),(True,'Perairan')]:
 ids,indices=np.unique(faces[wm==flag].flatten(),return_inverse=True)
 mesh(name,P0.reshape(-1,3)[ids],indices,T=tex.reshape(-1,2)[ids],mat=2 if flag else 1)
# Cross section and plinth
edge=np.concatenate([P0[0,:-1],P0[:-1,-1],P0[-1,:0:-1],P0[:0:-1,0]])
for i,(x,y,z) in enumerate(edge):
 a,b,c=edge[(i+1)%len(edge)]
 for lo,hi,col in [(-390,-342,[53,50,54]),(-342,-305,[124,95,65]),(-305,-274,[76,63,54]),(-274,-231,[154,114,74]),(-231,-206,[115,83,54]),(-206,-150,[164,126,82]),(-150,-10,[127,96,63]),(-10,None,[116,96,68])]:
  poly([(x,lo,z),(a,lo,c),(a,b if hi is None else hi,c),(x,y if hi is None else hi,z)],[(0,2,1),(0,3,2)],col)
flush('Penampang')
def location(label,x,y):
 t=uv(np.array([[x,y]]))
 return dict(name=label,lon=x,lat=y,position=pos(t)[0].round(2).tolist())
pois=[location(*p) for p in [('Tejakula',115.34365,-8.1217),('Yeh Mampeh',115.36009,-8.1542495),('Gunung Penulisan',115.3339613,-8.2017447),('Danau Batur',115.4162,-8.2394),('Tajun',115.2560986,-8.1328616),('Bukit Catu',115.4668013,-8.1980015),('Palisan',115.3776032,-8.1339333),('Kutuh',115.3207067,-8.1648259)]]
info=dict(originUTM50S=[cx,cy],bounds=meta['bbox_wsen'],places=pois,houses=len(homes),palms=len(palms),features=len(features),terrainGrid=[gx,gy],source='BIG DEMNAS 1707-64, © OpenStreetMap contributors (ODbL)',assumedCRS='EPSG:4326',maxElevation=float(dem.max()))
doc['asset']['extras']=info
doc['buffers']=[dict(byteLength=len(blob))]
js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
(out/'Bali.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(js)+len(blob),len(js),b'JSON')+js+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
(out/'bali.json').write_text(json.dumps(info,indent=2))
print(info)
