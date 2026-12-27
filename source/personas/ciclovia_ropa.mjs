// Ropa deportiva de la gente de la ciclovía. Parte de las personas de dist/calle (Rocketbox, MIT) y, punto por punto de su
// foto, decide si ahí va camiseta, licra, media, zapato o piel según el lugar del cuerpo que cubre. Conserva los pliegues
// de la foto. También ajusta la malla: la licra y la piel van pegadas al cuerpo, no con el volumen del pantalón original.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
import {abrirPersona} from '../../dist/modelosPersonas.js'
const {abs,min,max,hypot,floor,ceil,round,exp,sqrt}=Math
export const HUESOS=['Hips','Spine','Chest','Neck','Head','UpperArm_L','LowerArm_L','Hand_L','UpperArm_R','LowerArm_R','Hand_R',
 'UpperLeg_L','LowerLeg_L','Foot_L','UpperLeg_R','LowerLeg_R','Foot_R']
export const PADRE=[-1,0,1,2,3,2,5,6,2,8,9,0,11,12,0,14,15]
export const L=1024
const calle=new URL('../../dist/calle/',import.meta.url),cache=new Map()
export const suave=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
const mezcla=(a,b,t)=>a+(b-a)*t
export const brillo=(r,g,b)=>.299*r+.587*g+.114*b

export function persona(clave,tmp){
 if(cache.has(clave))return cache.get(clave)
 let d=readFileSync(new URL('gente/'+clave+'.bin',calle));if(d[0]===31)d=gunzipSync(d)
 d=Buffer.from(abrirPersona(d.buffer.slice(d.byteOffset,d.byteOffset+d.length)))
 const n=d.readUInt32LE(12),j=JSON.parse(d.subarray(20,20+n)),bin=d.subarray(28+n)
 const acc=i=>{
  const a=j.accessors[i],v=j.bufferViews[a.bufferView],o=bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0)
  const C={5126:Float32Array,5123:Uint16Array,5125:Uint32Array,5121:Uint8Array}[a.componentType],k={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]
  return new C(bin.buffer.slice(o,o+a.count*k*C.BYTES_PER_ELEMENT))
 }
 const p=j.meshes.find(m=>m.primitives[0].attributes.JOINTS_0).primitives[0],A=p.attributes,nodos=j.skins[0].joints.map(i=>j.nodes[i].name)
 const de=nodos.map(x=>HUESOS.indexOf(x)),hueso=acc(A.JOINTS_0).map(x=>de[x]),peso=Float32Array.from(acc(A.WEIGHTS_0))
 const local=HUESOS.map(h=>j.nodes.find(x=>x.name===h).translation||[0,0,0]),rep=[]
 HUESOS.forEach((_,i)=>rep.push(PADRE[i]<0?[...local[i]]:local[i].map((v,k)=>v+rep[PADRE[i]][k])))
 const v=j.bufferViews[j.images[0].bufferView],o=v.byteOffset||0,w=join(tmp,clave+'.webp'),s=join(tmp,clave+'.rgba')
 writeFileSync(w,bin.subarray(o,o+v.byteLength))
 execFileSync('ffmpeg',['-v','error','-y','-i',w,'-vf',`scale=${L}:${L},format=rgba`,'-f','rawvideo',s])
 const q={clave,P:acc(A.POSITION),N:acc(A.NORMAL),UV:acc(A.TEXCOORD_0),J:hueso,W:peso,I:Uint32Array.from(acc(p.indices)),rep,foto:readFileSync(s),extras:j.asset.extras}
 cache.set(clave,q);return q
}
export const pesoDe=(q,v,cuales)=>{let s=0;for(let k=0;k<4;k++)if(cuales.includes(q.J[4*v+k]))s+=q.W[4*v+k];return s}

// Islas de la foto: cada pedazo de tela o de piel que se pinta junto.
export function islas(q){
 const nv=q.P.length/3,p=Int32Array.from({length:nv},(_,i)=>i),raiz=i=>{while(p[i]!==i)i=p[i]=p[p[i]];return i}
 const porUV=new Map()
 for(let i=0;i<nv;i++){const k=round(q.UV[2*i]*8192)+'_'+round(q.UV[2*i+1]*8192);if(porUV.has(k))p[raiz(i)]=raiz(porUV.get(k));else porUV.set(k,i)}
 for(let t=0;t<q.I.length;t+=3){p[raiz(q.I[t])]=raiz(q.I[t+1]);p[raiz(q.I[t+2])]=raiz(q.I[t+1])}
 const id=new Map(),de=new Int32Array(nv),lista=[]
 for(let i=0;i<nv;i++){const r=raiz(i);if(!id.has(r)){id.set(r,lista.length);lista.push({v:[],t:[]})}de[i]=id.get(r);lista[de[i]].v.push(i)}
 for(let t=0;t<q.I.length;t+=3)lista[de[q.I[t]]].t.push(t)
 for(const s of lista){
  const m=k=>s.v.reduce((a,i)=>a+pesoDe(q,i,k),0)/s.v.length
  s.cabeza=m([4]);s.cuello=m([3,4]);s.mano=m([7,10]);s.pie=m([13,16]);s.brazo=m([5,6,8,9]);s.pierna=m([11,12,14,15]);s.tronco=m([0,1,2])
  s.y=s.v.reduce((a,i)=>a+q.P[3*i+1],0)/s.v.length
  s.caja=[1,1,0,0];for(const i of s.v){s.caja[0]=min(s.caja[0],q.UV[2*i]);s.caja[1]=min(s.caja[1],q.UV[2*i+1]);s.caja[2]=max(s.caja[2],q.UV[2*i]);s.caja[3]=max(s.caja[3],q.UV[2*i+1])}
 }
 return {de,lista}
}
// Coordenadas del cuerpo en reposo: a lo largo de brazo y pierna, 0 en el hombro o la cadera, 1 en el codo o la rodilla y 2 en la
// muñeca o el tobillo. `r` es el vector desde el hueso.
export function lugar(q,x,y,z,que){
 const s=x>=0===q.rep[5][0]>=0?0:3,[a,b,c]=(que==='brazo'?[5,6,7]:[11,12,13]).map(i=>q.rep[i+s])
 const p=[x,y,z],tramo=(u,v)=>{const d=v.map((k,i)=>k-u[i]),l=d[0]**2+d[1]**2+d[2]**2,t=p.reduce((r,k,i)=>r+(k-u[i])*d[i],0)/l;return {t,o:u.map((k,i)=>k+d[i]*t),l:sqrt(l)}}
 const A=tramo(a,b),B=tramo(b,c)
 const R=B.t>0&&A.t>.5?{...B,t:1+B.t}:A
 return {t:R.t,eje:R.o,r:p.map((k,i)=>k-R.o[i])}
}
// Radio del cuerpo a lo largo de la pierna y del brazo, en metros para una persona de 1,75.
const curva=(tabla,t)=>{let i=1;while(i<tabla.length-1&&tabla[i][0]<t)i++;const [a,b]=[tabla[i-1],tabla[i]];return mezcla(a[1],b[1],max(0,min(1,(t-a[0])/(b[0]-a[0]))))}
const PIERNA=[[0,.098],[.3,.088],[.7,.068],[1,.058],[1.15,.055],[1.32,.057],[1.55,.049],[1.8,.036],[2,.034]]
const BRAZO=[[0,.062],[.3,.052],[.7,.046],[1,.042],[1.25,.041],[1.6,.034],[1.9,.028],[2,.028]]

// Ajusta la malla al cuerpo. `ropa.pegada` = [pierna desde, brazo desde]: de ese punto hacia abajo queda del ancho del cuerpo.
export function ajustar(q,ropa,isla){
 const P=Float32Array.from(q.P),alto=q.rep[4][1]/1.6,nv=P.length/3
 for(const [que,desde,tabla,cuales,k] of [['pierna',ropa.pierna,PIERNA,[11,12,14,15],1],['brazo',ropa.brazo,BRAZO,[5,6,8,9],ropa.sexo?.86:1]]){
  if(desde==null)continue
  // Radio promedio de la prenda cada décimo de tramo: se corrige el promedio y se conserva la forma.
  const suma=new Float64Array(24),n=new Float64Array(24),datos=[]
  for(let v=0;v<nv;v++){
   const s=isla.lista[isla.de[v]],w=pesoDe(q,v,que==='pierna'&&s.pie<.5?[...cuales,13,16]:que==='brazo'&&s.mano<.5?[...cuales,7,10]:cuales);if(w<.35||s.pie>.5||s.mano>.5||s.cabeza>.5)continue
   const o=lugar(q,q.P[3*v],q.P[3*v+1],q.P[3*v+2],que),r=hypot(...o.r);if(o.t<0||o.t>2.15)continue
   const c=min(23,floor(o.t*10));suma[c]+=r;n[c]++;datos.push([v,o,r,c,w])
  }
  for(const [v,o,r,c,w] of datos){
   const ancho=(suma[c]+(suma[c-1]||0)+(suma[c+1]||0))/(n[c]+(n[c-1]||0)+(n[c+1]||0)),meta=curva(tabla,o.t)*alto*k*(que==='pierna'&&ropa.sexo?1.03:1)
   const f=mezcla(1,min(1.02,meta/ancho),suave(desde-.05,desde+.12,o.t)*suave(.35,.7,w)*(que==='pierna'?suave(.05,.3,o.t):1))
   // Sin puntas: lo que sobresale del promedio se acerca a él.
   const g=f<1?f*mezcla(1,ancho/r,.35):1
   for(let i=0;i<3;i++)P[3*v+i]=o.eje[i]+o.r[i]*g
   if(que==='pierna'&&o.t>1.1&&f<1)P[3*v+2]-=.012*suave(1.1,1.3,o.t)*(1-suave(1.5,1.9,o.t))*alto
  }
 }
 if(ropa.talle)for(let v=0;v<nv;v++){
  const w=pesoDe(q,v,[0,1,2]);if(w<.5)continue
  const y=(P[3*v+1]-q.rep[0][1])/(q.rep[2][1]-q.rep[0][1]),k=1-(1-ropa.talle)*suave(-.5,.1,y)*(1-suave(1.1,1.7,y))*w
  P[3*v]*=k;P[3*v+2]=(P[3*v+2]-q.rep[0][2])*k+q.rep[0][2]
 }
 return P
}

// Recorre la foto triángulo por triángulo: punto → lugar del cuerpo.
export function pintar(q,ropa,isla,piel){
 const f=Buffer.from(q.foto),mascara=new Uint8Array(L*L),visto=new Uint8Array(L*L),alto=q.rep[4][1]/1.6
 // Pliegues: el brillo de la foto frente a su propio desenfoque.
 const Y=new Float32Array(L*L);for(let i=0;i<L*L;i++)Y[i]=brillo(f[4*i],f[4*i+1],f[4*i+2])/255
 const medio=desenfocar(Y,14)
 const poner=(i,rgb,m)=>{f[4*i]=max(0,min(255,rgb[0]));f[4*i+1]=max(0,min(255,rgb[1]));f[4*i+2]=max(0,min(255,rgb[2]));f[4*i+3]=255;mascara[i]=round(m*255)}
 const grises=(v)=>[v*255,v*255,v*255]
 for(const s of isla.lista){
  if(s.cabeza>.5||s.cuello>.6)continue
  const zona=s.mano>.5?'mano':s.pie>.5?'pie':s.y<q.rep[11][1]+.03&&s.brazo<.3?'pierna':'arriba'
  s.zona=zona
  if(zona==='mano')continue
  let prom=0,np=0;for(const v of s.v){const x=min(L-1,floor(q.UV[2*v]*L)),y=min(L-1,floor(q.UV[2*v+1]*L));prom+=Y[y*L+x];np++}prom=max(.04,prom/np)
  for(const t of s.t){
   const id=[0,1,2].map(k=>q.I[t+k]),[a,b,c]=id.map(v=>[q.UV[2*v]*L-.5,q.UV[2*v+1]*L-.5]),area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
   if(!area)continue
   const lado=(p,r,x,y)=>((r[0]-p[0])*(y-p[1])-(r[1]-p[1])*(x-p[0]))/area,e=-1.5/sqrt(abs(area)+1)
   for(let y=max(0,floor(min(a[1],b[1],c[1]))-1);y<=min(L-1,ceil(max(a[1],b[1],c[1]))+1);y++)for(let x=max(0,floor(min(a[0],b[0],c[0]))-1);x<=min(L-1,ceil(max(a[0],b[0],c[0]))+1);x++){
    const wc=lado(a,b,x,y),wa=lado(b,c,x,y),wb=1-wa-wc
    if(wa<e||wb<e||wc<e)continue
    const i=y*L+x,dentro=wa>=0&&wb>=0&&wc>=0;if(visto[i]===2||visto[i]===1&&!dentro)continue
    visto[i]=dentro?2:1
    const p=[0,1,2].map(k=>q.P[3*id[0]+k]*wa+q.P[3*id[1]+k]*wb+q.P[3*id[2]+k]*wc),n=[0,1,2].map(k=>q.N[3*id[0]+k]*wa+q.N[3*id[1]+k]*wb+q.N[3*id[2]+k]*wc)
    const lisa=ropa.sinCinturon&&p[1]>q.rep[0][1]-.045*alto&&zona==='pierna',pliegue=lisa?1:max(.35,min(1.6,Y[i]/max(.03,medio[i])))
    const brazo=pesoDe(q,id[wa>.5?0:wb>.5?1:2],[5,6,7,8,9,10])
    const r=ropa.pinta({zona,p,n,pliegue,brazo,alto,Y:Y[i],prom,rgb:[f[4*i],f[4*i+1],f[4*i+2]],piel,grises,q,lugar:que=>lugar(q,...p,que),isla:s})
    if(r)poner(i,r[0],r[1])
   }
  }
 }
 return {foto:f,mascara}
}
export function desenfocar(Y,r){
 let a=Float32Array.from(Y)
 for(let paso=0;paso<2;paso++)for(const [dx,dy] of [[1,0],[0,1]]){
  const b=new Float32Array(L*L)
  for(let i=0;i<L;i++){
   let s=0;const at=k=>dx?i*L+max(0,min(L-1,k)):max(0,min(L-1,k))*L+i
   for(let k=-r;k<=r;k++)s+=a[at(k)]
   for(let k=0;k<L;k++){b[at(k)]=s/(2*r+1);s+=a[at(k+r+1)]-a[at(k-r)]}
  }
  a=b
 }
 return a
}
// Tono de piel: el promedio de las manos y del cuello de la foto de la cara.
export function tonoPiel(q,isla){
 const s=[0,0,0];let n=0
 for(const c of isla.lista)if(c.mano>.5)for(const v of c.v){const i=min(L-1,floor(q.UV[2*v+1]*L))*L+min(L-1,floor(q.UV[2*v]*L));for(let k=0;k<3;k++)s[k]+=q.foto[4*i+k];n++}
 const m=s.map(v=>v/n),g=brillo(...m);return m.map(v=>g+(v-g)*.84)
}

// ---- Prendas. Cada una devuelve [color, cuánto recibe el tinte de la instancia] o nada para dejar la foto.
const tela=(o,claro,fuerza=.6)=>o.grises(max(.05,min(.95,claro*o.pliegue**fuerza)))
const desnuda=(o,k=1)=>{const v=o.pliegue**.25*k*(.93+.07*suave(-.05,.05,o.n?.[2]??0));return [o.piel.map((c,i)=>c*v*(i===0?1:.985)),0]}
// Tenis: suela blanca, cordones y el color de la prenda (`claro` es un gris o un color).
const zapato=(o,claro)=>{
 const {p,alto}=o,y=p[1]/alto
 if(y<.022)return [o.grises(.86*o.pliegue**.3),0]
 if(y<.03)return [o.grises(.2),0]
 const cordon=abs(p[2]-.09*alto)<.045*alto&&y>.06&&(floor(p[2]/alto*110)&1)
 if(cordon)return [o.grises(.88),0]
 if(Array.isArray(claro)){const k=o.pliegue**.4*(p[2]<-.03*alto?.75:1);return [claro.map(v=>v*k),0]}
 return [tela(o,claro,.5),0]
}
export const prendas={
 // Ciclista de ruta: camiseta de manga corta, bicicletero negro, medias.
 licra:({manga=.78,muslo=.86,media=1.62,larga=false,zapatos=.12,franja=true}={})=>({sinCinturon:true,pierna:.12,brazo:larga?.1:.55,talle:.93,pinta(o){
  if(o.zona==='pie')return o.p[1]/o.alto>.085?[o.grises(.9*o.pliegue**.4),0]:zapato(o,zapatos)
  if(o.zona==='pierna'){
   const {t,r}=o.lugar('pierna')
   if(t>media)return [o.grises((t>media+.03?.9:.7)*o.pliegue**.3),0]
   if(t>muslo)return desnuda(o,t<muslo+.03?.8:1)
   if(t>muslo-.07)return [o.grises(.52),1]
   if(franja&&t>.1&&abs(r[2])<.02*o.alto&&abs(r[0])>.03)return [o.grises(.5),1]
   return [o.grises(.15*o.pliegue**.8),0]
  }
  const {t}=o.lugar('brazo')
  if(o.brazo>.5&&t>manga&&!larga)return desnuda(o,t<manga+.025?.8:1)
  if(o.brazo>.5&&t>manga-.06&&!larga)return [o.grises(.1),0]
  const y=(o.p[1]-o.q.rep[0][1])/(o.q.rep[3][1]-o.q.rep[0][1])
  // Cierre, cuello, costados oscuros y banda en el pecho.
  if(o.n[2]>.3&&abs(o.p[0])<.005&&y>.1)return [o.grises(.2),0]
  if(y>.985&&o.brazo<.4)return [o.grises(.1),0]
  if(o.brazo<.3&&abs(o.n[0])>.86&&y<.72)return [o.grises(.12*o.pliegue**.5),0]
  if(franja&&y>.62&&y<.7&&o.brazo<.35)return [o.grises(.93*o.pliegue**.4),0]
  if(o.n[2]<-.3&&y<.2&&y>.17)return [o.grises(.24),0]
  return [tela(o,.5,.55),1]
 }}),
 // Para correr: camiseta técnica y pantaloneta o licra larga, tenis.
 trote:({larga=true,manga=.8,corto=.72,licra=false,zapatos=.7,media=1.82,foto=false}={})=>({sinCinturon:true,pierna:licra?.12:corto-.02,brazo:larga||foto?null:manga-.05,talle:licra?.95:1,pinta(o){
  if(o.zona==='pie')return zapato(o,zapatos)
  if(o.zona==='pierna'){
   const {t,r}=o.lugar('pierna')
   if(licra)return abs(r[0])>.02&&abs(r[2])<.008&&t>.2?[o.grises(.62),0]:[o.grises(.5*o.pliegue**.75),1]
   if(t>media)return [o.grises(.85*o.pliegue**.3),0]
   if(t>corto)return desnuda(o,t<corto+.05?.72:1)
   if(t>corto-.03)return [o.grises(.8),0]
   if(abs(r[2])<.012&&abs(r[0])>.03&&t>.1)return [o.grises(.8*o.pliegue**.4),0]
   return [tela(o,.5,1),1]
  }
  if(foto)return [o.grises(max(.04,min(.97,.5*(o.Y/o.prom)**.9))),1]
  const {t}=o.lugar('brazo'),y=(o.p[1]-o.q.rep[0][1])/(o.q.rep[3][1]-o.q.rep[0][1])
  if(o.brazo>.5&&!larga&&t>manga)return desnuda(o,t<manga+.03?.8:1)
  if(o.brazo>.4&&larga&&t>1.9)return [o.grises(.3),0]
  if(o.brazo>.35&&abs(o.n[1])>.75&&o.n[1]>0&&t>.05)return [o.grises(.8*o.pliegue**.4),0]
  return [tela(o,.5,.7),1]
 }}),
 // Sudadera completa: buzo y pantalón de algodón.
 sudadera:({zapatos=.75,claroPantalon=.5}={})=>({pinta(o){
  if(o.zona==='pie')return zapato(o,zapatos)
  if(o.zona==='pierna'){const {t,r}=o.lugar('pierna');return t>.02&&abs(r[2])<.007&&abs(r[0])>.03?[o.grises(.86),0]:[tela(o,claroPantalon,1.05),1]}
  return [tela(o,.5,.85),1]
 }}),
 // La ropa de la foto, con la prenda de arriba lista para teñirse.
 calle:({tinte=1,zapatos=null}={})=>({pinta(o){
  if(o.zona==='pie')return zapatos!=null?zapato(o,zapatos):null
  if(o.zona==='pierna')return null
  return tinte?[o.grises(max(.04,min(.97,.5*(o.Y/o.prom)**.9))),1]:null
 }})
}
