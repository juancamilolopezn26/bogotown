// Tiendas de ropa: un vendedor en el andén de cada almacén. Con E se abre el
// catálogo; "Probar" deja ver la pinta puesta en el personaje sin comprarla.
// Lo comprado queda en el ropero de las casas (casas.js) para siempre.
// Los almacenes con interior (ropero.js) se recorren a pie: el vendedor pasa a
// la caja, y cada perchero abre su parte del catálogo. Los demás, y los que no
// se puedan abrir, atienden en el andén.
import {puntoMini} from './personajes.js'
import {arsenal,pesos} from './arsenal.js'
import {tr} from './idioma.js'
import {doble,glifo} from './leyendas.js'
import {ropero,PINTAS,TIENDAS,pinta,personaDe} from './ropero.js'

const ROSA=0xff5fa2,TONO='#ff5fa2'

// vestir(persona): dibuja al jugador con esa persona (sin guardar nada).
// mundo: lo mismo que reciben las casas para sus interiores (casas.js).
export function ropa({hud,say,gente,liberar,vestir,alComprar,p,mundo}){
 const estilo=document.createElement('style')
 estilo.textContent=`#ropa,#ropero{right:max(14px,env(safe-area-inset-right));top:50%;transform:translateY(-50%);width:min(430px,94vw);max-height:84vh;overflow:auto;pointer-events:auto;
  background:#1a0b14ef;border:2px solid ${TONO};border-radius:18px;padding:16px 18px;box-shadow:0 8px 30px #000a;font-size:14px}
  #ropa header,#ropero header{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:8px}
  #ropa h3,#ropero h3{margin:0;font-size:18px;color:#ffc2dc}#ropa .plata,#ropero .plata{font-weight:700;color:var(--lime)}
  #ropa p,#ropero p{margin:0 0 10px;opacity:.85}
  #ropa h4,#ropero h4{margin:12px 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.7}
  #ropa .fila,#ropero .fila{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center;padding:6px 0;border-top:1px solid #ffffff14}
  #ropa .fila.vista,#ropero .fila.vista{background:#ff5fa21c;margin:0 -8px;padding:6px 8px;border-radius:10px}
  #ropa .fila small,#ropero .fila small{display:block;opacity:.65;font-size:12px}
  #ropa button,#ropero button{padding:6px 12px;border-radius:16px;background:${TONO};color:#2a0a1a;font-weight:600;min-width:78px}
  #ropa button.ver,#ropero button.ver{background:#ffffff26;color:#fff;min-width:0}
  #ropa button:disabled,#ropero button:disabled{background:#ffffff1a;color:#fff9;cursor:default}
  #ropa .salir,#ropero .salir{background:#ffffff26;color:#fff;min-width:0}
  @media(max-width:710px){#ropa,#ropero{font-size:12px;padding:12px;left:50%;right:auto;transform:translate(-50%,-50%)}}`
 document.head.appendChild(estilo)
 const caja=document.createElement('div')
 caja.id='ropa';caja.hidden=true
 caja.addEventListener('pointerdown',e=>e.stopPropagation())
 caja.addEventListener('click',e=>e.stopPropagation())
 hud.appendChild(caja)

 // uso: lo que abrió el panel adentro (perchero, espejo o caja).
 let actual=null,probada=null,uso=null
 const vendedores=TIENDAS.map(t=>gente.crear({...t.vendedor,tienda:t,color:ROSA,etiqueta:tr('Entrar a {lugar}',{lugar:t.nombre}),alHablar(){t.interior&&local?local.entrar(this,t.interior):abrir(this)}}))
 const panel={get q(){return actual},e:cerrar,raton:true,cerrar(){
  caja.hidden=true;actual=null;uso=null
  // Al salir sin comprar se vuelve a la pinta propia
  if(probada){probada=null;vestir(personaDe(ropero.puesta))}
 }}
 function abrir(q){actual=q;probada=null;pintar();caja.hidden=false;gente.abrir(panel);liberar?.()}
 function cerrar(){if(uso?.id==='espejo')local.retrato(false);gente.soltar(panel);panel.cerrar()}

 // ---- Interior ----
 // El vendedor atiende en la caja mientras el jugador está adentro.
 const local=mundo&&visita({mundo,p,say,
  alEntrar(q,interior){atender(q,interior);say(q.tienda.nombre+' · '+tr(q.tienda.lema))},
  alSalir(q){if(uso)cerrar();volverAlAnden(q)},
  // Con la policía detrás se compra afuera, como siempre.
  alFallar:abrir})
 // E adentro: cierra el panel o usa lo que esté al alcance. Siempre se queda con la tecla.
 function usar(){
  if(local?.cambiando)return true
  if(!local?.plano)return false
  if(uso){cerrar();return true}
  const q=local.cercano()
  if(q?.id==='puerta')local.salir()
  else if(q){
   uso=q;actual=local.dentro;probada=null
   if(q.id==='espejo')local.retrato(true)
   pintar();caja.hidden=false;liberar?.()
  }
  return true
 }
 function pintar(){
  if(!actual)return
  const t=actual.tienda,plata=arsenal.plata,vista=probada||ropero.puesta
  let grupo='',filas=''
  for(const q of PINTAS.filter(q=>q.tienda===t.id&&(!uso?.grupo||q.grupo===uso.grupo))){
   if(q.grupo!==grupo){grupo=q.grupo;filas+=`<h4>${tr(grupo)}</h4>`}
   const tiene=ropero.tiene(q.id),puesta=ropero.puesta===q.id
   filas+=`<div class="fila${vista===q.id?' vista':''}"><div><b>${tr(q.nombre)}</b><small>${tiene?(puesta?tr('La llevas puesta'):tr('En tu ropero')):pesos(q.precio)}</small></div>
    <button class="ver" data-ver="${q.id}" ${vista===q.id?'disabled':''}>${vista===q.id?tr('Puesta'):tr('Probar')}</button>
    <button data-pinta="${q.id}" ${tiene?(puesta?'disabled':''):plata<q.precio?'disabled':''}>${tiene?(puesta?tr('Comprada'):tr('Ponérmela')):tr('Comprar')}</button></div>`
  }
  caja.innerHTML=`<header><h3>${t.nombre}</h3><span class="plata">${pesos(plata)}</span><button class="salir">${doble(tr('Salir (E)'),tr('Salir')+' '+glifo('B'))}</button></header>
   <p>${tr(t.lema)} ${tr('Lo que compres queda en el ropero de tu casa.')}</p>${filas}`
  caja.querySelector('.salir').onclick=cerrar
  for(const b of caja.querySelectorAll('[data-ver]'))b.onclick=()=>{
   probada=b.dataset.ver===ropero.puesta?null:b.dataset.ver
   vestir(personaDe(b.dataset.ver));pintar()
  }
  for(const b of caja.querySelectorAll('[data-pinta]'))b.onclick=()=>{
   const id=b.dataset.pinta,q=pinta(id),falta=q.precio-arsenal.plata
   const error=ropero.tiene(id)?ropero.poner(id):falta>0?tr('Te faltan {plata}',{plata:pesos(falta)}):ropero.comprar(id)
   if(error){say(tr(error));return}
   probada=null
   alComprar?.();say(tr('{pinta} · puesta',{pinta:tr(q.nombre)}));pintar()
  }
 }
 arsenal.alCambiar(()=>{if(!caja.hidden)pintar()})
 // La pinta puesta siempre es la que se dibuja, se cambie donde se cambie.
 ropero.alCambiar(id=>{probada=null;vestir(personaDe(id))})

 return {
  usar,
  cancelar(){if(uso)cerrar();local?.cancelar()},
  actualizar(dt){
   local?.actualizar(dt)
   // El panel se cierra al alejarse de lo que lo abrió.
   if(uso&&local.cercano()?.id!==uso.id)cerrar()
  },
  // Etiqueta del botón de acción adentro (null: nada al alcance).
  etiqueta(){
   const q=local?.cercano()
   return uso?tr('Cerrar'):q?tr(q.etiqueta):null
  },
  get adentro(){return !!local?.plano},
  get lugar(){const q=local?.plano;return q?q.nombre+' · '+q.piso:''},
  get ocupado(){return !!uso||!!local?.cambiando},
  mini(map,p,scale){for(const q of vendedores)if(Math.hypot(q.x-p.x,q.z-p.z)<600)puntoMini(map,p,q.x,q.z,scale,TONO)},
  puntos:()=>vendedores.map(q=>({x:q.x,z:q.z,nombre:q.tienda.nombre,color:TONO}))
 }
}

// ---- Locales con interior ----
// Visita a pie a un local con interior (casaInterior.js): el fundido, la
// entrada, la salida al mismo andén y lo que pasa si un viaje la interrumpe.
// La usan los almacenes de ropa y la salsoteca (salsoteca.js).
// mundo: lo mismo que reciben las casas para sus interiores (casas.js).
//  - alEntrar(quien,interior): ya se está adentro, con la pantalla aún en negro.
//  - alSalir(quien): se salió por la puerta o por un viaje, la muerte o la R.
//  - preparar(interior): lo que deba estar listo antes de aclarar la pantalla. Es
//    opcional y se espera a lo sumo ESPERA: con mala señal se entra sin eso.
//  - alFallar(quien): no se pudo entrar (policía o descarga).
const ESPERA=6000
export function visita({mundo,p,say,preparar,alEntrar,alSalir,alFallar}){
 // sistema: casaInterior.js, cargado con la primera entrada. dentro: con quién
 // se entró. regreso: de dónde se entró, y allá se sale.
 // turno: un viaje en pleno fundido deja sin efecto la entrada o la salida.
 let sistema=null,dentro=null,regreso=null,cambiando=false,turno=0
 function fundir(v){
  const f=document.getElementById('fundido')
  if(f){f.textContent='';f.style.opacity=v}
  return new Promise(r=>setTimeout(r,v?330:60))
 }
 async function terminar(t){
  if(t!==turno)return
  await fundir(0)
  if(t===turno)cambiando=false
 }
 function dejar(){const q=dentro;dentro=null;alSalir(q)}
 return {
  async entrar(q,clave){
   if(cambiando||dentro||p.seat)return
   // Con la policía detrás no se entra.
   if(mundo.puede?.()){alFallar(q);return}
   const t=++turno
   cambiando=true
   try{
    await fundir(1)
    if(t!==turno)return
    if(!sistema){
     const {interiorCasa}=await import('./casaInterior.js')
     if(t!==turno)return
     sistema=interiorCasa({...mundo,p})
    }
    const interior=await sistema.cargar(clave)
    if(preparar)await Promise.race([preparar(interior),new Promise(r=>setTimeout(r,ESPERA))])
    if(t!==turno||p.seat)return
    const impedimento=mundo.puede?.()
    if(impedimento){say(impedimento);return}
    regreso={x:p.x,z:p.z,a:p.a+Math.PI}
    sistema.entrar(interior);dentro=q;alEntrar(q,interior)
   }catch(e){
    if(t!==turno)return
    console.warn('Interior de un local',e);alFallar(q)
   }finally{await terminar(t)}
  },
  async salir(){
   if(cambiando||!dentro)return
   const t=++turno
   cambiando=true
   try{
    await fundir(1)
    if(t!==turno||!sistema.adentro)return
    sistema.salir(regreso.x,regreso.z,regreso.a);dejar()
   }finally{await terminar(t)}
  },
  cancelar(){
   if(!cambiando)return
   turno++;cambiando=false;fundir(0)
  },
  actualizar(dt){
   sistema?.actualizar(dt)
   if(dentro&&!sistema.adentro&&!cambiando)dejar()
  },
  cercano:()=>sistema?.adentro?sistema.cercano():null,
  retrato(si){sistema?.retrato(si)},
  get cambiando(){return cambiando},
  get dentro(){return dentro},
  get plano(){return sistema?.adentro??null}
 }
}
// Quien atiende pasa del andén al local (vendedor: {u,v,a} del plano) y vuelve.
export function atender(q,interior){
 const {x,y,z}=interior.g.position,{u,v,a}=interior.plano.vendedor
 q.cota=y;q.g.position.set(x+u,y,z+v);q.g.rotation.y=a;q.marca.visible=false
}
export function volverAlAnden(q){
 q.cota=null;q.espera=0;q.orientado=false;q.marca.visible=true
 q.g.position.x=q.x;q.g.position.z=q.z
}
// Un local de una sola calle (x,z) no se baja con el juego: traer() lo importa y lo
// arma al acercarse. Mientras tanto ya sale en el mapa.
const CERCA=450
export function deZona({x,z,nombre,tono},p,traer){
 let local=null,pedido=false,reintento=0
 return {
  usar:()=>local?.usar()??false,cancelar(){local?.cancelar()},etiqueta:()=>local?.etiqueta()??null,
  actualizar(dt){
   if(local){local.actualizar(dt);return}
   if(pedido||Math.hypot(x-p.x,z-p.z)>CERCA||performance.now()<reintento)return
   pedido=true
   traer().then(q=>{local=q},e=>{console.warn(nombre,e);reintento=performance.now()+15000}).finally(()=>{pedido=false})
  },
  get adentro(){return !!local?.adentro},get lugar(){return local?.lugar??''},get ocupado(){return !!local?.ocupado},
  mini(map,p,scale){if(Math.hypot(x-p.x,z-p.z)<600)puntoMini(map,p,x,z,scale,tono)},
  puntos:()=>[{x,z,nombre,color:tono}]
 }
}
