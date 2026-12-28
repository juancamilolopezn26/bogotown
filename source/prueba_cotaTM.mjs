// node source/prueba_cotaTM.mjs
// La flota real sobre los puentes: un bus que sale arrimado de una estación sube la rampa que sigue
// y no pasa por debajo. Comuneros con la glorieta de la NQS, Suba con Boyacá y Portal 20 de Julio.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
const base=new URL('../dist/',import.meta.url)
globalThis.fetch=async u=>new Response(await readFile(new URL(String(u),base)))
const {altura,cargarPagina}=await import('../dist/relieve.js')
const {offsetPuente}=await import('../dist/viaductos.js')
const {offsetPasoBus}=await import('../dist/desniveles.js')
const {flotaTM}=await import('../dist/flotaTM.js')
const {posar}=await import('../dist/marchaTM.js')

const {abs,hypot,max,min}=Math,dt=1/30
// Igual que `nivelBus` en pisos.js.
const nivelBus=(x,z,a,previo)=>offsetPasoBus(x,z,a,previo)||(previo===-Infinity?0:offsetPuente(x,z,a,max(0,previo)))
const malla=()=>({visible:false,parent:null,removeFromParent(){},position:{set(){}},rotation:{set(x){this.x=x}}})
const flota=flotaTM({add(){}},()=>({grupo:malla(),animar(){},interior(){}}),altura,nivelBus)

const casos=[
 ['glorieta de la NQS',7112,'Héroes',620,11,13,.16],
 ['Avenida Suba con Boyacá',3005,'Polo',220,6,7.2,.16],
 ['salida del Portal 20 de Julio',10000,'Museo Nacional',330,-6.6,-5,.16],
]
for(const [lugar,estacion,destino,tramo,desde,hasta,rampa] of casos){
 const q=flota.flota.find(q=>q.r.destino===destino&&q.r.paradas.some(p=>p.id===estacion))
 assert.ok(q,'sin ruta en '+lugar)
 const parada=q.r.paradas.find(p=>p.id===estacion),pose={}
 for(let d=max(0,parada.d-440);d<parada.d+tramo+60;d+=16){
  posar(q.r,d,pose)
  await Promise.all([[0,0],[14,14],[-14,14],[14,-14],[-14,-14]].map(([u,v])=>cargarPagina(pose.x+u,pose.z+v)))
 }
 // Aparece antes de la parada, se detiene y sigue. El jugador va al lado, fuera del carril.
 for(const t of [...flota.vehiculos])flota.vehiculos.splice(flota.vehiculos.indexOf(t),1),t.activo=false
 Object.assign(q,{d:max(0,parada.d-60),indice:q.r.paradas.indexOf(parada),activo:true,disponible:false,v:0,p:0})
 posar(q.r,q.d,q);flota.vehiculos.push(q)
 let extremo=0,salto=0,giro=0,antes=null
 for(let i=0;i<30*240&&q.d<parada.d+tramo;i++){
  flota.actualizar({x:q.x+60,z:q.z,nivel:50},dt,[],null)
  // Solo interesa este bus: los demás lo retrasan.
  for(let k=flota.vehiculos.length-1;k>=0;k--){const t=flota.vehiculos[k];if(t!==q){t.activo=t.disponible=false;t.p=0;if(t.ocupa){t.ocupa.bus=null;t.ocupa=null}flota.vehiculos.splice(k,1)}}
  const y=altura(q.x,q.z)+q.offset
  if(antes!==null)salto=max(salto,abs(y-antes))
  antes=y
  if(abs(q.offset)>abs(extremo))extremo=q.offset
  if(q.modelo)giro=max(giro,abs(q.modelo.grupo.rotation.x||0))
 }
 assert.ok(q.d>=parada.d+tramo,`${lugar}: el bus no llegó (${(q.d-parada.d).toFixed(0)} m)`)
 assert.ok(extremo>=desde&&extremo<=hasta,`${lugar}: el bus pasa a ${extremo.toFixed(1)} m, no por la estructura`)
 assert.ok(salto<.36,`${lugar}: salto de ${salto.toFixed(2)} m en un cuadro`)
 assert.ok(giro<rampa,`${lugar}: el bus se inclina ${(giro*57.3).toFixed(0)}°`)
 console.log({lugar,ruta:q.r.ruta,cota:+extremo.toFixed(1),saltoMaximo:+salto.toFixed(2),inclinacionMaxima:+(giro*57.3).toFixed(1)})
}
console.log('Cotas de la flota verificadas')
