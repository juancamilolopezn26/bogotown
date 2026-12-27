// node source/prueba_llegada.mjs — «De vuelta en Bogotá»: Paola en Llegadas, el carro, las rutas que sirven, la siesta,
// los atajos y la abuela. La calle, los buses y la gente son simulados; la terminal y las estaciones, las del juego.
import assert from 'node:assert/strict'
import {access} from 'node:fs/promises'
import {registerHooks} from 'node:module'
const elem=()=>{const n={};return {hidden:true,innerHTML:'',querySelector(k){return n[k]??=elem()}}}
const charla=elem()
globalThis.document={getElementById:id=>id==='charla'?charla:null}
const DOBLES={'./cars.js':'export const cars=[]','./leyendas.js':'export const doble=a=>a,glifo=()=>""'}
registerHooks({resolve(e,c,sigue){return DOBLES[e]&&/llegada\.js/.test(c.parentURL)?{url:'data:text/javascript,'+encodeURIComponent(DOBLES[e]),shortCircuit:true}:sigue(e,c)}})
const D='../dist/'
const {LLEGADA,SALIDA}=await import(D+'llegada.js'),{cars}=await import('data:text/javascript,'+encodeURIComponent(DOBLES['./cars.js']))
const {aLocal,pisoT1,chocaT1,F1}=await import(D+'elDoradoPlano.js'),{estacionEn,pisoTM,ANDEN}=await import(D+'pisoTM.js')
const {recorridosTM}=await import(D+'recorridosTM.js'),{default:ingles}=await import(D+'ingles.js'),{cierre}=await import(D+'calzadaCerrada.js')
const m=LLEGADA[0],{hypot}=Math
assert.match(m.id,/^[\w-]{1,24}$/)

// ---- Paola y el punto de llegada: de pie en Llegadas, sin estorbos y a la vista uno del otro ----
for(const [x,z] of [[m.personaje.x,m.personaje.z],SALIDA]){
 const [u,v]=aLocal(x,z);assert.equal(pisoT1(u,v,F1),F1);assert.equal(chocaT1(u,v,.33,F1),0)
}
assert.equal(m.personaje.cota,F1)
assert.ok(hypot(m.personaje.x-SALIDA[0],m.personaje.z-SALIDA[1])<8,'Se ve apenas se sale')

// ---- Contexto simulado ----
const avisos=[],nuevo=()=>{
 const p={x:SALIDA[0],z:SALIDA[1],a:0,seat:null},abierto=[]
 const gente={creados:[],crear(q){const o={...q};this.creados.push(o);return o},abrir(d){abierto.push(d)},soltar(){abierto.pop()}}
 const piso={enBus:null,estacion:null,enCabina:false,instalado:0,instalar(){this.instalado++;this.enBus=null;this.estacion=estacionEn(p.x,p.z)}}
 return {p,gente,piso,abierto,datos:{},say:t=>avisos.push(t),viajar:async(x,z)=>{Object.assign(p,{x:x+3,z})}}
}
const [subir,manejar,abordar,viajar,caminar]=m.pasos
assert.ok(m.pasos.every(s=>s.tipo==='guion'&&s.revisar&&s.punto))
const texto=(s,c)=>{const t=typeof s.texto==='function'?s.texto(c):s.texto;assert.ok(t in ingles,'Falta en inglés: '+t);return t}
const punto=(s,c)=>{const q=s.punto(c);assert.ok(Number.isFinite(q.x+q.z)&&(q.nombre in ingles||q.nombre==='Quinta Paredes'),q.nombre);return q}
// Bus de una ruta real, con la parada `indice` por delante (marcha) o abierta (p>0 y ya contada).
const bus=(ruta,desde,indice=0,p=0)=>({r:recorridosTM.find(r=>r.ruta===ruta&&+r.paradas[0].id===desde),indice,p})

// ---- Todo el camino ----
{
 const c=nuevo(),{p,piso,datos}=c
 subir.empezar(c);assert.ok(c.gente.creados[0].activo(),'La abuela sale a la puerta')
 texto(subir,c)
 const lote=punto(subir,c)
 cars.push({pool:true,x:lote.x+4,z:lote.z,obj:{visible:true}},{pool:true,x:lote.x+1,z:lote.z,obj:{visible:false}},{pool:true,x:lote.x+2,z:lote.z,nivel:6.2,obj:{visible:true}})
 assert.equal(punto(subir,c).x,cars[0].x,'El carro visible y al nivel de la calle')
 assert.ok(!subir.revisar(c));p.seat=cars[0];assert.ok(subir.revisar(c))
 assert.doesNotMatch(texto(manejar,c),/ciclovía/);cierre.dentro=()=>true;assert.match(texto(manejar,c),/ciclovía/);cierre.dentro=null
 assert.ok(!manejar.revisar(c));Object.assign(p,punto(manejar,c));assert.ok(manejar.revisar(c))
 texto(abordar,c);p.seat=null;texto(abordar,c);assert.ok(abordar.detalle(c) in ingles)
 // Afuera se señala la plazoleta de los torniquetes; adentro, de dónde sale cada ruta que sirve.
 const afuera=punto(abordar,c);assert.equal(+estacionEn(afuera.x,afuera.z).id,6000)
 piso.estacion={id:6000};const salidas=abordar.punto(c)
 assert.equal(salidas.length,3)
 for(const s of salidas){assert.ok(s.nombre in ingles,s.nombre);assert.ok(hypot(afuera.x-s.x,afuera.z-s.z)>8)}
 // Desde el portal sirven la 1, la G53 y la S43; la L10 pasa derecho. Las que llegan al portal, no.
 const sirven=recorridosTM.filter(r=>+r.paradas[0].id===6000&&(piso.enBus={r,indice:1,p:1},abordar.revisar(c))).map(r=>r.ruta).sort()
 assert.deepEqual(sirven,['1','G53','S43'])
 for(const r of sirven)assert.ok(abordar.detalle(c).includes(r))
 piso.enBus={r:recorridosTM.find(r=>+r.paradas.at(-1).id===6000),indice:3,p:0}
 piso.enBus.indice=piso.enBus.r.paradas.length-1;assert.ok(!abordar.revisar(c));texto(abordar,c)
 piso.enBus.indice++;assert.ok(!abordar.revisar(c));assert.match(texto(abordar,c),/termina aquí/)
 // En el bus: notas de la familia y la siesta, que sólo se ofrece en marcha y fuera de la cabina.
 piso.enBus=bus('1',6000,1,1);viajar.empezar(c);assert.equal(viajar.accion(c),null)
 for(let i=0;i<600;i++){assert.ok(!viajar.revisar(c,.2));}
 assert.equal(avisos.length,3,'Tres mensajes de la familia');for(const t of avisos)assert.ok(t in ingles,t)
 assert.equal(viajar.accion(c),null,'Con las puertas abiertas no');piso.enBus.p=0
 piso.enCabina=true;assert.equal(viajar.accion(c),null);piso.enCabina=false
 assert.ok(viajar.accion(c).texto in ingles);texto(viajar,c)
 // Se pasó de las dos estaciones: ya no se ofrece dormir y se dice qué hacer.
 const pasado=piso.enBus.r.paradas.findIndex(s=>+s.id===6106)+1
 piso.enBus.indice=pasado;assert.equal(viajar.accion(c),null);assert.match(texto(viajar,c),/pasaste/)
 piso.enBus.p=3;assert.match(texto(viajar,c),/Bájate en/);piso.enBus=bus('1',6000,2)
 // Bajarse en otra estación no cuenta; dormirse deja en el andén de Quinta Paredes.
 const q=piso.enBus;piso.enBus=null;piso.estacion={id:6103};assert.ok(!viajar.revisar(c,.1));texto(viajar,c);piso.enBus=q
 await viajar.accion(c).usar()
 assert.equal(piso.estacion.id,6105);assert.ok(pisoTM(p.x,p.z,ANDEN,()=>0,1.2)>1);assert.ok(avisos.at(-1) in ingles||avisos.length)
 assert.ok(viajar.revisar(c,.1))
 // A la puerta: hay que hablar con la abuela, y la frase cambia si se llegó en bus.
 texto(caminar,c);const casa=punto(caminar,c),abuela=c.gente.creados[0]
 assert.ok(hypot(casa.x-abuela.x,casa.z-abuela.z)<1);Object.assign(p,{x:casa.x,z:casa.z});assert.equal(caminar.punto(c),null,'La columna no tapa el saludo');assert.ok(!caminar.revisar(c))
 abuela.alHablar();assert.equal(charla.hidden,false);assert.match(charla.innerHTML,/TransMilenio/)
 c.abierto.at(-1).e();assert.ok(charla.hidden&&caminar.revisar(c))
 m.acabar(c,true);assert.ok(!abuela.activo(),'Al terminar entra a la casa')
}
// ---- A su manera: en carro hasta la puerta se saltan los pasos de en medio ----
{
 const c=nuevo();subir.empezar(c);Object.assign(c.p,punto(caminar,c),{seat:{}})
 for(const s of [subir,manejar,abordar])assert.ok(s.revisar(c,.1))
 viajar.empezar(c);assert.ok(viajar.revisar(c,.1));assert.ok(caminar.detalle(c) in ingles);assert.ok(!caminar.revisar(c))
 c.p.seat=null;c.gente.creados[0].alHablar();assert.doesNotMatch(charla.innerHTML,/desde el aeropuerto/)
 m.acabar(c,false)
}
for(const t of [m.titulo,m.frase])assert.ok(t in ingles,t)
await access(new URL(D+'calle/'+m.personaje.persona+'.bin',import.meta.url))
console.log('De vuelta en Bogotá: terminal, carro, rutas 1, G53 y S43, siesta, atajo y abuela')
