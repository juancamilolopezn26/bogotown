// Donde Rosalba, corrientazo de La Candelaria: se entra hablando con doña
// Rosalba en la puerta. Adentro se almuerza o se trabaja un turno de mesero:
// tomar pedidos, acordarse de cuál es cuál y llevar los platos antes de que la
// mesa se aburra. El local está en interiorCorrientazo.js, la gente y los platos
// en salonCorrientazo.js y la cuenta en turnoMesero.js.
import {puntoMini} from './personajes.js'
import {arsenal,pesos} from './arsenal.js'
import {tr} from './idioma.js'
import {doble,glifo} from './leyendas.js'
import {avisoAnden} from './avisoAnden.js'
import {visita,atender,volverAlAnden} from './visita.js'
import {turno as crearTurno,PLATOS} from './turnoMesero.js'

const TONO='#f2a33a',LEMA='Sopa, seco y jugo, como en la casa.'
const ROSALBA={nombre:'Doña Rosalba',modelo:1,persona:'mujer11',x:1804,z:8918}
export const NOMBRES={ajiaco:'Ajiaco',sancocho:'Sancocho',bandeja:'Bandeja',mondongo:'Mondongo'}
export const CARTA=[
 {id:'jugo',nombre:'Jugo de lulo',precio:4000,vida:15},
 {id:'corrientazo',nombre:'Corrientazo completo',precio:12000,vida:55},
 {id:'especial',nombre:'Ajiaco santafereño',precio:20000,vida:100}
]
export function restaurante({hud,say,gente,liberar,alPagar,curar,vida,p,mundo}){
 const estilo=document.createElement('style')
 estilo.textContent=`#corrientazo{right:max(14px,env(safe-area-inset-right));top:50%;transform:translateY(-50%);width:min(400px,94vw);max-height:84vh;overflow:auto;pointer-events:auto;
  background:#1d130aef;border:2px solid ${TONO};border-radius:18px;padding:16px 18px;box-shadow:0 8px 30px #000a;font-size:14px}
  #corrientazo header{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin-bottom:8px}
  #corrientazo h3{margin:0;font-size:18px;color:#ffdca6}#corrientazo .plata{font-weight:700;color:var(--lime)}#corrientazo p{margin:0 0 10px}
  #corrientazo .fila{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:7px 0;border-top:1px solid #ffffff14}
  #corrientazo .fila small{display:block;opacity:.7;font-size:12px}
  #corrientazo button{padding:6px 12px;border-radius:16px;background:${TONO};color:#2a1602;font-weight:600;min-width:78px}
  #corrientazo button:disabled{background:#ffffff1a;color:#fff9;cursor:default}#corrientazo .salir{background:#ffffff26;color:#fff;min-width:0}
  #turno{left:50%;top:max(14px,env(safe-area-inset-top));transform:translateX(-50%);background:#1d130ae0;border:1.5px solid ${TONO};border-radius:16px;padding:7px 16px;font-size:15px;font-weight:650;white-space:nowrap;text-align:center}
  #turno small{display:block;font-size:12px;font-weight:500;opacity:.85}
  @media(max-width:710px){#corrientazo{font-size:12px;padding:12px;left:50%;right:auto;transform:translate(-50%,-50%)}#turno{top:auto;bottom:calc(50% + 120px);font-size:13px}}`
 document.head.appendChild(estilo)
 const caja=document.createElement('div');caja.id='corrientazo';caja.hidden=true
 for(const e of ['pointerdown','click'])caja.addEventListener(e,e=>e.stopPropagation())
 const tablero=document.createElement('div');tablero.id='turno';tablero.hidden=true
 hud.appendChild(caja);hud.appendChild(tablero)

 // panel: null, 'caja' o 'fin'. turno: el que se está trabajando.
 let sala=null,panel=null,turno=null,cuerpo=null,plano=null,ultimo=null,escrito=''
 const rosalba=gente.crear({...ROSALBA,color:0xf2a33a,etiqueta:tr('Entrar a {lugar}',{lugar:'Donde Rosalba'}),alHablar(){local.entrar(this,'corrientazo')}})
 const local=visita({mundo,p,say,
  async preparar(interior){
   plano=interior.plano
   if(!sala){const {salon}=await import('./salonCorrientazo.js');sala??=salon({...mundo,g:interior.g})}
   await sala.cargar()
  },
  alEntrar(q,interior){atender(q,interior);say('Donde Rosalba · '+tr(LEMA))},
  // Irse a mitad de turno no quita lo ganado.
  alSalir(q){if(turno)cobrar();cerrar();sala?.apagar();volverAlAnden(q)},
  alFallar(){say(tr(mundo.puede?.()?'Con la policía detrás no te dejan entrar':'No se pudo abrir el local. Intenta otra vez.'))}})

 const anunciar=avisoAnden({mundo,p,quien:rosalba,du:-1.4,dv:.45,gira:Math.PI/2,nombre:'Aviso de Donde Rosalba',dibujar(g){
  g.fillStyle='#6b4425';g.fillRect(0,0,256,448);g.fillStyle='#22302a';g.fillRect(16,16,224,416);g.textAlign='center'
  const t=(s,y,fuente,color)=>{g.font=fuente;g.fillStyle=color;g.fillText(s,128,y)}
  t('Donde',80,'italic bold 46px Georgia','#ffe9a8');t('Rosalba',132,'italic bold 54px Georgia','#ffe9a8')
  t('CORRIENTAZO',192,'bold 27px Arial','#ffb59a');['Ajiaco','Sancocho','Bandeja','Mondongo'].forEach((s,i)=>t(s,244+i*42,'29px Georgia','#f4f1e6'));t('¡Siga, sin pena!',414,'italic 22px Georgia','#cfe3d6')
 }})
 function mostrar(cual){panel=cual;pintar();caja.hidden=false;liberar?.()}
 function cerrar(){panel=null;caja.hidden=true}
 function pintar(){
  if(!panel)return
  let h=`<header><h3>${panel==='fin'?tr(ultimo.servidos>=9?'¡Usted es una berraquera!':ultimo.servidos>=5?'Muy bien, mijo':'Mañana le va mejor'):'Doña Rosalba'}</h3><span class="plata">${pesos(arsenal.plata)}</span><button class="salir">${doble(tr('Salir (E)'),tr('Salir')+' '+glifo('B'))}</button></header>`
  if(panel==='fin')h+=`<p>${tr('Mesas servidas: {n} · se fueron bravas: {m}',{n:ultimo.servidos,m:ultimo.perdidos})}</p><p>${tr('Te ganaste {plata}.',{plata:pesos(ultimo.ganado)})}</p><button data-turno="1">${tr('Otro turno')}</button>`
  else h+=`<p>${tr('Toma el pedido de cada mesa, acuérdate de cuál es y llévale su plato antes de que se aburra. Puedes llevar dos.')}</p><button data-turno="1">${tr('Trabajar un turno · 2 minutos')}</button><p></p>`+
   CARTA.map(q=>`<div class="fila"><div><b>${tr(q.nombre)}</b><small>${pesos(q.precio)} · ${tr('+{n} de vida',{n:q.vida})}</small></div><button data-cosa="${q.id}" ${arsenal.plata<q.precio?'disabled':''}>${tr('Pedir')}</button></div>`).join('')
  caja.innerHTML=h
  caja.querySelector('.salir').onclick=cerrar
  for(const b of caja.querySelectorAll('[data-cosa]'))b.onclick=()=>pedir(b.dataset.cosa)
  for(const b of caja.querySelectorAll('[data-turno]'))b.onclick=empezar
 }
 arsenal.alCambiar(()=>{if(!caja.hidden)pintar()})
 function pedir(id){
  const q=CARTA.find(q=>q.id===id)
  if(vida()>=100){say(tr('Estás lleno: no te cabe nada más'));return}
  if(!arsenal.pagar(q.precio))return
  curar(q.vida);alPagar?.();say(tr('{cosa} · +{n} de vida',{cosa:tr(q.nombre),n:q.vida}))
 }

 // ---- Turno ----
 function empezar(){cerrar();turno=crearTurno({mesas:plano.usos.filter(q=>q.id==='mesa').length});tablero.hidden=false;escrito='';say(tr('¡A trabajar! Mira qué mesa levanta la mano.'))}
 function cobrar(){
  ultimo={ganado:turno.ganado,servidos:turno.servidos,perdidos:turno.perdidos}
  turno=null;tablero.hidden=true
  for(const q of plano.usos)if(q.id==='mesa'||q.id==='plato')q.oculto=true
  if(ultimo.ganado){arsenal.sumar(ultimo.ganado);alPagar?.()}
 }
 function servir(q){
  if(q.id==='plato'){
   if(turno.recoger(PLATOS[q.i])==='lleno')say(tr('Tienes las dos manos llenas'))
   return
  }
  const r=turno.atender(q.i)
  if(r?.que==='pedido'||r?.que==='repite')say(tr('Quieren {plato}',{plato:tr(NOMBRES[r.plato])}))
  else if(r?.que==='servido'){alPagar?.();say(tr('¡Buen provecho! +{plata}',{plata:pesos(r.pago)}))}
  else if(r?.que==='equivocado')say(tr('Eso no fue lo que pidieron'))
 }
 // Qué se ofrece ahora y con qué palabras. Una mesa que lee o come no se ofrece.
 function ofrecer(){
  for(const q of plano.usos){
   if(q.id==='mesa')q.oculto=!turno||!['pide','espera'].includes(turno.mesas[q.i].estado)
   else if(q.id==='plato')q.oculto=!turno
  }
 }
 function rotulo(q){
  if(q.id==='plato'){
   const nombre=tr(NOMBRES[PLATOS[q.i]])
   return turno.manos.length<2?tr('Llevar {plato}',{plato:nombre}):turno.manos.includes(PLATOS[q.i])?tr('Dejar {plato}',{plato:nombre}):tr('Manos llenas')
  }
  if(q.id==='mesa')return tr(turno.mesas[q.i].estado==='pide'?'Tomar el pedido':turno.manos.length?'Servir':'Preguntar otra vez')
  return tr(q.id==='caja'&&turno?'Terminar el turno':q.etiqueta)
 }
 function escribir(){
  const s=Math.ceil(turno.resta),h=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')} · ${pesos(turno.ganado)}<small>${turno.manos.length?turno.manos.map(q=>tr(NOMBRES[q])).join(' + '):tr('Manos libres')}</small>`
  if(h!==escrito)tablero.innerHTML=escrito=h
 }
 return {
  usar(){
   if(local.cambiando)return true
   if(!local.plano)return false
   if(panel){cerrar();return true}
   const q=local.cercano()
   if(q?.id==='puerta')local.salir()
   else if(q?.id==='caja'){if(turno){cobrar();mostrar('fin')}else mostrar('caja')}
   else if(q&&turno)servir(q)
   return true
  },
  cancelar(){cerrar();local.cancelar()},
  actualizar(dt){
   local.actualizar(dt);anunciar()
   if(!local.plano||!sala)return
   if(turno?.avanzar(dt)){cobrar();mostrar('fin')}
   ofrecer()
   // La figura cambia si se cambia de ropa; se busca su esqueleto una vez.
   const figura=mundo.jugador.figura
   if(turno&&figura&&cuerpo?.figura!==figura)cuerpo=sala.cuerpo(figura)
   if(turno)escribir()
   sala.actualizar(dt,turno,cuerpo,p)
   if(panel==='caja'&&local.cercano()?.id!=='caja')cerrar()
  },
  etiqueta(){const q=local.cercano();return panel?tr('Cerrar'):q?rotulo(q):null},
  get adentro(){return !!local.plano},
  get lugar(){const q=local.plano;return q?q.nombre+' · '+q.piso:''},
  get ocupado(){return !!panel||local.cambiando},
  // Para las pruebas.
  get turno(){return turno},
  mini(map,p,scale){if(Math.hypot(rosalba.x-p.x,rosalba.z-p.z)<600)puntoMini(map,p,rosalba.x,rosalba.z,scale,TONO)},
  puntos:()=>[{x:rosalba.x,z:rosalba.z,nombre:'Donde Rosalba',color:TONO}]
 }
}
