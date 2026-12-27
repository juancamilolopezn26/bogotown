// Policía y nivel de búsqueda (0 a 5 estrellas).
// Cada delito suma "calor", pero desde la tercera estrella el calor no basta: también hay que haber hecho algo
// más grave (REQUISITO). Cada estrella trae otra clase de unidad: patrulla, motos, camionetas con retenes,
// GOES con francotirador y, al final, la tanqueta. Si vas en carro, siguen tu recorrido hasta que te detengas
// y puedan bajarse. La búsqueda se apaga al perder el contacto visual, más rápido fuera de la zona que
// rastrean (el círculo del minimapa). Para capturar al jugador hace falta alcanzarlo a pie y que esté quieto.
// Los números que cambian con la dificultad del menú de pausa están todos en DIFICULTAD.
import {basePatrulla,distintivosPatrulla} from './cars.js'
import {calleCercana,bloqueo,cabeAuto,patrullas} from './espacio.js'
import {rutaPolicial} from './persecucion.js'
import {arsenal,pesos} from './arsenal.js'
import {tr} from './idioma.js'
import {motoPolicia,pose as posarMoto} from './rides.js'
import {cajaBlanco} from './desgaste.js'
import {tanqueta,CONTORNO_TANQUETA,VOLUMEN_TANQUETA,BOCA} from './tanqueta.js'

const UMBRAL=[0,1,130,350,650,1000]          // calor mínimo para 1..5 estrellas
const TOPE=1300
// Lo que además hay que haber hecho. h: agentes heridos y caídos, civiles caídos, unidades dañadas y segundos con cuatro estrellas.
const REQUISITO=[null,null,null,
 h=>h.agredidos>0||h.civiles>1,
 h=>h.agentes>1||h.agentes>0&&h.unidades>0,
 h=>h.agentes+h.unidades>4&&h.aguante>25]
// Por estrella, de 0 a 5. busca: segundos sin ser visto para que se rindan. dentro: qué tan rápido corren esos segundos
// dentro de la zona de rastreo. cupo: unidades a la vez. ruta: cuántas de ellas van detrás de un carro.
// delatan: probabilidad de que un vecino avise, cada 4 s. retenes: segundos entre uno y otro (0: no hay).
export const DIFICULTAD={
 tranquila:{busca:[0,10,14,18,22,26],dentro:1,cupo:[0,1,2,3,4,4],ruta:[0,1,1,2,2,2],francos:[0,0,0,0,0,1],retenes:[0,0,0,0,40,30],delatan:0,tino:.75,vida:.8,pausa:1.35},
 normal:{busca:[0,13,20,30,42,55],dentro:.5,cupo:[0,1,3,4,5,6],ruta:[0,1,2,3,3,4],francos:[0,0,0,0,1,2],retenes:[0,0,0,26,20,15],delatan:.14,tino:1,vida:1,pausa:1},
 brava:{busca:[0,18,30,45,60,80],dentro:.35,cupo:[0,2,4,5,6,7],ruta:[0,2,3,3,4,4],francos:[0,0,0,1,2,3],retenes:[0,0,30,18,14,10],delatan:.25,tino:1.25,vida:1.3,pausa:.7}
}
// Unidades que se turnan en cada estrella. La tanqueta es una sola a la vez.
const UNIDADES=[null,['patrulla'],['moto','moto','patrulla'],['camioneta','moto','patrulla','moto'],['goes','moto','camioneta','moto'],['tanqueta','goes','moto','goes','camioneta']]
// modelo: la carrocería preferida. gente: cuántos traen. velocidad en m/s: base y lo que suma cada estrella.
const CLASE={
 patrulla:{gente:2,velocidad:[22,1.5]},
 moto:{gente:1,velocidad:[27,2],armas:['glock17']},
 camioneta:{modelo:'frontier',gente:2,velocidad:[22,1.5],armas:['r870','mp5']},
 goes:{modelo:'trafic',oscura:true,gente:2,velocidad:[23,1.5],armas:['galil','mp5'],vida:60,nombre:'GOES'},
 tanqueta:{gente:2,velocidad:[13,1],armas:['galil','galil'],vida:60,nombre:'GOES'}
}
const LLEGADA=['','',tr('¡2 estrellas! Llegan las motos'),tr('¡3 estrellas! Camionetas y retenes en la vía'),tr('¡4 estrellas! Viene el GOES: cuídate del láser rojo'),tr('¡5 estrellas! Sacaron la tanqueta')]
const CONTORNO_MOTO={ancho:.42,largo:1.05,centro:0,eje:.62},VOLUMEN_MOTO=cajaBlanco(.36,1.72,1.02)
// Metros a la redonda en los que la gente huye del jugador, por estrella.
const MIEDO=[0,0,10,16,22,28]
const radioZona=n=>45+n*15
// Un único cargo por impacto. La gravedad prima sobre el número de balas.
const DELITO={disparo:35,peaton:115,herida:20,bajaPeaton:240,robo:80,policia:245,bajaPolicia:400}
const MUDA={mover(){},parar(){}}
const ARMAS_NIVEL=[null,['beretta92'],['beretta92','glock17'],['glock17','mp5'],['mp5','galil'],['galil','galil']]

export function policia({T,scene,p,altura,say,hud,salud,enemigos,ruidos,alCapturar,armado,despejado,accesible=()=>true,
 dificultad=()=>'normal',testigo=()=>true,asustar}){
 const guardias=[]
 const ruta=rutaPolicial(p,cabeAuto,despejado)
 let avisoX=p.x,avisoZ=p.z,refuerzo=false,desdeAviso=0
 let calor=0,estrellas=0,sinVer=0,espera=4,captura=0,llego=false
 // Lo que ya hizo en esta búsqueda, los francotiradores apostados y los relojes de cada recurso.
 const hechos={agredidos:0,agentes:0,civiles:0,unidades:0,aguante:0},francos=[],motos=[]
 let turno=0,relojReten=12,relojFranco=6,relojMiedo=0,relojVecino=4,relojRastreo=0,avisos=0
 const D=()=>DIFICULTAD[dificultad()]||DIFICULTAD.normal

 // ---- Interfaz: estrellas bajo la plata ----
 const estilo=document.createElement('style')
 estilo.textContent=`#estrellas{right:max(22px,env(safe-area-inset-right));top:calc(var(--top) + 84px);font-size:22px;letter-spacing:2px;
  text-shadow:0 2px 0 #000,0 0 6px #000c;pointer-events:none;transition:opacity .2s}
  #estrellas i{font-style:normal;color:#ffffff38}#estrellas i.on{color:#ffd23f}
  #estrellas.parpadea i.on{animation:parpadeo .5s steps(2) infinite}@keyframes parpadeo{50%{color:#ffffff60}}
  #hud:has(#estrellas:not([hidden])) #mision{top:calc(var(--top) + 122px)}
  @media(pointer:coarse),(max-width:730px){#estrellas{font-size:17px;right:var(--mx);top:calc(var(--top) + 130px)}
   #hud:has(#estrellas:not([hidden])) #mision{top:calc(var(--top) + 156px)}}
  @media(pointer:coarse) and (max-height:480px){#estrellas{top:calc(var(--top) + 91px)}#hud:has(#estrellas:not([hidden])) #mision{top:calc(var(--top) + 113px)}}`
 document.head.appendChild(estilo)
 const caja=document.createElement('div');caja.id='estrellas';caja.hidden=true
 hud.appendChild(caja)
 let ultimo=0,parpadea=false
 function pintar(){
  const animar=estrellas>0&&sinVer>2
  if(animar!==parpadea){parpadea=animar;caja.classList.toggle('parpadea',animar)}
  if(ultimo===estrellas)return
  ultimo=estrellas
  caja.hidden=!estrellas
  const html=[1,2,3,4,5].map(n=>`<i class="${n<=estrellas?'on':''}">★</i>`).join('')
  caja.innerHTML=html
 }

 // ---- Delitos ----
 // Sube hasta donde alcancen el calor y lo hecho. Sólo baja al terminar la búsqueda.
 function subir(){
  const antes=estrellas
  while(estrellas<5&&calor>=UMBRAL[estrellas+1]&&(REQUISITO[estrellas+1]?.(hechos)??true))estrellas++
  if(estrellas===antes)return
  // La unidad nueva es la primera en llegar.
  turno=0
  if(estrellas>1)say(LLEGADA[estrellas])
  pintar()
 }
 function crimen(tipo){
  if(salud.muerto)return
  // Sin estrellas, un delito que nadie vio no llega a la Policía. El robo lo denuncia el conductor.
  if(!estrellas&&(tipo==='peaton'||tipo==='bajaPeaton'||tipo==='herida')&&!testigo())return
  if(tipo==='policia'||tipo==='bajaPolicia')hechos.agredidos++
  if(tipo==='bajaPolicia')hechos.agentes++
  if(tipo==='bajaPeaton')hechos.civiles++
  avisoX=p.x;avisoZ=p.z;desdeAviso=0
  if(tipo==='bajaPolicia'){refuerzo=true;espera=Math.min(espera,3)}
  const antes=estrellas
  calor=Math.min(TOPE,calor+(DELITO[tipo]||40))
  subir()
  if(estrellas>antes){
   const vehiculo=p.seat?.ride?(p.seat.tipo==='bike'?'una bicicleta':'una moto'):p.seat?.tm||p.seat?.bus?'un bus':'un carro'
   if(estrellas<2)say(tipo==='robo'?tr('¡Robaste {vehiculo}! La policía te busca',{vehiculo:tr(vehiculo)}):tr('¡La policía te busca!'))
   espera=Math.min(espera,antes?3:5)
  }
  sinVer=0;pintar()
 }
 function limpiar(motivo){
  ruta.limpiar()
  calor=0;estrellas=0;sinVer=0;captura=0;llego=false;espera=4
  refuerzo=false;desdeAviso=0
  for(const e of guardias){
   enemigos.quitar(e)
   e.puesto.agente=null
   if(e.puesto.g)e.puesto.g.visible=true
  }
  guardias.length=0
  for(const e of francos)enemigos.quitar(e)
  francos.length=0
  Object.assign(hechos,{agredidos:0,agentes:0,civiles:0,unidades:0,aguante:0})
  turno=avisos=0;relojReten=12;relojFranco=6;relojVecino=4
  while(patrullas.length)quitarPatrulla(patrullas.at(-1))
  if(motivo)say(motivo)
  pintar()
 }

 // ---- Patrullas ----
 // Un carro armado del juego, pintado de blanco con franja verde y balizas
 function carroPolicia(fuente,oscura){
  // Copiar solo el modelo cercano. No heredar la visibilidad del lote a distancia.
  const g=new T.Group(),recursos=[]
  for(const pieza of fuente.detalles){
   if(pieza.name==='persona')continue
   const m=pieza.clone(false)
   m.visible=m.matrixWorldAutoUpdate=true
   if(m.name==='chapa'){
    m.material=m.material.clone()
    // Three no copia los enlaces del shader al clonar el material.
    m.material.onBeforeCompile=pieza.material.onBeforeCompile
    m.material.customProgramCacheKey=pieza.material.customProgramCacheKey
    m.material.color.setHex(oscura?0x17191c:0xf2f4f1)
    recursos.push(m.material)
   }else if(m.name==='rin'||m.name==='faro'){
    // No copiar el movimiento de las ruedas ni los intermitentes del donante.
    m.material=m.material.clone()
    recursos.push(m.material)
   }else if(m.name==='luna'){
    m.material=new T.MeshPhongMaterial({color:0x1d2a33,specular:0x8899aa,shininess:80,transparent:true,opacity:.82})
    recursos.push(m.material)
   }
   g.add(m)
  }
  if(fuente.sombra){const sombra=fuente.sombra.clone(false);sombra.visible=true;g.add(sombra)}
  // Sobre una malla real la franja y el letrero siguen la carrocería y la
  // baliza va sobre el techo; en el carro generado, la caja de siempre. Las
  // geometrías medidas y la tinta son compartidas: solo se libera lo propio.
  const verde=new T.MeshStandardMaterial({color:oscura?0x3a4147:0x17693a}),propios=distintivosPatrulla(fuente,oscura)
  let alto=1.62,largo=-.1
  recursos.push(verde)
  if(propios){
   g.add(new T.Mesh(propios.franja,verde))
   if(propios.letrero)g.add(new T.Mesh(propios.letrero,propios.tinta))
   alto=propios.techo[0]+.06;largo=propios.techo[1]
  }else{
   const franja=new T.Mesh(new T.BoxGeometry(1.86,.16,3.4),verde)
   franja.position.y=.78;g.add(franja);recursos.push(franja.geometry)
  }
  const roja=new T.Mesh(new T.BoxGeometry(.5,.14,.22),new T.MeshBasicMaterial({color:0xff2020}))
  const azul=new T.Mesh(new T.BoxGeometry(.5,.14,.22),new T.MeshBasicMaterial({color:0x2050ff}))
  roja.position.set(-.3,alto,largo);azul.position.set(.3,alto,largo);g.add(roja,azul)
  for(const m of [roja,azul])recursos.push(m.geometry,m.material)
  g.userData={roja,azul,recursos}
  scene.add(g)
  return g
 }
 // Busca un punto de calle libre a cierta distancia del jugador
 function puntoDeCalle(min,max,fuente){
  const caja={contorno:fuente.contorno}
  for(let i=0;i<160;i++){
   const r=min+Math.random()*(max-min),t=Math.random()*Math.PI*2
   const x=avisoX+Math.sin(t)*r,z=avisoZ-Math.cos(t)*r
   const [d,,a]=calleCercana(x,z)
   // d es la distancia al borde de la vía: negativa dentro de la calzada
   if(!(d<-.98)||bloqueo(x,z,2.4,null,true)||cabeAuto(x,z,a,caja,0))continue
   const dx=Math.cos(a)*1.9,dz=Math.sin(a)*1.9
   if(bloqueo(x+dx,z+dz,.32)||bloqueo(x-dx,z-dz,.32))continue
   return {x,z,a}
  }
  return null
 }
 // La patrulla llega andando por la calle y frena a ~2,6 m/s² hasta el punto
 // (28 m desde 12 m/s, o 16 m desde 9 m/s). Todo el camino debe ser calzada
 // donde quepa el carro, sin paredes ni carros parqueados (el tráfico se revisa
 // al salir). Si no hay camino en ningún sentido, aparece parqueada.
 const FRENO=2.6
 function camino(punto,a,L,fuente){
  const fx=Math.sin(a),fz=-Math.cos(a)
  for(let s=4;s<=L;s+=4){
   const x=punto.x-fx*s,z=punto.z-fz*s
   if(!(calleCercana(x,z)[0]<-.98)||cabeAuto(x,z,a,{contorno:fuente.contorno},0)||Math.hypot(x-p.x,z-p.z)<5)return false
  }
  return true
 }
 function agente(x,z,arma,nivel,clase){
  const d=D(),nombre=clase?.nombre||tr('Policía')
  const e=enemigos.crear({nombre,persona:'policia01',x,z,arma,vida:Math.round((80+nivel*15+(clase?.vida||0))*d.vida),
   precision:(.75+nivel*.07)*d.tino,color:clase?.nombre?'#ffb347':'#5ab1ff',tactico:!!clase?.nombre})
  e.persigue=true;e.policia=true
  e.parar=()=>estrellas<=2&&!p.seat?1.6:p.seat?6:9
  e.dispara=()=>estrellas>=3||!!p.seat||!!armado?.()
  return e
 }
 // Relevar la figura de ambientación por un solo actor de la persecución.
 function incorporar(q){
  if(q.agente)return q.agente
  const e=agente(q.x,q.z,'beretta92',1)
  enemigos.activar(e,true);e.a=q.a;e.puesto=q
  q.g.visible=false;q.agente=e;q.alarma=0
  guardias.push(e)
  return e
 }
 // La clase que sigue en el turno de esta estrella.
 function siguiente(){
  const lista=UNIDADES[estrellas]
  let tipo=lista[turno%lista.length]
  if(tipo==='tanqueta'&&patrullas.some(q=>q.clase==='tanqueta'))tipo=lista[++turno%lista.length]
  return tipo
 }
 // Lo que hace falta saber de una clase antes de buscarle sitio.
 function fuenteDe(tipo){
  if(tipo==='moto')return {contorno:CONTORNO_MOTO,ride:true}
  if(tipo==='tanqueta')return {contorno:CONTORNO_TANQUETA}
  return basePatrulla(CLASE[tipo].modelo)
 }
 // El vehículo ya armado, con lo que desgaste.js necesita para recibir tiros.
 function vestir(tipo,fuente){
  if(tipo==='moto'){
   const q=motos.pop()||motoPolicia()
   Object.assign(q,{px:null,pz:null,tomado:true,volumen:VOLUMEN_MOTO,fragilidad:2.2})
   q.obj.visible=true
   return {q,g:q.obj}
  }
  if(tipo==='tanqueta'){const g=tanqueta(T,scene);return {q:{volumen:VOLUMEN_TANQUETA,fragilidad:.12,suv:true},g}}
  return {q:{id:fuente.id,sport:fuente.sport,suv:fuente.suv,lejos:fuente.lejos,silueta:fuente.silueta},g:carroPolicia(fuente,CLASE[tipo].oscura)}
 }
 // Con varias unidades basta con oír tres sirenas.
 const conSirena=()=>patrullas.filter(q=>q.sirena!==MUDA).length<3?ruidos.sirena():MUDA
 function crearUnidad(tipo,fuente,punto,datos){
  const {q,g}=vestir(tipo,fuente),clase=CLASE[tipo],armas=clase.armas||ARMAS_NIVEL[estrellas]
  // Los policías vienen adentro; se bajan al detenerse el carro.
  const agentes=Array.from({length:clase.gente},(_,i)=>agente(punto.x,punto.z,armas[i]??armas[0],estrellas,clase))
  Object.assign(q,punto,{clase:tipo,contorno:fuente.contorno,obj:g,g,salud:100,nivel:punto.nivel||0,agentes,sirena:conSirena(),t:0,
   seguimiento:punto.seguimiento,bajaron:false,varada:false,inactiva:0,llega:0,llegada:0,fin:{x:punto.x,z:punto.z},tiro:2+Math.random()*2,...datos})
  patrullas.push(q)
  return q
 }
 function nuevaPatrulla(enMarcha,puesto){
  const tipo=siguiente(),fuente=fuenteDe(tipo)
  if(!fuente)return false
  // Las motos se abren a lado y lado de la fila.
  const lado=tipo==='moto'?(turno%2?1.75:-1.75):0
  let punto=enMarcha?ruta.salida(fuente,puesto,lado):null,rumbo=punto?.a??0,llegada=0
  if(!enMarcha){
   // Para la llegada a pie, preferir un punto con vía libre para frenar.
   busca:for(let i=0;i<6;i++){
    const q=puntoDeCalle(26,60,fuente)
    if(!q)continue
    punto??=q;rumbo=punto.a
    for(const L of [28,16])for(const a of [q.a,q.a+Math.PI])if(camino(q,a,L,fuente)){punto=q;rumbo=a;llegada=L;break busca}
   }
  }
  if(!punto)return false
  const q=crearUnidad(tipo,fuente,punto,{a:rumbo,llegada})
  if(enMarcha){situar(q);llego=true}
  else moverPatrulla(q,0)
  turno++
  return true
 }
 // Retén: una camioneta atravesada más adelante, en la vía que lleva el jugador, con los agentes detrás.
 function reten(){
  const signo=p.v<0?-1:1,ux=Math.sin(p.a)*signo,uz=-Math.cos(p.a)*signo,fuente=fuenteDe('camioneta')
  if(!fuente)return false
  for(let i=0;i<5;i++){
   const r=85+Math.random()*40,l=(Math.random()-.5)*r*.3,x=p.x+ux*r-uz*l,z=p.z+uz*r+ux*l
   const [d,,rumbo]=calleCercana(x,z)
   if(!(d<-2.4)||Math.abs(Math.cos(rumbo-p.a))<.8)continue
   for(const giro of [Math.PI/2,1.05,-1.05]){
    const a=rumbo+giro
    if(cabeAuto(x,z,a,{contorno:fuente.contorno},0))continue
    const q=crearUnidad('camioneta',fuente,{x,z,a},{bajaron:true,reten:true})
    situar(q);llego=true
    q.agentes.forEach((e,j)=>{
     // Detrás del carro, uno hacia cada punta.
     const s=(j?1:-1)*1.3
     let X=x+ux*2.1+Math.sin(a)*s,Z=z+uz*2.1-Math.cos(a)*s
     if(bloqueo(X,Z,.3,q)){X=x+ux*2.1;Z=z+uz*2.1}
     e.x=X;e.z=Z;enemigos.activar(e,true);e.a=Math.atan2(-ux,uz)
     // No abandonan el puesto mientras el jugador venga en carro.
     e.parar=()=>p.seat?60:estrellas<=2?1.6:9
    })
    return true
   }
  }
  return false
 }
 // Un puesto de tiro a 42-68 m con el jugador a la vista. Un intento por llamada: mirar el tramo completo cuesta.
 function apostarFranco(){
  const r=42+Math.random()*26,t=Math.random()*Math.PI*2,x=p.x+Math.sin(t)*r,z=p.z-Math.cos(t)*r
  if(bloqueo(x,z,.35)||!despejado({x,z}))return false
  const e=enemigos.crear({nombre:tr('Tirador de élite'),persona:'policia01',x,z,arma:'r700',vida:Math.round(90*D().vida),precision:D().tino,color:'#ff7a5c',tactico:true})
  e.policia=e.franco=true;e.persigue=false;e.alcance=95;e.oculto=0
  enemigos.activar(e,true);e.a=Math.atan2(p.x-x,z-p.z);e.ve=true
  francos.push(e)
  return true
 }
 function situar(q){
  if(q.clase==='moto'){posarMoto(q);return}
  if(q.clase==='tanqueta'){
   const paso=Math.hypot(q.x-(q.antesX??q.x),q.z-(q.antesZ??q.z))
   for(const m of q.g.userData.ruedas)m.rotation.x-=paso/.58
   q.antesX=q.x;q.antesZ=q.z
  }
  q.suelo=altura(q.x,q.z)+q.nivel+.187
  q.g.position.set(q.x,q.suelo,q.z);q.g.rotation.set(0,-q.a,0)
 }
 // Posición durante la llegada, frenando parejo: falta L·(1-t/T)² con T=√(2L/a).
 function moverPatrulla(q,dt){
  const T=Math.sqrt(2*q.llegada/FRENO)
  q.llega=Math.min(T,(q.llega||0)+dt)
  const falta=q.llegada?q.llegada*(1-q.llega/T)**2:0
  q.x=q.fin.x-Math.sin(q.a)*falta;q.z=q.fin.z+Math.cos(q.a)*falta
  situar(q)
  if(falta>0||q.bajaron)return
  desembarcar(q)
 }
 function desembarcar(q){
  // Detenida: conductor por la izquierda y copiloto por la derecha, en las
  // puertas delanteras; si un lado da contra algo, ambos por el otro.
  q.bajaron=true;llego=true
  if(q.clase==='moto'){q.tomado=false;situar(q)}
  const fx=Math.sin(q.a),fz=-Math.cos(q.a),rx=Math.cos(q.a),rz=Math.sin(q.a)
  const libre=lado=>!bloqueo(q.x+rx*lado*1.7,q.z+rz*lado*1.7,.3,q)
  q.agentes.forEach((e,i)=>{
   let lado=i?1:-1,atras=0
   if(!libre(lado)&&libre(-lado)){lado=-lado;atras=i*.9}
   e.x=q.x+rx*lado*1.02+fx*(.3-atras);e.z=q.z+rz*lado*1.02+fz*(.3-atras)
   enemigos.activar(e,true)
   e.rastroX=avisoX;e.rastroZ=avisoZ
   e.a=Math.atan2(rx*lado,-rz*lado)
   e.salir={ux:rx*lado,uz:rz*lado,t:.6}
  })
 }
 function quitarPatrulla(q){
  q.sirena.parar()
  for(const e of q.agentes)enemigos.quitar(e)
  patrullas.splice(patrullas.indexOf(q),1)
  // Las motos se guardan armadas para la siguiente vez.
  if(q.clase==='moto'){q.obj.visible=false;motos.push(q);return}
  scene.remove(q.g)
  // La carrocería comparte geometrías y acabados con el auto original.
  for(const recurso of q.g.userData.recursos)recurso.dispose()
 }
 // Tiros desde la unidad: la torreta siempre que lo vea; los demás, sólo en plena persecución y desde tres estrellas.
 const tirador=(arma,nombre)=>({arma,nombre,a:0})
 const ARMA_TORRE={id:'galil',clase:2,daño:46},ARMA_MOVIL={id:'glock17',clase:1,daño:30}
 const torreta=tirador(ARMA_TORRE,tr('La tanqueta')),copiloto=tirador(ARMA_MOVIL,tr('Policía')),boca={x:0,y:0,z:0}
 function dispararUnidad(q,dt){
  const tanque=q.clase==='tanqueta'
  if(q.varada||q.reten||!tanque&&(q.bajaron||estrellas<3))return
  const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz)
  if(tanque){
   // La torreta gira hacia el jugador a unos 75° por segundo.
   const torre=q.g.userData.torre,falta=-Math.atan2(dx,-dz)+q.a-torre.rotation.y,giro=Math.atan2(Math.sin(falta),Math.cos(falta))
   torre.rotation.y+=Math.max(-1.3*dt,Math.min(1.3*dt,giro))
   if(Math.abs(giro)>.25)return
  }
  if((q.tiro-=dt)>0)return
  q.tiro=.4
  if(d>(tanque?60:32)||d<3||!despejado(tanque?{x:q.x,z:q.z,suelo:q.suelo+1.3}:q))return
  // Ráfagas de cuatro tiros y una pausa para poder moverse.
  q.rafaga=(q.rafaga||0)+1
  q.tiro=tanque?(q.rafaga%4?.16:2.3*D().pausa):(1.5+Math.random())*D().pausa
  const u=dx/d,v=dz/d,r=tanque?BOCA.r:.7
  boca.x=q.x+u*r;boca.z=q.z+v*r;boca.y=(tanque?q.suelo+BOCA.y:q.g.position.y+1.25)
  const quien=tanque?torreta:copiloto
  enemigos.tirar(quien,0,Math.max(.08,(tanque?.5:.34)-d*.007)*(p.seat?.6:1)*D().tino,boca)
  ruidos.disparo?.(quien.arma.id,boca)
 }
 // Sin contacto, los que van a pie barren la zona en vez de quedarse en el último punto.
 function rastrear(){
  const R=Math.min(radioZona(estrellas),14+sinVer*2.2)
  for(const e of enemigos.lista){
   if(!e.policia||e.franco||!enemigos.vivo(e)||e.ve)continue
   const t=Math.random()*Math.PI*2,r=R*Math.sqrt(Math.random()),x=avisoX+Math.sin(t)*r,z=avisoZ-Math.cos(t)*r
   if(!bloqueo(x,z,.35)){e.rastroX=x;e.rastroZ=z}
  }
 }

 function actualizar(dt,quieto){
  if(!estrellas)return
  if(salud.muerto){limpiar();return}
  // Patrullas: balizas, sirena y limpieza de las que quedaron lejos
  ruta.registrar()
  const d=D()
  if(estrellas===4)hechos.aguante+=dt
  if(estrellas<5)subir()
  if((relojMiedo-=dt)<=0){relojMiedo=.9;if(MIEDO[estrellas])asustar?.(MIEDO[estrellas],estrellas)}
  const radio=llego&&sinVer===0
  let equipos=0,enRuta=0,visto=false,alcance=false
  function revisar(e){
   if(!enemigos.vivo(e)||e.salir||e.tumbo)return
   if(e.ve)visto=true
   if(!p.seat&&quieto&&!alcance&&Math.hypot(e.x-p.x,e.z-p.z)<2.4&&accesible(e))alcance=true
  }
  for(const e of guardias)revisar(e)
  for(let i=patrullas.length-1;i>=0;i--){
   const q=patrullas[i]
   q.t+=dt
   // Averiada a tiros: se bajan donde quedó, sin sirena ni balizas.
   if(q.salud===0&&!q.varada){
    hechos.unidades++
    q.varada=true;q.sirena.parar();q.sirena=MUDA
    if(!q.bajaron){
     const v=q.seguimiento?.v||0
     desembarcar(q)
     // El de la moto sale rodando con ella.
     if(q.clase==='moto'){const e=q.agentes[0];e.salir=null;e.atropellar({dx:Math.sin(q.a),dz:-Math.cos(q.a),dist:Math.min(4,.6+v*.25),fuerza:4,caida:true,auto:q})}
    }
   }
   dispararUnidad(q,dt)
   if(!q.bajaron){
    if(q.seguimiento){
     const v=CLASE[q.clase].velocidad,bajar=ruta.avanzar(q,dt,v[0]+v[1]*estrellas,radio)
     situar(q)
     if(q.seguimiento.ve)visto=true
     if(bajar)desembarcar(q)
     else enRuta++
    }else moverPatrulla(q,dt)
   }
   const on=Math.floor(q.t*4)%2
   q.g.userData.roja.visible=!q.varada&&!!on;q.g.userData.azul.visible=!q.varada&&!on
   q.sirena.mover(q.g.position.x,q.g.position.z)
   const l=Math.hypot(q.g.position.x-p.x,q.g.position.z-p.z)
   // Un retén que quedó atrás no guarda cupo.
   if(l>170||q.reten&&l>75&&q.t>12&&!q.agentes.some(e=>e.ve)){quitarPatrulla(q);continue}
   if(!q.bajaron||q.agentes.some(enemigos.vivo))equipos++
   else{
    // No retirar el coche bajo la animación de caída ni agotar los cupos.
    q.inactiva=(q.inactiva||0)+dt
    if(q.inactiva>6){quitarPatrulla(q);continue}
   }
   for(const e of q.agentes)revisar(e)
  }
  for(let i=francos.length-1;i>=0;i--){
   const e=francos[i]
   if(e.ve&&enemigos.vivo(e)){visto=true;e.oculto=0}
   else e.oculto+=dt
   // Si pierde el tiro un buen rato, recoge y busca otro puesto.
   if(e.oculto>(enemigos.vivo(e)?9:7)||Math.hypot(e.x-p.x,e.z-p.z)>130){enemigos.quitar(e);francos.splice(i,1)}
  }
  desdeAviso+=dt
  if(visto){
   avisos=0
   avisoX=p.x;avisoZ=p.z
   for(const e of enemigos.lista)if(e.policia&&!e.franco&&enemigos.vivo(e)){e.rastroX=avisoX;e.rastroZ=avisoZ}
  }
  // Evitar una búsqueda eterna si no hay calzada donde llegue una patrulla.
  if(visto||!llego&&desdeAviso<8)sinVer=0
  else sinVer+=dt*(Math.hypot(p.x-avisoX,p.z-avisoZ)<radioZona(estrellas)?d.dentro:1)
  if(sinVer>d.busca[estrellas])return limpiar(tr('Les perdiste el rastro a los tombos'))
  if(sinVer>1.5){
   if((relojRastreo-=dt)<=0){relojRastreo=5;rastrear()}
   // Con tres estrellas o más, la gente que lo ve llama a la Policía. Tres veces, para que siempre haya salida.
   if(estrellas>2&&avisos<3&&(relojVecino-=dt)<=0){
    relojVecino=4
    if(Math.random()<d.delatan&&testigo(24)){
     avisoX=p.x;avisoZ=p.z;sinVer*=.7;relojRastreo=0;relojVecino=14
     avisos++
     say(tr('Un vecino te delató'))
    }
   }
  }
  espera-=dt
  // Una baja pide un relevo al último lugar comunicado, incluso sin testigos
  // vivos. Si el jugador se oculta, el aviso no se repite indefinidamente.
  const enMarcha=!!p.seat&&Math.abs(p.v)>2
  if(enMarcha&&visto&&!enRuta)espera=Math.min(espera,2)
  // Un equipo a pie no debe impedir que salga la primera unidad móvil.
  // Con dos en ruta basta, incluso a cinco estrellas.
  const falta=enMarcha?enRuta<d.ruta[estrellas]:equipos<d.cupo[estrellas]
  const comunicado=enMarcha?sinVer===0:sinVer<d.busca[estrellas]*.3||refuerzo
  if(espera<=0&&falta&&patrullas.length<d.cupo[estrellas]+1&&comunicado){
   if(nuevaPatrulla(enMarcha,enRuta)){espera=Math.max(4,13-estrellas*2)*d.pausa;refuerzo=false}
   else espera=.75
  }
  if(d.retenes[estrellas]&&enMarcha&&visto&&Math.abs(p.v)>8&&Math.abs(p.nivel||0)<.4&&(relojReten-=dt)<=0){
   // El cupo de más es para el retén: no le quita puesto a quienes persiguen.
   relojReten=patrullas.length<d.cupo[estrellas]+2&&!patrullas.some(q=>q.reten)&&reten()?d.retenes[estrellas]:1.5
  }
  if(francos.length<d.francos[estrellas]&&!enMarcha&&sinVer===0&&Math.abs(p.nivel||0)<.4&&(relojFranco-=dt)<=0)relojFranco=apostarFranco()?14*d.pausa:.3
  if(alcance){
   captura+=dt
   if(captura>1.4){
    const multa=Math.round(arsenal.plata*.15/100)*100
    if(multa)arsenal.sumar(-multa)
    limpiar(multa?tr('¡Te capturaron! Pagaste {plata} de multa',{plata:pesos(multa)}):tr('¡Te capturaron!'))
    alCapturar?.()
    return
   }
  }else captura=0
  pintar()
 }

 return {
  crimen,limpiar,actualizar,incorporar,
  get estrellas(){return estrellas},
  // Para el taller: hay policías cerca que todavía te siguen el rastro
  get visto(){return estrellas>0&&sinVer<3},
  // Para el minimapa: patrullas en azul
  mini(map,scale,punto){
   if(estrellas&&sinVer>1){
    // Zona de rastreo: salir de ella acorta la búsqueda.
    map.save();map.setTransform(1,0,0,1,0,0);map.translate(220,220)
    map.beginPath();map.arc((avisoX-p.x)*scale,(avisoZ-p.z)*scale,radioZona(estrellas)*scale,0,Math.PI*2)
    map.fillStyle='#ff3b2f2e';map.fill();map.lineWidth=4;map.strokeStyle='#ff3b2f';map.stroke();map.restore()
   }
   for(const e of francos)if(enemigos.vivo(e)&&e.ve)punto(map,p,e.x,e.z,scale,'#ff3b2f')
   for(const q of patrullas)punto(map,p,q.g.position.x,q.g.position.z,scale,q.clase==='tanqueta'?'#ff8a2b':'#3d7dff')
  }
 }
}
