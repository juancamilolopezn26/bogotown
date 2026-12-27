// node source/prueba_criollos.mjs
// Los criollos: puestos libres con las calles de verdad, turnos, rumba, mallas y manejo.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {cargarZona,espacio} from './transmilenio/ciudad_a_pie.mjs'
const {puestos,parqueaderos,criollos,fichas,turnosCriollos,reiniciarCriollos,barrioDeBicitaxi,nombreCriollo,muestra}=await import('../dist/criollos.js')
const {TONADAS,tocar,fiesta}=await import('../dist/rumba.js')
const indice=JSON.parse(await readFile(new URL('../dist/autos/indice.json',import.meta.url)))
const {sin,cos,abs,hypot}=Math
// Cada puesto: junto al andén, sobre la calzada, sin estorbos y a favor de la calle, en todo el largo del vehículo.
for(const [barrio,modelo,[x,z,a]] of puestos){
 const nombre=modelo+' en '+barrio,[[,,z0],[,,z1]]=indice[modelo].caja,semi=(z1-z0)/2
 await cargarZona(x-20,z-20,x+20,z+20)
 for(let i=-4;i<=4;i++){
  const d=semi*i/4,X=x+d*sin(a),Z=z-d*cos(a),[borde,,rumbo]=espacio.calleCercana(X,Z)
  assert.ok(borde<=(modelo==='chiva'?-1.5:-.9),`${nombre}: se sale de la calzada (${borde.toFixed(2)})`)
  assert.equal(espacio.bloqueo(X,Z,1,null,false),0,nombre+': quedó sobre un obstáculo')
  assert.ok(abs(cos(rumbo-a))>.94,nombre+': quedó atravesado')
 }
}
const cupos=parqueaderos.flatMap(l=>l.cupos)
assert.equal(cupos.length,puestos.length);assert.equal(new Set(cupos.map(c=>c.placa)).size,cupos.length)
assert.ok(cupos.every(c=>c.lejano&&c.reservado&&indice[c.modelo]))
for(let i=0;i<cupos.length;i++)for(let j=0;j<i;j++){
 const largo=c=>(indice[c.modelo].caja[1][2]-indice[c.modelo].caja[0][2])/2
 assert.ok(hypot(cupos[i].x-cupos[j].x,cupos[i].z-cupos[j].z)>largo(cupos[i])+largo(cupos[j])+1,'Dos puestos encimados')
}
// Los cuatro se ven juntos al llegar desde el mapa.
for(const k of Object.keys(fichas))assert.ok(puestos.some(([,m,[x,z]])=>m===k&&hypot(x-muestra[0],z-muestra[1])<40),k+' lejos de los demás')
assert.ok(espacio.calleCercana(muestra[0],muestra[1])[0]<0&&!espacio.bloqueo(muestra[0],muestra[1],.4,null,false))
// Turnos: nunca más de dos y el bicitaxi sólo en su barrio.
let semilla=5;const azar=Math.random
Math.random=()=>(semilla=(Math.imul(semilla,1664525)+1013904223)>>>0)/4294967296
for(const real of Object.keys(fichas))criollos.push({real,turno:false})
function pasear(x,z){
 reiniciarCriollos();const visto={},vida=new Map();let maximo=0
 for(let t=0;t<14400;t+=.5){
  turnosCriollos({x,z},.5)
  let n=0
  for(const q of criollos)if(q.turno){n++;const v=(vida.get(q)??60)-.5;if(v>0)vida.set(q,v);else{vida.delete(q);q.turno=false;visto[q.real]=(visto[q.real]??0)+1}}
  maximo=Math.max(n,maximo)
 }
 return {visto,maximo}
}
const chico=pasear(0,300),bosa=pasear(-9541,13291)
assert.ok(!barrioDeBicitaxi(0,300)&&barrioDeBicitaxi(-9541,13291))
assert.ok(chico.maximo<=2&&!chico.visto.bicitaxi&&chico.visto.chiva&&chico.visto.renault4&&chico.visto.willys)
assert.ok(bosa.maximo<=2&&bosa.visto.bicitaxi>10)
assert.equal(criollos[0].fiesta,true,'La chiva del tráfico va de rumba')
Math.random=azar
assert.equal(nombreCriollo({real:'willys'}),'Jeep Willys');assert.equal(nombreCriollo(null),undefined)
// Las tonadas cuadran: ocho corcheas por compás, y no se acumulan notas si el juego se detuvo.
for(const [k,t] of Object.entries(TONADAS)){
 for(const v of ['bajo','guacharaca','tambora','llamador','maracas'])assert.equal(t[v].length,8,k+' '+v)
 assert.equal(t.gaita.length,64,k)
 const notas=[],seguir=tocar((d,s,dur,g,a,b)=>{assert.ok(dur>0&&g>0&&a>0&&b>0&&Number.isFinite(a+b));notas.push(s)},null,k)
 for(let s=0;s<20;s+=1/60)seguir(s)
 const antes=notas.length;assert.ok(antes>200)
 seguir(600);assert.ok(notas.length-antes<20&&notas.slice(antes).every(s=>s>=600),'Quedaron notas atrasadas')
}
// B pasa por las tonadas y apaga; al bajarse se acaba y la que venía de rumba sigue sonando.
{
 const chiva={real:'chiva',x:0,z:0,obj:{visible:true}},vecina={real:'chiva',x:30,z:0,fiesta:true,obj:{visible:true}},p={x:0,z:0,seat:chiva},avisos=[]
 let sonido=true,sonando=0
 const f=fiesta({p,ruidos:{rumba:()=>(sonando++,{mover(){},parar(){sonando--}})},say:t=>avisos.push(t),tr:t=>t,haySonido:()=>sonido})
 f.actualizar([]);assert.ok(!sonando&&!chiva.fiesta)
 f.alternar();f.actualizar([]);assert.ok(sonando===1&&chiva.fiesta)
 f.alternar();f.actualizar([]);assert.equal(sonando,1)
 f.alternar();f.actualizar([]);assert.ok(!sonando&&!chiva.fiesta);assert.equal(avisos.at(-1),'Rumba apagada')
 f.alternar();f.actualizar([]);sonido=false;f.actualizar([]);assert.ok(!sonando&&chiva.fiesta,'Sin sonido quedan las luces')
 f.alternar();assert.ok(!chiva.fiesta);f.alternar();assert.ok(chiva.fiesta&&/Luces/.test(avisos.at(-1)));sonido=true
 p.seat=null;f.actualizar([vecina]);assert.ok(!chiva.fiesta&&sonando===1,'Se oye la que pasa')
 vecina.x=300;f.actualizar([vecina]);assert.equal(sonando,0)
 vecina.x=0;p.seat=vecina;f.actualizar([vecina]);assert.equal(sonando,1);assert.ok(vecina.fiesta)
 p.seat=null;f.actualizar([vecina]);assert.ok(!sonando&&!vecina.fiesta)
}
// Las mallas: el bicitaxi es un triciclo con una rueda al frente y sólo la chiva es bus.
assert.ok(indice.bicitaxi.triciclo&&!indice.renault4.triciclo&&indice.chiva.bus.servicio==='chiva')
for(const k of Object.keys(fichas))assert.ok(indice[k].tris[0]<16000&&indice[k].tris[1]<1100&&indice[k].caja[0][1]>-.02,k)
// Cada uno anda distinto y todos menos que un carro nuevo.
const control=await readFile(new URL('../dist/control.js',import.meta.url),'utf8')
const tabla=n=>Function('return '+control.match(new RegExp('const '+n+'=(\\{[\\s\\S]*?\\})'))[1])()
const m=tabla('POR_MODELO'),b=tabla('POR_BUS')
assert.ok(m.bicitaxi[0]<m.renault4[0]&&m.renault4[0]<m.willys[0]&&m.willys[0]<m.logan2[0]&&b.chiva[0]<b.intermunicipal[0])
console.log(puestos.length+' puestos libres; turnos, rumba, mallas y manejo bien')
process.exit()
