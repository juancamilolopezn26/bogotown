// node source/prueba_bajoEstacion.mjs
// Una estación montada en un puente estorba en la losa y no en la calle de abajo: en Suba con Boyacá se chocaba
// contra un muro invisible al pasar bajo el puente.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {chocaPilar} from '../dist/apoyos.js'
import {estacionesElevadas,salidasElevadas} from '../dist/crucesZonas.js'
import {bloqueoTM,estacionesTM} from '../dist/pisoTM.js'
import {recorridosTM} from '../dist/recorridosTM.js'
import {altura,cargarPagina,cargarRelieve} from '../dist/relieve.js'
const dist=new URL('../dist/',import.meta.url),{floor,hypot}=Math
globalThis.fetch=async p=>new Response(await readFile(new URL(String(p).split('?')[0],dist)))
await cargarRelieve()
const CARRO=.92,BUS=1.26,PIE=.24
const losaEn=(eje,x,z)=>{const q=eje.reduce((a,b)=>hypot(b[0]-x,b[1]-z)<hypot(a[0]-x,a[1]-z)?b:a);return altura(q[0],q[1])+q[2]-altura(x,z)}
for(const id in estacionesElevadas){
 const e=estacionesTM.find(e=>e.id==id),eje=estacionesElevadas[id],[x0,z0,x1,z1]=e.caja
 for(const [x,z] of [...eje,...salidasElevadas[id]??[]])await cargarPagina(x,z)
 // Las calles a ras que cruzan por debajo, con sus dos bordes.
 const vias=[]
 for(let i=floor((x0+128)/256);i<=floor((x1+128)/256);i++)for(let j=floor((z0+243)/256);j<=floor((z1+243)/256);j++)
  vias.push(...JSON.parse(gunzipSync(await readFile(new URL(`ciudad/urbana/${i}_${j}.bin`,dist))))[0].filter(v=>!v[6]))
 let debajo=0
 for(const [cm,,nombre,p] of vias)for(let i=1;i<p.length;i++){
  const [a,b,c,d]=[...p[i-1],...p[i]].map(v=>v/10),l=hypot(c-a,d-b),w=cm/100-CARRO
  for(let s=0;s<l;s+=.5)for(const k of [-w,0,w]){
   const x=a+(c-a)*s/l-(d-b)/l*k,z=b+(d-b)*s/l+(c-a)/l*k
   if(!bloqueoTM(x,z,CARRO))continue
   debajo++
   assert.ok(!bloqueoTM(x,z,CARRO,altura,0),`${e.nombre}: muro invisible en ${nombre}, ${x.toFixed(1)},${z.toFixed(1)}`)
  }
 }
 assert.ok(debajo>50,`${e.nombre}: pasan calles por debajo`)
 // Arriba, a la cota de la losa, la estación sí ocupa su sitio.
 for(const p of e.piezas){
  if(p.rampa)continue
  const x=p.puntos.reduce((s,q)=>s+q[0],0)/p.puntos.length,z=p.puntos.reduce((s,q)=>s+q[1],0)/p.puntos.length
  assert.ok(bloqueoTM(x,z,CARRO,altura,losaEn(eje,x,z)),`${e.nombre}: la pieza ${p.i} se atraviesa sobre el puente`)
 }
 // Ni el carril del bus ni la salida a pie quedan tapados arriba.
 for(const r of recorridosTM)for(const [x,z] of r.puntos)if(x>x0-20&&x<x1+20&&z>z0-20&&z<z1+20)
  assert.ok(!bloqueoTM(x,z,BUS,altura,losaEn(eje,x,z)),`${e.nombre}: carril tapado en ${x},${z}`)
 for(const [x,z] of salidasElevadas[id]??[])assert.ok(!bloqueoTM(x,z,PIE,altura,losaEn(eje,x,z)),`${e.nombre}: salida tapada en ${x},${z}`)
 // Las pilas del puente siguen estorbando en la calle.
 let pilas=0
 for(let x=x0;x<x1;x+=1)for(let z=z0;z<z1;z+=1)if(chocaPilar(x,z,CARRO,0))pilas++
 assert.ok(pilas>0,`${e.nombre}: las pilas se atraviesan`)
 console.log(e.nombre,debajo,'puntos de calle libres por debajo')
}
// Una estación a ras estorba igual que antes, y no a quien pasa por un puente encima.
{const e=estacionesTM.find(e=>e.abierta&&!estacionesElevadas[e.id]),p=e.piezas[0]
 const x=p.puntos.reduce((s,q)=>s+q[0],0)/p.puntos.length,z=p.puntos.reduce((s,q)=>s+q[1],0)/p.puntos.length
 assert.ok(bloqueoTM(x,z,CARRO,altura,0));assert.ok(!bloqueoTM(x,z,CARRO,altura,5))}
console.log('Correcto')
