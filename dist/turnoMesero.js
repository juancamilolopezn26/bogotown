// Turno de mesero en el corrientazo: la cuenta de mesas, pedidos y propinas.
// El salón está en salonCorrientazo.js y las teclas en corrientazo.js.
export const PLATOS=['ajiaco','sancocho','bandeja','mondongo']
export const DURA=120,MANOS=2
const PIDE=24,ESPERA=34,VISTO=4.5 // segundos: por pedir, por comer, y con el pedido a la vista
// estado de una mesa: 'lee' (la carta), 'pide', 'espera', 'come' o 'brava'.
export function turno({mesas,azar=Math.random}){
 const lista=Array.from({length:mesas},(_,i)=>({estado:'lee',plato:null,queda:[.5,4,9,15,21][i%5],visto:0}))
 let t=0,ganado=0,servidos=0,perdidos=0
 const manos=[]
 return {
  mesas:lista,manos,
  get resta(){return Math.max(0,DURA-t)},get ganado(){return ganado},get servidos(){return servidos},get perdidos(){return perdidos},
  // Cuánta paciencia le queda a la mesa, de 0 a 1.
  paciencia(i){const m=lista[i];return m.estado==='pide'?m.queda/PIDE:m.estado==='espera'?m.queda/ESPERA:1},
  // Atender una mesa: toma el pedido, sirve lo que lleve o vuelve a preguntar.
  atender(i){
   const m=lista[i]
   if(m.estado==='pide'){Object.assign(m,{estado:'espera',plato:PLATOS[Math.floor(azar()*PLATOS.length)],queda:ESPERA,visto:VISTO});return {que:'pedido',plato:m.plato}}
   if(m.estado!=='espera')return null
   const k=manos.indexOf(m.plato)
   if(k>=0){
    const pago=500+Math.round(7*m.queda/ESPERA)*100
    manos.splice(k,1);ganado+=pago;servidos++
    Object.assign(m,{estado:'come',queda:9+5*azar(),visto:0})
    return {que:'servido',pago}
   }
   if(manos.length){m.queda-=6;return {que:'equivocado'}}
   m.visto=VISTO;m.queda-=3
   return {que:'repite',plato:m.plato}
  },
  // Coge un plato de la barra. Con las manos llenas, deja uno igual si lo lleva.
  recoger(plato){
   if(manos.length<MANOS){manos.push(plato);return 'lleva'}
   const k=manos.indexOf(plato)
   if(k<0)return 'lleno'
   manos.splice(k,1);return 'deja'
  },
  // true cuando se acaba el turno.
  avanzar(dt){
   t+=dt
   for(const m of lista){
    m.queda-=dt;m.visto=Math.max(0,m.visto-dt)
    if(m.queda>0)continue
    if(m.estado==='pide'||m.estado==='espera'){perdidos++;Object.assign(m,{estado:'brava',plato:null,queda:5,visto:0})}
    else if(m.estado==='lee')Object.assign(m,{estado:'pide',queda:PIDE})
    else Object.assign(m,{estado:'lee',plato:null,queda:2+4*azar()})
   }
   return t>=DURA
  }
 }
}
