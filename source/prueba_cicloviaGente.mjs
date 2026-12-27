// La gente de la ciclovía: que toda clase, variante y gesto tenga pose; que los pies caigan en los pedales y las manos en los
// puños; que nada salga con números rotos y que quepa en su presupuesto.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
import {abrir,esNino,gente,secuencias} from '../dist/cicloviaGente.js'
import {esqueleto} from '../dist/cicloviaPoses.js'
globalThis.createImageBitmap=async()=>({width:2048,height:2048,close(){}})
const red=globalThis.fetch;globalThis.fetch=async u=>u.protocol==='file:'?new Response(await readFile(u)):red(u)
const crudo=readFileSync(new URL('../dist/calle/ciclovia.bin',import.meta.url)),d=gunzipSync(crudo),datos=()=>d.buffer.slice(d.byteOffset,d.byteOffset+d.length)
assert(crudo.length<1.3*1024*1024,'ciclovia.bin pesa '+crudo.length)

// ---- Los niños: sólo en su bicicleta o en la silla, las dos clases que anuncia esNino
const q=abrir(datos()),bicis={},sueltos={};for(const p of q.piezas)(p.grupo==='bici'?bicis:sueltos)[p.nombre]=p
for(const f of q.figuras)assert.equal(f.nino,f.usos.every(u=>['nino','nina','silla'].includes(u)),f.clave+': niño fuera de su bicicleta')
assert(q.figuras.some(f=>f.nino&&!f.pc)&&['biciNino','biciSilla'].every(clase=>esNino({clase}))&&!['bici','corre','trota','camina','patina','patineta','perro'].some(clase=>esNino({clase})))
// ---- Contacto con la bicicleta
const ayudas={...bicis,silla:sueltos.sillaNino,patin:sueltos.patin,patineta:sueltos.patineta},cerca=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const girar=(A,v)=>[0,1,2].map(r=>A[3*r]*v[0]+A[3*r+1]*v[1]+A[3*r+2]*v[2])
let peorPie=0,peorMano=0,peorPiso=0
for(const f of q.figuras){
 const e=esqueleto(f.rep,f.agarre),D=f.rep[5][0]>0?0:3
 for(const [nombre,hacer,k=1] of secuencias(q,f,e,ayudas)){
  const [modo,b]=nombre.split('.'),A=bicis[b]?.anclas;let i=0;const cuadros=[...hacer()]
  for(const P of cuadros){
   assert(P.J.flat().concat(P.R.flat()).every(Number.isFinite),f.clave+' '+nombre)
   if(A&&modo!=='espera')for(const s of [1,-1]){
    const h=s>0?11+D+2:16-D,t=2*Math.PI*i/cuadros.length,y=A.biela[0]+s*A.largoBiela*Math.cos(t)+A.altoPedal,z=A.biela[1]-s*A.largoBiela*Math.sin(t)
    const bola=[0,-f.rep[h][1],-.118*e.alto],p=P.J[h].map((v,j)=>(v+girar(P.R[h],bola)[j])*k),error=cerca(p,[s*A.pedalX,y,z])
    if(error>peorPie)peorPie=error;assert(error<.035,`${f.clave} ${nombre} pie a ${(error*100).toFixed(1)} cm del pedal`)
    if(s>0&&(modo==='bebe'||modo==='saluda'))continue
    const a=s>0?5+D:8-D,o=f.rep[a+2],c=f.rep[a+1],l=cerca(o,c),x=(o[0]-c[0])/l,w=(o[1]-c[1])/l,g=[x*f.agarre[0]-Math.abs(w)*Math.sign(o[0])*f.agarre[1],w*f.agarre[0]-Math.abs(x)*f.agarre[1],0]
    const m=P.J[a+2].map((v,j)=>(v+girar(P.R[a+2],g)[j])*k),falta=cerca(m,s>0?A.punoDer:A.punoIzq)
    if(falta>peorMano)peorMano=falta;assert(falta<.04,`${f.clave} ${nombre} mano a ${(falta*100).toFixed(1)} cm del puño`)
   }
   if(!A&&modo!=='silla'&&modo!=='patina'&&modo!=='patineta'){const y=Math.min(P.J[13][1],P.J[16][1])-f.rep[13][1];peorPiso=Math.max(peorPiso,-y)}
   i++
  }
 }
}
// ---- Todo lo que puede mandar cicloviaFlujo.js
const resumen=[]
for(const telefono of [false,true]){
 const CUANTOS=telefono?30:140
 const scene=new T.Scene(),g=await gente({T,scene,telefono,altura:(x,z)=>.04*x,suelo:(x,z)=>.04*x,traer:async()=>datos()})
 assert(g.mallas.some(m=>m.name==='Ciclovía: perros'),'Faltan los perros')
 const clases=['bici','biciNino','biciSilla','corre','trota','camina','patina','patineta','perro'],gestos=['','conversa','espera','mira','saluda','toma','descansa','bebe','raro'],camara={position:new T.Vector3(0,1.7,0)}
 const vistas=new Set(),actores=Array.from({length:CUANTOS},()=>({vivo:true,x:0,z:0,a:0,v:0,fase:0,giro:0,gesto:'',lider:0}))
 let n=0
 for(const clase of clases)for(const bici of clase==='bici'?[0,1,2]:[0])for(const gesto of gestos)for(const v of [0,1.2,2.6,6]){
  actores.forEach((a,i)=>Object.assign(a,{clase,bici,gesto,v,variante:Math.imul(++n,40503)&65535,x:(i%14-7)*3,z:(i/14|0)*4-20,a:i,fase:i/CUANTOS,quieto:v?0:2,pend:i%2?.08:0,pedalea:i%3>0,lider:i%5}))
  for(let k=0;k<2;k++)g.pintar(actores,CUANTOS,camara,.016)
  for(const m of g.mallas){for(let i=0;i<m.count*16;i++)assert(Number.isFinite(m.instanceMatrix.array[i]),clase+' '+gesto);for(const a of m.userData.datos)for(let i=0;i<m.count*4;i++)assert(Number.isFinite(a.array[i]),m.name+' '+clase+' '+gesto)}
  const total=g.mallas[0].count+g.mallas[1].count;assert(clase==='perro'||total>=CUANTOS-5,`${clase} ${gesto}: sólo ${total} personas`)
  vistas.add(clase+gesto)
 }
 // ---- Costo del hilo con CUANTOS actores mezclados
 actores.forEach((a,i)=>Object.assign(a,{clase:clases[i%9],bici:i%3,gesto:'',v:3,x:(i%14-7)*8,z:(i/14|0)*14-60}))
 for(let i=0;i<300;i++)g.pintar(actores,CUANTOS,camara,.016)
 const t=performance.now();for(let i=0;i<600;i++){for(const a of actores){a.z-=.05;a.fase=(a.fase+.01)%1}g.pintar(actores,CUANTOS,camara,.016)}
 const ms=(performance.now()-t)/600,llamadas=g.mallas.filter(m=>m.visible).length
 assert(llamadas<=(telefono?8:11),llamadas+' llamadas');assert(ms<1.2,ms+' ms')
  const triangulos=g.mallas.reduce((s,m)=>s+m.count*(m.geometry.index.count/3),0);assert(triangulos<(telefono?60e3:300e3),triangulos+' triángulos')
  // Memoria de la GPU: puntos, poses y las dos láminas con sus niveles.
  const u=g.memoria/1e6;assert(u<(telefono?10:25),u+' MB')
  resumen.push(`${telefono?'celular':'computador'}: ${ms.toFixed(2)} ms, ${llamadas} llamadas, ${(triangulos/1e3).toFixed()} mil triángulos, ${u.toFixed(1)} MB con ${CUANTOS}`)
 g.liberar();assert(!scene.children.length)
}
// ---- Una falla a medio camino no deja nada en la escena ni sin soltar
let creadas=0,sueltas=0;const T2={...T,Texture:class extends T.Texture{constructor(...a){super(...a);creadas++;this.addEventListener('dispose',()=>sueltas++)}},InstancedMesh:class{constructor(){throw Error('a propósito')}}},vacia=new T.Scene()
await assert.rejects(gente({T:T2,scene:vacia,altura:()=>0,suelo:()=>0,traer:async()=>datos()}),/a propósito/);assert(creadas>=2&&creadas===sueltas&&!vacia.children.length)
console.log(`Gente de la ciclovía: ${q.figuras.length} figuras, pie a ${(peorPie*100).toFixed(1)} cm y mano a ${(peorMano*100).toFixed(1)} cm como mucho, hundido ${(peorPiso*100).toFixed(1)} cm, ${(crudo.length/1024).toFixed()} KB · ${resumen.join(' · ')}`)
