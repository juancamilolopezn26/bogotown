// node source/transmilenio/agregar.mjs carpeta-de-datos
// Suma rutas a dist/recorridosTM.js sin volver a trazar la red: van por los tramos que ya usan otras rutas y paran en los
// puestos ya medidos, en el vagón más cercano al que dice el GTFS. Los tramos no cambian, así que no hay que rehacer
// estructuras ni caminos. Las rutas también están en SERVICIOS de recorridos.py: al correrlo completo salen de allí.
// Lee gtfs/resumen.json (fuentes/gtfs.py) y las coordenadas de gtfs/stops.txt.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
// [ida, forma, vuelta, forma, ruta y sentido cuyo comienzo se comparte en cada punta]
const SERVICIOS=[['B75','14092','H75','14093',['C17','Portal Suba'],['F28','Portal Américas']]]
// Mismos identificadores que recorridos.py.
const ALIAS={90004:9000,90007:3011,90008:9005,90009:5010,90010:5009,90011:5008,90012:9118,90013:11007,90014:11006,90015:11008,90016:11009,4004:4100}
const GEMELAS={7111:12003,9110:14003}
const datos=process.argv[2],archivo=new URL('../../dist/recorridosTM.js',import.meta.url)
if(!datos)throw Error('Falta la carpeta de datos')
const {hypot,round,max,min}=Math

const texto=readFileSync(archivo,'utf8'),lista=n=>JSON.parse(texto.match(new RegExp(`const ${n}=(\\[\\n[\\s\\S]*?\\n\\])`))[1])
const T=lista('T'),N=JSON.parse(texto.match(/const N=(\{.*\})/)[1]),nuevas=new Set(SERVICIOS.flatMap(s=>[s[0],s[2]]))
const R=lista('R').filter(r=>!nuevas.has(r[0]))
const tramos=T.map(([,,v])=>{
 const p=[[v[0],v[1]]];let largo=0
 for(let i=2;i<v.length;i+=2){const [x,z]=p.at(-1);p.push([x+v[i],z+v[i+1]]);largo+=hypot(v[i],v[i+1])/100}
 const rumbo=([x,z],[X,Z])=>{const l=hypot(X-x,Z-z);return [(X-x)/l,(Z-z)/l]}
 return {de:p[0].join(),a:p.at(-1).join(),largo,entra:rumbo(p[0],p[1]),deja:rumbo(p.at(-2),p.at(-1))}
})
const sale=new Map()
tramos.forEach((t,i)=>{if(!sale.has(t.de))sale.set(t.de,[]);sale.get(t.de).push(i)})
// Puestos conocidos: tramo y metro dentro del tramo.
const puestos=new Map()
for(const [,,,,,ids,paradas] of R){
 let k=0,s=0
 for(const [id,d,x,z,...resto] of paradas){
  while(k<ids.length-1&&s+tramos[ids[k]].largo<d)s+=tramos[ids[k++]].largo
  if(!puestos.has(id))puestos.set(id,new Map())
  puestos.get(id).set([ids[k],round(x),round(z)].join(),{id,tramo:ids[k],m:d-s,x,z,resto})
 }
}
const stops=readFileSync(join(datos,'gtfs/stops.txt'),'utf8').replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(l=>[...l.matchAll(/("([^"]*)"|[^,]*)(,|$)/g)].map(m=>m[2]??m[1]))
const col=Object.fromEntries(stops[0].map((c,i)=>[c,i])),porId=new Map(stops.slice(1).map(s=>[s[col.stop_id],s]))
function sitio(i){
 const s=porId.get(String(i)),n=(+s[col.stop_lat]-4.6771797)*110585,e=(+s[col.stop_lon]+74.0526848)*110954,m=s[col.parent_station]||i
 return {id:ALIAS[m]??+m,nombre:s[col.stop_name],x:-.4579*n+.889*e,z:-.889*n-.4579*e}
}
// Camino más corto desde el final del tramo `i` a todos los demás.
const memoria=new Map()
function caminos(i){
 if(memoria.has(i))return memoria.get(i)
 const costo=new Map(),previo=new Map(),cola=[[0,i]]
 while(cola.length){
  cola.sort((a,b)=>b[0]-a[0])
  const [c,t]=cola.pop()
  if(t!==i&&c-tramos[t].largo>costo.get(t)+1e-6)continue
  for(const j of sale.get(tramos[t].a)??[]){
   // Un articulado no se devuelve en un nodo (igual que SIG en recorridos.py).
   if(tramos[t].deja[0]*tramos[j].entra[0]+tramos[t].deja[1]*tramos[j].entra[1]<-.25)continue
   // Lo que cuesta llegar al comienzo de `j`.
   if(c<(costo.get(j)??Infinity)){costo.set(j,c);previo.set(j,t);cola.push([c+tramos[j].largo,j])}
  }
 }
 const r={costo,previo};memoria.set(i,r);return r
}
function entre(a,b){
 if(a.tramo===b.tramo&&b.m>a.m)return {metros:b.m-a.m,ids:[]}
 const {costo,previo}=caminos(a.tramo)
 if(!costo.has(b.tramo))return {metros:Infinity}
 const ids=[b.tramo];let t=previo.get(b.tramo)
 while(t!==a.tramo){ids.push(t);t=previo.get(t)}
 return {metros:tramos[a.tramo].largo-a.m+costo.get(b.tramo)+b.m,ids:ids.reverse()}
}
// Programación dinámica por estaciones, como trazar() en recorridos.py. Las puntas son nodos: el comienzo de la ruta que
// se comparte y el de la que sigue.
function trazar(secuencia,desde,hasta){
 const ini=sale.get(desde).map(tramo=>({tramo,m:0})),fin=tramos.flatMap((t,tramo)=>t.a===hasta?[{tramo,m:t.largo}]:[])
 let capa=ini.map(p=>({p,costo:0,ids:[p.tramo],paradas:[]}))
 const avanzar=(ops,parada)=>ops.map(([p,extra])=>{
  let mejor=null
  for(const c of capa){
   const e=entre(c.p,p)
   if(c.costo+e.metros+extra<(mejor?.costo??Infinity))mejor={p,costo:c.costo+e.metros+extra,ids:[...c.ids,...e.ids],paradas:parada?[...c.paradas,{p,k:c.ids.length+e.ids.length-1}]:c.paradas}
  }
  return mejor
 }).filter(Boolean)
 for(const s of secuencia){
  const ops=[s.id,GEMELAS[s.id]].flatMap(i=>[...puestos.get(i)?.values()??[]]).map(p=>[p,hypot(p.x-s.x,p.z-s.z)]).map(([p,l])=>[p,2.2*max(0,l-12)])
  capa=avanzar(ops,true)
  if(!capa.length)throw Error('Sin puesto en '+s.nombre)
 }
 return avanzar(fin.map(p=>[p,0]),false).sort((a,b)=>a.costo-b.costo)[0]
}
const secuencias=JSON.parse(readFileSync(join(datos,'gtfs/resumen.json'),'utf8')).secuencias
const primero=([ruta,destino])=>{const r=R.find(r=>r[0]===ruta&&r[2]===destino);return tramos[r[5][0]].de}
const filas=[...R]
for(const [ida,f1,vuelta,f2,p1,p2] of SERVICIOS){
 const base=filas.length,A=primero(p1),B=primero(p2)
 const par=[[ida,f1,A,B],[vuelta,f2,B,A]].map(([ruta,forma,desde,hasta],k)=>{
  const q=secuencias.find(([a,b])=>a===ruta&&b===forma)[2].map(sitio)
  const r=trazar(q,desde,hasta),ac=[0]
  for(const i of r.ids)ac.push(ac.at(-1)+tramos[i].largo)
  const paradas=r.paradas.map(({p,k})=>[p.id,round((ac[k]+p.m)*100)/100,p.x,p.z,...p.resto])
  console.log(ruta,(ac.at(-1)/1000).toFixed(1),'km;',paradas.map(([id,,x,z],i)=>`${N[id]} ${hypot(x-q[i].x,z-q[i].z).toFixed(0)} m`).join(', '))
  return {ruta,de:q[0].id,a:q.at(-1).id,ids:r.ids,largo:ac.at(-1),paradas}
 })
 // Como en cortar(): si las dos paradas del portal quedan a menos de 60 m el bus espera una sola vez.
 par.forEach((r,k)=>{const o=par[1-k],u=o.paradas.at(-1);if(o.largo-u[1]+r.paradas[0][1]<=60)r.paradas.shift()})
 par.forEach((r,k)=>filas.push([r.ruta,N[r.de],N[r.a],base+(k+1)%2,0,r.ids,r.paradas]))
 // Intervalo con la misma cuenta de recorridos.py: un bus cada 280 m por carril entre todas las rutas que lo comparten.
 const veces=new Map();for(const r of filas)for(const i of r[5])veces.set(i,(veces.get(i)??0)+1)
 const ids=par.flatMap(r=>r.ids),largo=ids.reduce((s,i)=>s+tramos[i].largo,0)
 const cada=round(max(600,min(1900,280*ids.reduce((s,i)=>s+veces.get(i)*tramos[i].largo,0)/largo)))
 filas[base][4]=filas[base+1][4]=cada
 console.log('un bus cada',cada,'m,',round(largo/cada),'buses')
}
// Las filas que ya estaban quedan como las escribió Python.
const viejas=texto.match(/const R=\[\n([\s\S]*?)\n\]/)[1].split(',\n').filter(f=>!nuevas.has(JSON.parse(f)[0]))
writeFileSync(archivo,texto.replace(/const R=\[\n[\s\S]*?\n\]/,()=>'const R=[\n'+[...viejas,...filas.slice(R.length).map(f=>JSON.stringify(f))].join(',\n')+'\n]'))
