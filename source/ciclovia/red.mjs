// Red vial del juego leída en Node, con sus nodos unidos, y casado de una línea de referencia contra ella.
import {existsSync,readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {sectorUrbano} from '../../dist/urbana.js'
import {sectoresNorte} from '../../dist/extensionNorte.js'
import {asignarNiveles} from '../../dist/desniveles.js'
const {hypot,ceil,round,min,max,abs}=Math
const celdas=new Map()
export function celda(id){
 if(!celdas.has(id)){
  const [i,j]=id.split('_').map(Number),f=new URL('../../dist/ciudad/'+(sectorUrbano(i,j)?'urbana/':sectoresNorte.has(id)?'norte/':'')+id+'.bin',import.meta.url)
  const d=existsSync(f)?JSON.parse(gunzipSync(readFileSync(f))):null
  // Como ciudad.js al abrirla: en los deprimidos cambia ejes y quita los reemplazados.
  if(d){asignarNiveles(d[0],id);d[0]=d[0].filter(v=>v[6]!==3)}
  celdas.set(id,d)
 }
 return celdas.get(id)
}
export const idCelda=(x,z)=>round(x/256)+'_'+round((z+115)/256)
export function celdasDe(lineas,vecinas=1){
 const ids=new Set()
 for(const l of lineas)for(let k=1;k<l.length;k++){
  const [a,b]=l[k-1],[c,d]=l[k],n=ceil(hypot(c-a,d-b)/50)||1
  for(let q=0;q<=n;q++){const [i,j]=idCelda(a+(c-a)*q/n,b+(d-b)*q/n).split('_').map(Number);for(let u=-vecinas;u<=vecinas;u++)for(let v=-vecinas;v<=vecinas;v++)ids.add((i+u)+'_'+(j+v))}
 }
 return [...ids]
}
// Aristas {a,b,w,c,n,s,L}: w semiancho, c clase, n nombre, s un solo sentido (de a hacia b). Las ciclorrutas (zona 7
// de la celda) entran con c=-1: por ahí va la ciclovía en la Alameda El Porvenir, donde no hay calle.
export function crearRed(ids){
 const nodos=[],aristas=[],rejilla=new Map(),mapa=new Map(),vistas=new Set(),C=32
 const nodo=(x,z)=>{
  const i=round(x),j=round(z)
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const n of rejilla.get((i+a)+'_'+(j+b))||[])if(hypot(nodos[n].x-x,nodos[n].z-z)<.35)return n
  const n=nodos.push({x,z,e:[]})-1,k=i+'_'+j;if(!rejilla.has(k))rejilla.set(k,[]);rejilla.get(k).push(n);return n
 }
 const ciclorrutas=id=>(celda(id)?.[2]||[]).filter(z=>z[0]===7).map(z=>[200,-1,'Alameda',z[1],0])
 for(const id of ids)for(const [w,c,n,p,s] of [...celda(id)?.[0]||[],...ciclorrutas(id)])for(let k=1;k<p.length;k++){
  const a=nodo(p[k-1][0]/10,p[k-1][1]/10),b=nodo(p[k][0]/10,p[k][1]/10),cl=min(a,b)+'_'+max(a,b)
  if(a===b||vistas.has(cl))continue
  vistas.add(cl)
  const A=nodos[a],B=nodos[b],e={i:aristas.length,a,b,w:w/100,c,n,s,L:hypot(A.x-B.x,A.z-B.z)},m=ceil(e.L/16)||1,S=new Set()
  aristas.push(e);A.e.push(e);B.e.push(e)
  for(let q=0;q<=m;q++)S.add(round((A.x+(B.x-A.x)*q/m)/C)+'_'+round((A.z+(B.z-A.z)*q/m)/C))
  for(const h of S){if(!mapa.has(h))mapa.set(h,[]);mapa.get(h).push(e)}
 }
 function cerca(x,z,r=45){
  const R=new Set(),i=round(x/C),j=round(z/C),m=ceil(r/C)+1,o=[]
  for(let a=-m;a<=m;a++)for(let b=-m;b<=m;b++)for(const e of mapa.get((i+a)+'_'+(j+b))||[])R.add(e)
  for(const e of R){const A=nodos[e.a],B=nodos[e.b],u=B.x-A.x,v=B.z-A.z,t=max(0,min(1,((x-A.x)*u+(z-A.z)*v)/(e.L*e.L))),X=A.x+u*t,Z=A.z+v*t,d=hypot(x-X,z-Z);if(d<r)o.push({e,t,d,x:X,z:Z})}
  return o.sort((a,b)=>a.d-b.d)
 }
 return {nodos,aristas,cerca}
}
function alcance(nodos,c,tope){
 const mismo=c.e.c<0
 const dist=new Map(),prev=new Map(),cola=[]
 const meter=(n,d,p)=>{if(d<=tope&&d<(dist.get(n)??1e9)){dist.set(n,d);prev.set(n,p);cola.push([d,n])}}
 meter(c.e.a,c.t*c.e.L,null);meter(c.e.b,(1-c.t)*c.e.L,null)
 while(cola.length){
  let m=0;for(let k=1;k<cola.length;k++)if(cola[k][0]<cola[m][0])m=k
  const [d,n]=cola[m];cola[m]=cola.at(-1);cola.pop()
  if(d>dist.get(n))continue
  for(const e of nodos[n].e)if(e.c<0===mismo)meter(e.a===n?e.b:e.a,d+e.L,n)
 }
 return {dist,prev}
}
export function medir(l){const s=[0];for(let k=1;k<l.length;k++)s.push(s[k-1]+hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]));return s}
export function enLinea(l,s,d){let i=1;while(i<l.length-1&&s[i]<d)i++;const L=s[i]-s[i-1]||1,t=max(0,min(1,(d-s[i-1])/L)),[a,b]=l[i-1],[c,e]=l[i];return [a+(c-a)*t,b+(e-b)*t,(c-a)/L,(e-b)/L]}
// Viterbi sobre muestras cada 25 m. `extra(c,co,s)` agrega costo a un candidato; un salto en línea recta entre
// calzadas que no se tocan (por el separador, en un cruce) se permite con multa.
export function casar(red,l,{paso=25,sigma=6,radio=45,beta=8,salto=26,ciclo=false,extra=()=>0}={}){
 const {nodos}=red,cerca=(x,z,r)=>red.cerca(x,z,r).filter(c=>ciclo?c.e.c<0:c.e.c>=0),sl=medir(l),total=sl.at(-1),n=max(1,round(total/paso)),capas=[]
 for(let k=0;k<=n;k++){
  const s=total*k/n,[x,z,u,v]=enLinea(l,sl,s)
  capas.push(cerca(x,z,radio).slice(0,16).map(c=>{const A=nodos[c.e.a],B=nodos[c.e.b],co=((B.x-A.x)*u+(B.z-A.z)*v)/c.e.L;return {...c,s,costo:(c.d/sigma)**2/2+(1-abs(co))*6+extra(c,co,s),v:Infinity}}))
 }
 for(const c of capas[0])c.v=c.costo
 for(let k=1;k<capas.length;k++){
  const rec=total/n
  if(!capas[k].length||!capas[k-1].length)throw Error('Sin calle cerca de '+enLinea(l,sl,total*k/n).slice(0,2).map(round))
  for(const c of capas[k-1]){
   const {dist,prev}=alcance(nodos,c,rec*3+120)
   for(const q of capas[k]){
    let d=1e9,fin=null
    if(q.e===c.e)d=abs(q.t-c.t)*q.e.L
    const da=(dist.get(q.e.a)??1e9)+q.t*q.e.L,db=(dist.get(q.e.b)??1e9)+(1-q.t)*q.e.L
    if(da<d-1e-6){d=da;fin=q.e.a}if(db<d-1e-6){d=db;fin=q.e.b}
    const recta=hypot(q.x-c.x,q.z-c.z),va=c.v+q.costo+abs(d-rec)/beta,vs=c.v+q.costo+salto+recta/beta
    if(min(va,vs)>=q.v)continue
    q.v=min(va,vs);q.de=c;q.camino=[];q.salta=vs<va
    if(!q.salta)while(fin!=null){q.camino.unshift(fin);fin=prev.get(fin)}
   }
  }
 }
 const R=[];for(let c=capas.at(-1).reduce((a,b)=>b.v<a.v?b:a);c;c=c.de)R.unshift(c)
 const P=[],poner=(x,z,w,salta)=>{const u=P.at(-1);if(u&&hypot(u[0]-x,u[1]-z)<.05)return;P.push([x,z,w,salta?1:0])}
 for(const c of R){for(const q of c.camino||[])poner(nodos[q].x,nodos[q].z);poner(c.x,c.z,0,c.salta)}
 // Semiancho de cada punto: el menor de las dos calles que une.
 const w=P.slice(1).map(([x,z,,salta],k)=>salta?1e9:cerca((x+P[k][0])/2,(z+P[k][1])/2,3)[0]?.e.w??1e9)
 P.forEach((p,k)=>{const m=min(w[k-1]??1e9,w[k]??1e9);p[2]=m<1e9?m:3.6})
 return P
}
