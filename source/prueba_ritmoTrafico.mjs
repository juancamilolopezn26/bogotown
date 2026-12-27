// Los carros del tráfico no van todos a la misma velocidad: cuenta la vía, el modelo y el conductor.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {crearMovilidad} from '../dist/movilidad.js'
import {cierre} from '../dist/calzadaCerrada.js'
import {numeroCarriles} from '../dist/demarcacion.js'
import {pasoDeRuta} from '../dist/desniveles.js'
import {offsetPuente} from '../dist/viaductos.js'
import {viasTransito94} from '../dist/sentidos94.js'
import {prepararAutos} from '../dist/autosReales.js'
import {prueba} from './escena_autos.mjs'

const distintas=a=>new Set(a.map(v=>v.toFixed(1))).size
await prepararAutos()
const {traffic,cars,moveTraffic,revestirAuto}=prueba(false)

// El ritmo sale del modelo y cambia con él cuando la reserva se reviste.
assert.ok(traffic.every(q=>q.ritmo>=.8&&q.ritmo<=1.15))
assert.ok(traffic.filter(q=>q.taxi).every(q=>q.ritmo>1),'El taxi va de afán')
assert.ok(traffic.filter(q=>q.bus||q.ambulancia).every(q=>q.ritmo===1))
const prestado=cars.find(q=>q.real&&!q.sport&&!q.taxi)
assert.ok(revestirAuto(prestado,'nhr',0xffffff,'ABC 123'))
const camion=prestado.ritmo
assert.ok(revestirAuto(prestado,'mazda3',0xffffff,'ABC 124'))
assert.ok(camion<.85&&prestado.ritmo>1,'El camión anda menos que el sedán')

// Afuera: una vía recta y sola por conductor, para medir a qué paso va sin nadie delante.
const fuente=(await readFile(new URL('../dist/transito.js',import.meta.url),'utf8'))
 .replace(/^import .*$/gm,'').replace(/^export /gm,'')
const auto=extra=>({x:1e5,z:1e5,a:0,nivel:0,exterior:true,obj:{visible:false,rotation:{}},...extra})
function crucero(tipo,extra,veces){
 const q=auto(extra),deps={cierre,pasoDeRuta,offsetPuente,traffic:[q],cars:[],cabeAuto:()=>false,
  ubicarAuto:(v,x,z,a)=>Object.assign(v,{x,z,a}),offset94:()=>0,enCarrilTM:()=>false,numeroCarriles,viasTransito94,
  moveTraffic(){},mostrarAutos(){},ambulancias:[],darTurnos(){},acabarTurno(){},reiniciarTurnos(){},permiteParqueoEnDosSentidos:()=>false}
 const e=new Function(...Object.keys(deps),fuente+';return {simular,colocar,construir,quitar(){circulando.clear()},desde:(x,z)=>nodos.get(claveNodo(x,z)).salidas[0]}')(...Object.values(deps))
 const datos=[[[[520,tipo,'Avenida de prueba',[[500,0],[500,400]],1]]]],p={x:527,z:-4,a:Math.PI/2}
 e.construir(datos)
 const salen=[]
 for(let i=0;i<veces;i++){
  e.quitar()
  assert.ok(e.colocar(q,p,{s:e.desde(500,0),d:20}))
  let v=0
  for(let f=0;f<150;f++){e.simular(p,1/30,datos);v=Math.max(v,q.marcha??0)}
  salen.push(v)
 }
 return salen
}
const media=a=>a.reduce((s,v)=>s+v)/a.length
for(const tipo of [0,1,2,3]){
 const sedan=crucero(tipo,{ritmo:1},9),nhr=crucero(tipo,{ritmo:.8},9),taxi=crucero(tipo,{ritmo:1.13,taxi:true},9)
 const todas=[...sedan,...nhr,...taxi]
 console.log({tipo,camion:media(nhr).toFixed(1),sedan:media(sedan).toFixed(1),taxi:media(taxi).toFixed(1),min:Math.min(...todas).toFixed(1),max:Math.max(...todas).toFixed(1)})
 assert.ok(distintas(sedan)>=5,'Dos conductores del mismo modelo no van igual')
 assert.ok(media(nhr)<media(sedan)*.86&&media(taxi)>media(sedan),'El modelo se nota')
 // Por encima de 13 m/s no alcanza a frenar ante quien entra al cruce.
 assert.ok(Math.max(...todas)<=13.001)
}

// En el circuito del núcleo cada carro llega a su propia velocidad y nadie se queda trancado.
const p={x:900,z:900,a:0,nivel:0},tope=new Map(),quieto=new Map()
p.movilidad=crearMovilidad(traffic,cars)
for(let f=0;f<30*240;f++){
 p.movilidad.avanzar(p,1/30);moveTraffic(1/30,p)
 for(const q of traffic){
  if(q.inactivo||q.bus)continue
  tope.set(q,Math.max(tope.get(q)??0,q.marcha))
  quieto.set(q,q.marcha>.1?0:(quieto.get(q)??0)+1/30)
  assert.ok(quieto.get(q)<90,'Un carro quedó trancado en el circuito')
 }
}
for(const r of [0,3,4]){
 const v=[...tope].filter(([q])=>q.r===r).map(([,v])=>v)
 console.log({circuito:r,min:Math.min(...v).toFixed(1),max:Math.max(...v).toFixed(1),distintas:distintas(v)})
 assert.ok(distintas(v)>=4,'Todos van igual en el circuito '+r)
}
