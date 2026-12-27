// «De vuelta en Bogotá»: el primer día de quien regresa. Empieza en Llegadas de El Dorado y
// termina en la casa de la abuela, en Quinta Paredes, con un tramo en carro, uno en
// TransMilenio y uno a pie. Es opcional: lo da Paola, junto a la salida internacional.
// Quien llegue a la casa por su cuenta también termina: los pasos de en medio se saltan solos.
// Los pasos son de tipo «guion» (ver encargos.js).
import {cars} from './cars.js'
import {cierre} from './calzadaCerrada.js'
import {recorridosTM} from './recorridosTM.js'
import {tr,habla} from './idioma.js'
import {doble,glifo} from './leyendas.js'
const {hypot}=Math

// Donde se aparece al viajar a Llegadas: recién salido de la aduana, mirando a la calle.
export const SALIDA=[-9701.76,2423.77,-2.9774,.05]
const PARQUEADERO={x:-9757.7,z:2486.06,nombre:'el parqueadero de El Dorado'}
const PORTAL={x:-7146,z:2996,nombre:'el Portal El Dorado'}
// La plazoleta de los torniquetes, por donde se entra a pie desde la 26.
const ENTRADA={x:-7125,z:2990,nombre:PORTAL.nombre}
const CASA={x:-1881.4,z:6172.6,nombre:'la casa de la abuela'}
// Estaciones a un paso de la casa. El andén es donde se despierta quien se duerme en el bus.
const PARADAS=new Set([6105,6106]),PORTAL_TM=6000,ANDEN={x:-1990,z:5942.8,a:2.09}
const PARADA={x:-1981.7,z:5951.3,nombre:'Quinta Paredes'}
const CERCA_CASA=70

const lejos=(p,q)=>hypot(p.x-q.x,p.z-q.z)
const enLaCuadra=({p})=>lejos(p,CASA)<CERCA_CASA
// ¿A este bus le falta pasar por una de las dos estaciones?
const sirve=q=>q.r.paradas.some((s,i)=>i>=q.indice&&PARADAS.has(+s.id))
// Los puestos del portal de donde salen las rutas que sirven: cada una pasa cada tres minutos y medio, así que se marcan todas.
const puestos=[]
for(const r of recorridosTM){
 const i=r.paradas.findIndex(s=>+s.id===PORTAL_TM)
 if(i>=0&&puestos.length<3&&r.paradas.slice(i+1).some(s=>PARADAS.has(+s.id)))puestos.push({x:r.paradas[i].x,z:r.paradas[i].z,nombre:'Ruta '+r.ruta})
}

// El carro de Paola es el más cercano al centro del parqueadero. Los parqueados aparecen al
// acercarse; mientras tanto se señala el sitio.
function carroDePaola({datos}){
 const c=datos.carro
 if(c&&c.obj?.visible!==false&&lejos(c,PARQUEADERO)<60)return c
 let mejor=null,d=26
 for(const q of cars)if(q.pool&&q.obj?.visible!==false&&!(q.nivel>1)){const l=lejos(q,PARQUEADERO);if(l<d){d=l;mejor=q}}
 return datos.carro=mejor
}

// Mensajes de la familia durante el viaje en bus.
const NOTAS=[
 'Abuela: «¿Ya viene? Le guardé la mazorca del ajiaco».',
 'Paola: «Ya recogí el carro. ¡Lo dejaste lejísimos!»',
 'Abuela: «Traiga saco, que aquí está haciendo frío».'
]

// ---- La abuela espera en la puerta mientras dure el encargo ----
let abuela=null
function sacarAbuela(ctx){
 if(abuela?.gente!==ctx.gente){
  const q=ctx.gente.crear({nombre:'Abuela Rosalba',modelo:3,persona:'mujer14',x:CASA.x,z:CASA.z,a:-.46,color:0x64f5e0,
   activo:()=>!!abuela?.ctx,alHablar(){saludar(abuela.ctx,this)}})
  abuela={q,gente:ctx.gente,ctx:null}
 }
 abuela.ctx=ctx
}
function saludar(ctx,q){
 const cuadro=document.getElementById('charla')
 const listo=()=>{ctx.gente.soltar(dialogo);dialogo.cerrar();ctx.datos.saludada=true}
 const dialogo={q,e:listo,cerrar(){if(cuadro)cuadro.hidden=true}}
 if(!cuadro)return listo()
 const frase=ctx.datos.enBus?'¡Mi amor, por fin! ¿Y se vino en TransMilenio desde el aeropuerto? ¡Qué verraquera! Entre, que el ajiaco está servido. Y tome para las onces.'
  :'¡Mi amor, por fin! ¿Y eso que llegó tan rápido? Entre, que el ajiaco está servido. Y tome para las onces.'
 cuadro.innerHTML=`<b>${q.nombre}</b><p>${habla(frase)}</p><div class="botones"><button class="si">${doble(tr('Entrar a la casa (E)'),tr('Entrar a la casa')+' '+glifo('A'))}</button></div>`
 cuadro.hidden=false
 cuadro.querySelector('.si').onclick=e=>{e.stopPropagation();listo()}
 ctx.gente.abrir(dialogo)
}

const carroMeta={x:0,z:0,nombre:'el carro de Paola'}
const subir={tipo:'guion',texto:'Cruza la calle y súbete al carro de Paola, en el parqueadero',
 empezar(ctx){sacarAbuela(ctx)},
 punto(ctx){const c=carroDePaola(ctx);if(!c)return PARQUEADERO;carroMeta.x=c.x;carroMeta.z=c.z;return carroMeta},
 // Sirve cualquier carro: también hay quien prefiere tomar otro.
 revisar:ctx=>!!ctx.p.seat||enLaCuadra(ctx)||lejos(ctx.p,PORTAL)<45||!!ctx.piso.enBus}

const manejar={tipo:'guion',
 punto:()=>PORTAL,
 // Los domingos y festivos en la mañana la calzada central de la 26 es de la ciclovía y no deja pasar carros.
 // La de afuera, a mano derecha, sigue abierta hasta el portal.
 texto:()=>tr(cierre.dentro?'Lleva el carro al Portal El Dorado. Hoy hay ciclovía en la 26: ve por la calzada de la derecha':'Lleva el carro al Portal El Dorado, por la Calle 26'),
 revisar:ctx=>lejos(ctx.p,PORTAL)<45||enLaCuadra(ctx)||!!ctx.piso.enBus}

const abordar={tipo:'guion',
 texto:ctx=>tr(ctx.p.seat?'Deja el carro y entra a pie al portal':ctx.piso.enBus?ultima(ctx.piso.enBus)?'Este bus termina aquí: bájate y toma uno que salga del portal':'Este bus no va para la casa: bájate en la próxima':'Entra al portal y súbete a un bus que pare en Quinta Paredes o Corferias'),
 punto:ctx=>ctx.piso.estacion?puestos:ENTRADA,
 detalle:()=>tr('Rutas 1, G53 o S43'),
 revisar(ctx){const q=ctx.piso.enBus;return !!q&&sirve(q)||enLaCuadra(ctx)}}

// Las rutas que llegan al portal llevan el mismo número que las que salen.
const ultima=q=>q.indice>=q.r.paradas.length
const siesta={texto:'',usar(){}}
const viajarEnBus={tipo:'guion',
 texto(ctx){
  const q=ctx.piso.enBus
  if(!q)return tr('Súbete a otro bus que pare en Quinta Paredes o Corferias')
  return tr(sirve(q)||enParada(q)?'Bájate en Quinta Paredes o Corferias':'Te pasaste: bájate y toma uno de regreso')
 },
 empezar(ctx){ctx.datos.sentado=ctx.datos.notas=0},
 punto:()=>PARADA,
 // Son unos ocho minutos de verdad. Quien no quiera mirar por la ventana se puede dormir.
 accion(ctx){
  const q=ctx.piso.enBus
  if(!q||ctx.piso.enCabina||ctx.datos.sentado<4||q.p>0||!sirve(q))return null
  siesta.texto=tr('Dormir hasta Quinta Paredes');siesta.usar=()=>dormir(ctx)
  return siesta
 },
 revisar(ctx,dt){
  const {datos}=ctx
  if(ctx.piso.enBus){
   datos.sentado+=dt;datos.enBus=true
   if(datos.notas<NOTAS.length&&datos.sentado>8+datos.notas*45)ctx.say(tr(NOTAS[datos.notas++]))
  }
  else if(PARADAS.has(+ctx.piso.estacion?.id))return true
  return enLaCuadra(ctx)
 }}
const enParada=q=>q.p>0&&PARADAS.has(+q.r.paradas[q.indice-1]?.id)
async function dormir(ctx){
 const {p,piso,datos}=ctx
 if(datos.dormido)return
 datos.dormido=true
 try{
  await ctx.viajar(ANDEN.x,ANDEN.z,ANDEN.a,.05,'Quinta Paredes')
  if(lejos(p,ANDEN)>60)return
  // El viaje deja a la gente en la calle; aquí se despierta en el andén de la estación.
  Object.assign(p,{x:ANDEN.x,z:ANDEN.z,a:ANDEN.a});piso.instalar()
  ctx.say(tr('Te despertaste justo en tu parada'))
 }finally{datos.dormido=false}
}

const caminar={tipo:'guion',texto:'Camina hasta la casa de la abuela: la blanca de puerta roja, en la Calle 24C',
 // Ya en la puerta, la columna taparía el saludo.
 punto:ctx=>lejos(ctx.p,CASA)<8?null:CASA,
 detalle:ctx=>ctx.p.seat&&enLaCuadra(ctx)?tr('Bájate para saludar'):'',
 revisar:ctx=>!!ctx.datos.saludada}

export const LLEGADA=[
 {id:'llegada',titulo:'De vuelta en Bogotá',pago:40000,
  personaje:{nombre:'Paola',modelo:1,persona:'mujer05',x:-9705.47,z:2427.82,a:2.33,cota:-1},
  frase:'¡Llegaste! ¡Cinco años sin verte! Yo salgo de turno más tarde, pero toma las llaves: mi carro está en el parqueadero de enfrente. Déjalo en el Portal El Dorado, coge TransMilenio hasta Quinta Paredes y camina a la casa. ¡La abuela hizo ajiaco!',
  pasos:[subir,manejar,abordar,viajarEnBus,caminar],
  acabar(){if(abuela)abuela.ctx=null}}
]
