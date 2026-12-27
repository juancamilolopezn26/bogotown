// Encargos por los barrios, cada uno en un sitio real fuera del norte. Las reglas van aquí;
// la forma de los pasos con guion está en encargos.js.
import {tr} from './idioma.js'
import {cuposCerca} from './cupos.js'

const {abs,hypot,max,min}=Math
const DESTINO=0x64f5e0
// Donde cabe la carga de tres bodegas (claves de perfilesCarro, cars.js).
const CARGA=new Set(['nhr','ducato','sprinter','trafic','h1','n300','kangoo','hilux8','frontier','ranger'])
// Quieto (m/s), qué tan cerca hay que parar (m) y cuánto se demora cada parada (s).
const QUIETO=1.3,CERCA=13,CARGAR=3,DESCARGAR=2.5
// Frescura: puntos que pierde por segundo y por golpe; un roce lento no la daña. A 13,5 m/s, lo que corre el camión, el viaje
// completo toma unos seis minutos y llega con 75.
const MERMA=.07,GOLPE=1.4,GOLPE_MIN=3,GOLPE_MAX=15
// Segundos que aguanta la carga sola antes de que se la lleven.
const SOLA=60
// La madrugada: empieza oscura y aclara de a poco. El sol sale a las seis, camino a Bosa.
const NOCHE=5.5,DIA=6.5,PASO_HORA=.05,CADA=20

// Quien recibe. Se crea la primera vez y se queda mientras el jugador siga cerca.
function quienRecibe(datos){
 let q=null
 const r={espera:false,llamar(ctx){
  r.espera=true
  q??=ctx.gente.crear({...datos,color:DESTINO,activo:()=>r.espera||q!==null&&q.g.visible&&q.d<90,
   alHablar(){ctx.say(tr(datos.nombre)+': '+tr(r.espera?datos.antes:datos.despues))}})
 }}
 return r
}

// ---------- Corabastos: el ajiaco de doña Edilma ----------
const LIBARDO={nombre:'Don Libardo',modelo:0,persona:'obrero01',x:-7927,z:10211,a:1}
// Hacia dónde corren las bodegas (giroCo, plazasMercadoDatos.js).
export const LARGO=[Math.cos(-.3875),Math.sin(-.3875)]
// Cada bodega se carga por su vía interna, donde el camión para sin tapar los muelles.
export const BODEGAS=[
 {x:-8000,z:10250,nombre:'Bodega 5',listo:'Papa criolla cargada. Vamos a la otra bodega.'},
 {x:-7965,z:10172,nombre:'Bodega 6',listo:'Mazorca cargada. Vamos a la otra bodega.'},
 {x:-8000,z:10120,nombre:'Bodega 7',listo:'Guascas cargadas. Vamos a la otra bodega.'}
]
export const KENNEDY={x:-7727.8,z:11174.4,nombre:'Plaza de mercado de Kennedy'}
export const BOSA={x:-9538.1,z:13286.7,nombre:'La tienda de doña Edilma'}
const efrain=quienRecibe({nombre:'Don Efraín',modelo:0,persona:'hombre12',x:-7725.1,z:11170.1,
 antes:'Arrímelo aquí al andén y vamos bajando la papa.',despues:'¡Gracias! Vaya con cuidado, que las guascas se marchitan.'})
const edilma=quienRecibe({nombre:'Doña Edilma',modelo:1,persona:'mujer14',x:-9542.1,z:13285.3,
 antes:'¿Eso es lo mío? ¡Bájelo, que el ajiaco no da espera!',despues:'Con esto sale ajiaco para toda la cuadra. ¡Dios le pague!'})

// El camión con carga: un texto si se perdió. Bajarse un momento se vale.
function perdido({p,datos:d},dt){
 const c=d.auto
 if(c.salud===0)return tr('El camión quedó averiado y la carga se perdió.')
 if(p.seat===c){d.sola=0;return ''}
 d.sola+=dt
 return d.sola>SOLA||hypot(c.x-p.x,c.z-p.z)>400?tr('Dejaste la carga sola y se la llevaron.'):''
}
// Avanza la parada en curso y dice si ya se cumplió. Arrancar antes de tiempo la reinicia.
function parada({p,datos:d},lugares,dura,dt){
 let en=null
 if(p.seat===d.auto&&abs(p.v)<QUIETO)for(const q of lugares)if(hypot(q.x-p.x,q.z-p.z)<CERCA){en=q;break}
 if(en!==d.en){d.en=en;d.parada=0}
 if(!en||(d.parada+=dt)<dura)return null
 d.en=null;d.parada=0
 return en
}
const camionero=({p,datos:d})=>p.seat===d.auto
// Con el camión solo, la columna lo señala a él.
function alCamion(d){d.donde.x=d.auto.x;d.donde.z=d.auto.z;return d.donde}
function estado(ctx,dura,verbo){
 const d=ctx.datos
 if(!camionero(ctx))return tr('Vuelve al camión · {n} s',{n:Math.ceil(SOLA-d.sola)})
 if(d.en)return verbo+' '+Math.floor(d.parada/dura*100)+' %'
 return d.fresca<100?tr('Frescura {n} %',{n:Math.round(d.fresca)}):''
}
// Aclara mientras se maneja, sólo si nadie movió la hora a otra parte del día.
function amanecer(ctx,dt){
 const d=ctx.datos
 if((d.reloj+=dt)<CADA)return
 d.reloj-=CADA
 const h=ctx.hora()
 if(h>=NOCHE&&h<DIA)ctx.ponerHora(min(DIA,Math.round((h+PASO_HORA)*100)/100))
}

const subirse={tipo:'guion',texto:'Súbete a un camión de los muelles',
 empezar(ctx){
  const d=ctx.datos
  Object.assign(d,{auto:null,muelle:null,faltan:BODEGAS.slice(),en:null,parada:0,fresca:100,sola:0,reloj:0,sacudida:0,
   antes:ctx.hora(),donde:{x:0,z:0,nombre:'El camión'}})
  ctx.ponerHora(NOCHE)
 },
 // El NPR más cercano que siga en su sitio. De los que están a lo largo del muelle: a los que están de cola la bodega les
 // tapa la vista al arrancar.
 punto({p,datos:d}){
  if(!d.muelle||d.muelle.vacio){
   let mejor=Infinity
   for(const c of cuposCerca(LIBARDO.x,LIBARDO.z,130))if(c.modelo==='nhr'&&c.ocupado&&!c.vacio&&abs(c.u*LARGO[0]+c.v*LARGO[1])>.7){
    const l=hypot(c.x-LIBARDO.x,c.z-LIBARDO.z)
    if(l<mejor){mejor=l;d.muelle=c}
   }
   d.donde.x=d.muelle?.x??-7979.4;d.donde.z=d.muelle?.z??10197.7
  }
  return d.donde
 },
 revisar({p,datos:d}){
  if(!p.seat||!CARGA.has(p.seat.real))return false
  d.auto=p.seat
  return true
 },
 detalle:({p})=>p.seat?tr('Aquí no cabe la carga'):''
}
const cargar={tipo:'guion',
 texto:({datos:d})=>tr('{texto} · faltan {n}',{texto:tr('Para en las bodegas marcadas y carga'),n:d.faltan.length}),
 punto:ctx=>camionero(ctx)?ctx.datos.faltan:alCamion(ctx.datos),
 revisar(ctx,dt){
  const {p,datos:d}=ctx
  // Mientras no lleve nada puede cambiar de camión.
  if(d.faltan.length===BODEGAS.length&&p.seat&&p.seat!==d.auto&&CARGA.has(p.seat.real))d.auto=p.seat
  const mal=perdido(ctx,dt);if(mal)return mal
  amanecer(ctx,dt)
  const q=parada(ctx,d.faltan,CARGAR,dt)
  if(!q)return false
  d.faltan.splice(d.faltan.indexOf(q),1)
  if(d.faltan.length)ctx.say(tr(q.listo))
  return !d.faltan.length
 },
 detalle:ctx=>estado(ctx,CARGAR,tr('Cargando'))
}
const llevar=(lugar,texto,quien)=>{
 const lugares=[lugar]
 return {tipo:'guion',texto,
  empezar(ctx){quien.llamar(ctx)},
  punto:ctx=>camionero(ctx)?lugar:alCamion(ctx.datos),
  revisar(ctx,dt){
   const d=ctx.datos,mal=perdido(ctx,dt)
   if(mal)return mal
   amanecer(ctx,dt)
   d.sacudida=max(0,d.sacudida-dt)
   d.fresca=max(0,d.fresca-MERMA*dt)
   if(!d.fresca)return tr('La carga llegó dañada: ya nadie la recibe.')
   return !!parada(ctx,lugares,DESCARGAR,dt)
  },
  // Un mismo choque avisa varios cuadros seguidos: cuenta una vez.
  choque(v,{p,datos:d}){
   if(d.sacudida||v<GOLPE_MIN||p.seat!==d.auto)return
   d.sacudida=.8;d.fresca=max(0,d.fresca-min(GOLPE_MAX,(v-GOLPE_MIN)*GOLPE))
  },
  detalle:ctx=>estado(ctx,DESCARGAR,tr('Descargando')),
  terminar(){quien.espera=false}
 }
}
export const encargosBarrio=[
 {id:'corabastos',titulo:'El ajiaco de doña Edilma',pago:60000,personaje:LIBARDO,
  frase:'No me llegó el conductor. Coja un camión del muelle, cargue papa, mazorca y guascas, y llévelo fresco a la plaza de Kennedy y a doña Edilma, en Bosa. Cada golpe le baja la paga.',
  pasos:[subirse,cargar,
   llevar(KENNEDY,'Lleva la papa a la plaza de mercado de Kennedy',efrain),
   llevar(BOSA,'Lleva lo del ajiaco a la tienda de doña Edilma, en Bosa',edilma)],
  cuenta:(pago,{datos:d})=>pago*(.4+.6*d.fresca/100),
  // Si no se cumple, la hora vuelve a donde estaba. Si se cumple, ya amaneció.
  acabar({hora,ponerHora,datos:d},logrado){if(!logrado&&hora()>=NOCHE&&hora()<=DIA)ponerHora(d.antes)}}
]
