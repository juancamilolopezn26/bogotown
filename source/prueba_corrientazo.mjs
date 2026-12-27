// node source/prueba_corrientazo.mjs
// Donde Rosalba por dentro: malla, colisiones, usos y altura; la cuenta del
// turno, y la visita con almuerzo, turno completo, salida a medias y viaje.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {preparar} from './prueba_carga.mjs'
import {interiorCasa} from '../dist/casaInterior.js'
import {turno,PLATOS,DURA} from '../dist/turnoMesero.js'
import {tr} from '../dist/idioma.js'
import {arsenal,pesos} from '../dist/arsenal.js'
import {visita,atender,volverAlAnden} from '../dist/visita.js'
import {avisoAnden} from '../dist/avisoAnden.js'
import {luzLocal} from '../dist/luzLocal.js'
import {bailarin} from '../dist/baile.js'
import {MESAS,PUESTOS} from '../dist/interiorCorrientazo.js'
import ingles from '../dist/ingles.js'

globalThis.createImageBitmap??=async()=>({width:2048,height:512,close(){}})
globalThis.OffscreenCanvas??=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
const {T,mats,scene,construirSector,cargar:cargarModulo,limpiar}=await preparar()
// personajes.js trae toda la calle: se cargan estos dos módulos con lo que usan.
const modulo=(nombre,deps,api)=>new Function(...Object.keys(deps),readFileSync(new URL(`../dist/${nombre}.js`,import.meta.url),'utf8')
 .replace(/^import .*$/gm,'').replace(/^export /gm,'').replace(/import\(/g,'importar(')+';return {'+api+'}')(...Object.values(deps))
const espera=ms=>new Promise(r=>setTimeout(r,ms)),semilla=s=>()=>(s=s*16807%2147483647)/2147483647
try{
 // --- La cuenta del turno ---
 {
  // Un mesero que tarda unos seis segundos por mesa y no se equivoca.
  const t=turno({mesas:5,azar:semilla(9)});let ocupado=0
  while(!t.avanzar(.1)){
   if((ocupado-=.1)>0)continue
   const i=t.mesas.findIndex(m=>m.estado==='espera'),j=t.mesas.findIndex(m=>m.estado==='pide')
   if(i>=0){t.recoger(t.mesas[i].plato);assert.equal(t.atender(i).que,'servido');ocupado=6}
   else if(j>=0){assert.equal(t.atender(j).que,'pedido');ocupado=3}
  }
  assert.ok(t.servidos>=9&&t.servidos<=20,`${t.servidos} mesas`);assert.ok(t.ganado>=t.servidos*500&&t.ganado<=t.servidos*1200);assert.ok(t.ganado<20000)
 }
 {
  const t=turno({mesas:5,azar:semilla(3)});t.avanzar(.6)
  assert.equal(t.mesas[0].estado,'pide');assert.equal(t.atender(1),null)
  const {plato}=t.atender(0),otros=PLATOS.filter(q=>q!==plato)
  // Solo dos en las manos; uno repetido se deja.
  assert.deepEqual([t.recoger(otros[0]),t.recoger(otros[1]),t.recoger(plato)],['lleva','lleva','lleno'])
  const antes=t.mesas[0].queda;assert.equal(t.atender(0).que,'equivocado');assert.ok(t.mesas[0].queda<antes);assert.equal(t.ganado,0)
  assert.equal(t.recoger(otros[0]),'deja');assert.equal(t.recoger(plato),'lleva');assert.equal(t.atender(0).que,'servido');assert.deepEqual(t.manos,[otros[1]])
  // Sin atender a nadie las mesas se van bravas y no se gana nada.
  const q=turno({mesas:5,azar:semilla(4)});let fin=0;while(!q.avanzar(.1))fin+=.1
  assert.ok(Math.abs(fin-DURA)<.3);assert.ok(q.perdidos>5);assert.equal(q.ganado,0)
 }
 // --- El local ---
 const altura=()=>8,camera=new T.PerspectiveCamera(),p={x:1802,z:8917.5,a:1,seat:null},piso={alojar(r){this.alojado=r},instalar(){this.alojar(null)}}
 let impedimento=null
 const figura=new T.Group(),mundo={T,mats,scene,camera,altura,piso,jugador:{reiniciar(){},retratar(){},figura},puede:()=>impedimento}
 const casa=interiorCasa({...mundo,p}),c=await casa.cargar('corrientazo'),{plano,g}=c
 let triangulos=0
 for(const m of g.children){triangulos+=m.geometry.index.count/3;for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite))}
 assert.ok(triangulos<30000,`${triangulos} triángulos`)
 casa.entrar(c)
 const {x,z}=g.position,choca=(u,v)=>piso.alojado.choca(x+u,z+v,.3)
 for(const [u,v] of [[5,1.8],[9,1.8],[5,.5],...MESAS,[9.9,5],[.3,8]])assert.ok(choca(u,v),`atraviesa ${u},${v}`)
 const paso=.1,vistos=new Set(),cola=[[plano.entrada.u,plano.entrada.v].map(n=>Math.round(n/paso))]
 while(cola.length){const [i,j]=cola.pop();if(vistos.has(i+'_'+j)||choca(i*paso,j*paso))continue;vistos.add(i+'_'+j);cola.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])}
 // Un lugar libre desde donde se alcanza cada uso, y que lo escoge a él.
 const lugar={}
 for(const q of plano.usos)q.oculto=false
 for(const q of plano.usos){
  const clave=q.id+(q.i??'')
  for(const s of vistos){const [i,j]=s.split('_').map(n=>n*paso);if(Math.hypot(i-q.u,j-q.v)>q.r)continue;Object.assign(p,{x:x+i,z:z+j,a:Math.atan2(q.u-i,-(q.v-j))});if(casa.cercano()===q){lugar[clave]={...p};break}}
  assert.ok(lugar[clave],'sin paso: '+clave);if(q.etiqueta)assert.ok(ingles[q.etiqueta],'sin traducir: '+q.etiqueta)
 }
 for(const q of plano.usos)q.oculto=q.id==='mesa'||q.id==='plato'
 Object.assign(p,lugar.mesa1);assert.equal(casa.cercano(),null)
 casa.salir(1802,8917.5,1)
 let cima=-Infinity;const {altura:relieve}=await cargarModulo('relieve'),punto=new T.Vector3()
 for(const id of ['7_35']){
  const sector=await construirSector(id,2),suelo=relieve(x+plano.ancho/2,z+plano.fondo/2);sector.updateMatrixWorld(true)
  sector.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const q=o.geometry.attributes.position;for(let i=0;i<q.count;i++){punto.fromBufferAttribute(q,i).applyMatrix4(o.matrixWorld);if(Math.abs(punto.x-x-5)<24&&Math.abs(punto.z-z-4)<24)cima=Math.max(cima,punto.y-suelo)}})
 }
 console.log(`${Math.round(triangulos)} triángulos en ${g.children.length} mallas · cima vecina ${cima.toFixed(1)} m`)
 assert.ok(Number.isFinite(cima),'no hay edificios que comparar');assert.ok(cima<plano.sitio.sobre-3,`un edificio llega a ${cima}`)

 // --- La visita ---
 const aviso=console.warn;console.warn=()=>{}
 const cajas=[],elemento=()=>{const o={style:{},addEventListener(){},appendChild(){},hidden:false,
  getContext:()=>new Proxy({},{get:(t,k)=>t[k]??(()=>{}),set:(t,k,v)=>(t[k]=v,true)}),
  querySelector:()=>({}),querySelectorAll(s){const k=s.slice(6,-1);return [...String(o.innerHTML).matchAll(new RegExp(`data-${k}="(\\w+)"`,'g'))].map(m=>o[k+m[1]]={dataset:{[k]:m[1]}})}};cajas.push(o);return o}
 const doc=globalThis.document;Object.assign(doc,{getElementById:()=>null,createElement:elemento});doc.head??={appendChild(){}}
 // Sin personas descargadas el salón funciona igual, solo vacío.
 const salon=modulo('salonCorrientazo',{personaLocal:async()=>{throw Error('sin red')},luzLocal,bailarin,MESAS,PUESTOS,PLATOS,telefono:false},'salon')
 const {restaurante,CARTA,NOMBRES}=modulo('corrientazo',{puntoMini(){},arsenal,pesos,tr,doble:a=>a,glifo:a=>a,avisoAnden,visita,atender,volverAlAnden,crearTurno:turno,PLATOS,importar:async()=>salon},'restaurante,CARTA,NOMBRES')
 const cielo=new T.HemisphereLight(0x8899aa,0x554433,1.1);scene.add(cielo)
 let vida=20
 const gente={crear(q){const o={...q,g:new T.Group(),marca:{visible:true}};o.g.position.set(q.x,8,q.z);gente.q=o;return o}}
 const local=restaurante({hud:{appendChild(){}},say(){},gente,curar:n=>vida=Math.min(100,vida+n),vida:()=>vida,p,mundo})
 const tablero=cajas.at(-1),panel=cajas.at(-2),rosalba=gente.q
 const entrar=async()=>{Object.assign(p,{x:1802,z:8917.5,a:1});rosalba.alHablar();for(let i=0;i<300&&(!local.adentro||local.ocupado);i++)await espera(20);assert.ok(local.adentro)}
 const en=k=>{Object.assign(p,lugar[k]);local.actualizar(.02)}
 local.actualizar(.02);assert.ok(scene.getObjectByName('Aviso de Donde Rosalba'));assert.equal(local.usar(),false)
 impedimento='No';rosalba.alHablar();assert.equal(local.adentro,false);impedimento=null
 await entrar();local.actualizar(.02);assert.notEqual(cielo.intensity,1.1)
 for(const q of [...CARTA.map(q=>q.nombre),...Object.values(NOMBRES)])assert.ok(ingles[q],q)
 // Almuerzo
 arsenal.sumar(30000);let plata=arsenal.plata
 en('caja');assert.ok(local.usar()&&local.ocupado);panel.cosacorrientazo.onclick();assert.deepEqual([vida,arsenal.plata],[75,plata-12000]);plata=arsenal.plata
 // Sin turno, mesas y platos no se ofrecen.
 local.usar();en('mesa0');assert.equal(local.etiqueta(),null);en('plato0');assert.equal(local.etiqueta(),null)
 // Turno: pedido, plato y propina, caminando entre la barra y las mesas.
 en('caja');local.usar();panel.turno1.onclick();assert.equal(local.ocupado,false);assert.equal(tablero.hidden,false)
 for(let i=0;i<30;i++)local.actualizar(.02)
 en('mesa0');assert.equal(local.etiqueta(),tr('Tomar el pedido'));local.usar()
 const {plato}=local.turno.mesas[0];assert.equal(local.etiqueta(),tr('Preguntar otra vez'))
 en('plato'+PLATOS.indexOf(plato));local.usar();assert.deepEqual(local.turno.manos,[plato]);local.actualizar(.02)
 en('mesa0');assert.equal(local.etiqueta(),tr('Servir'));local.usar();local.actualizar(.02);const {ganado}=local.turno
 assert.ok(ganado>=1000&&local.turno.servidos===1);assert.equal(local.etiqueta(),null);assert.equal(arsenal.plata,plata)
 // Al acabarse el tiempo paga y muestra la cuenta.
 for(let i=0;local.turno;i++){assert.ok(i<2000);local.actualizar(.1)}
 assert.equal(arsenal.plata,plata+ganado);assert.ok(local.ocupado&&tablero.hidden);plata=arsenal.plata
 // Irse a medio turno paga lo hecho; la luz y doña Rosalba quedan como estaban.
 panel.turno1.onclick();for(let i=0;i<30;i++)local.actualizar(.02)
 en('mesa0');local.usar();const otro=local.turno.mesas[0].plato;en('plato'+PLATOS.indexOf(otro));local.usar();en('mesa0');local.usar();const {ganado:parte}=local.turno
 en('puerta');local.usar();await espera(500)
 assert.equal(local.adentro,false);assert.deepEqual([p.x,p.z],[1802,8917.5]);assert.equal(arsenal.plata,plata+parte);assert.equal(cielo.intensity,1.1);assert.equal(rosalba.cota,null);assert.ok(tablero.hidden&&!local.turno)
 // Un viaje en pleno turno.
 await entrar();en('caja');local.usar();panel.turno1.onclick();local.actualizar(.02);local.cancelar();piso.instalar();local.actualizar(.02)
 assert.equal(local.adentro||local.ocupado||!!local.turno,false);assert.equal(cielo.intensity,1.1)
 console.warn=aviso
 console.log('Donde Rosalba: recorrido, turno, almuerzo, pago, salida y viaje correctos.')
}finally{await limpiar()}
