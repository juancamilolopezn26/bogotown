// La rumba de la chiva: dos tonadas propias, compuestas para el juego y tocadas nota por nota, sin grabaciones.
// Cada fila es una voz con una letra o un número por corchea; «.» es silencio. Los números son semitonos desde la tónica.
export const TONADAS={
 cumbia:{nombre:'Cumbia sabrosa',corchea:.315,tonica:220,
  acordes:[0,0,5,0,-5,-5,0,0],menor:true,
  bajo:'0..70..7',guacharaca:'x.xxx.xx',tambora:'....x...',llamador:'..x...x.',maracas:'xxxxxxxx',
  gaita:[12,null,12,15,19,null,17,15, 12,null,null,10,12,null,null,null, 17,null,17,20,24,null,22,20, 19,null,17,null,15,null,12,null,
   14,null,14,17,19,null,17,14, 11,null,null,14,17,null,14,11, 12,null,15,null,19,null,15,12, 12,null,null,7,12,null,null,null]},
 champeta:{nombre:'Champeta de barrio',corchea:.27,tonica:196,
  acordes:[0,5,7,5,0,5,7,7],
  bajo:'0.0..7.0',guacharaca:'..x...x.',tambora:'x..x..x.',llamador:'....x..x',maracas:'x.x.x.x.',
  gaita:[12,16,19,null,16,19,null,16, 17,21,24,null,21,24,null,21, 19,23,26,null,23,26,24,23, 21,null,17,21,24,null,21,17,
   16,null,19,24,null,19,16,null, 17,null,21,24,null,21,17,null, 19,23,null,26,23,null,19,23, 26,null,24,null,23,null,19,null]}
}
const ORDEN=Object.keys(TONADAS)
// Programa cada corchea un cuarto de segundo antes de que suene. Si el juego se detiene, no quedan notas atrasadas: sigue desde ahora.
export function tocar(pulso,destino,clave){
 const t=TONADAS[clave],hz=n=>t.tonica*2**(n/12)
 let i=0,cuando=0
 return ahora=>{
  if(cuando<ahora)cuando=ahora+.03
  for(;cuando<ahora+.25;cuando+=t.corchea,i++){
   const k=i%8,compas=(i>>3)%t.acordes.length,raiz=t.acordes[compas],s=cuando
   const b=t.bajo[k]
   if(b!=='.')pulso(destino,s,t.corchea*1.7,.75,hz(raiz+ +b)/4,hz(raiz+ +b)/4,'triangle',.008)
   if(t.guacharaca[k]==='x')pulso(destino,s,.09,.2,5200,6400)
   if(t.maracas[k]==='x')pulso(destino,s,.035,.09,8200,8000)
   if(t.tambora[k]==='x')pulso(destino,s,.2,.8,118,48,'sine')
   if(t.llamador[k]==='x')pulso(destino,s,.11,.32,330,210,'triangle')
   // El acompañamiento va a contratiempo, como el acordeón o la guitarra.
   if(k%2)for(const n of [0,t.menor?3:4,7])pulso(destino,s,t.corchea*.6,.085,hz(raiz+n),hz(raiz+n),'square',.006)
   const n=t.gaita[i%t.gaita.length]
   if(n!==null){
    pulso(destino,s,t.corchea*1.5,.2,hz(n),hz(n),'sawtooth',.012)
    pulso(destino,s,t.corchea*1.5,.12,hz(n)*1.006,hz(n)*1.006,'square',.018)
   }
  }
 }
}
// La fiesta: en la que se maneja, el botón pasa por las tonadas y la apaga; las luces van con la música, también sin sonido.
// La del tráfico va de rumba por su cuenta (q.fiesta, criollos.js).
export function fiesta({p,ruidos,say,tr,haySonido}){
 let auto=null,tonada=-1,musica=null
 const vecinas=new Map(),callar=()=>{musica?.parar();musica=null}
 function apagar(){callar();if(auto)auto.fiesta=false;auto=null;tonada=-1}
 return {
  alternar(){
   if(auto!==p.seat)apagar()
   callar();tonada=haySonido()||tonada<0?tonada+1:ORDEN.length
   if(tonada===ORDEN.length){apagar();p.seat.fiesta=false;return say(tr('Rumba apagada'))}
   auto=p.seat;auto.fiesta=true
   say(tr(haySonido()?TONADAS[ORDEN[tonada]].nombre:'Luces prendidas · activa el sonido para oír la rumba'))
  },
  // Cada cuadro. Al bajarse se acaba; al quitar el sonido sólo se calla.
  actualizar(trafico){
   // Quien se sube a una que venía de rumba sigue con la música puesta.
   if(p.seat?.real==='chiva'&&p.seat.fiesta&&auto!==p.seat){apagar();auto=p.seat;tonada=0}
   if(auto){
    if(p.seat!==auto)apagar()
    else if(!haySonido())callar()
    else{musica??=ruidos.rumba(ORDEN[tonada]);musica.mover(p.x,p.z)}
   }
   for(const q of trafico){
    if(q.real!=='chiva')continue
    const m=vecinas.get(q)
    if(haySonido()&&q.fiesta&&q!==p.seat&&!q.tomado&&q.obj.visible&&(q.x-p.x)**2+(q.z-p.z)**2<95*95){
     if(m)m.mover(q.x,q.z);else vecinas.set(q,ruidos.rumba('cumbia'))
    }else if(m){m.parar();vecinas.delete(q)}
   }
  },
  apagar
 }
}
