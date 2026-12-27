// Apartamento del Chicó: 11 × 8,6 m en un piso alto, con ventanales al oriente.
// Ejes locales en metros: u hacia el oriente (el balcón y los cerros), v hacia
// el sur, y desde el piso terminado.
// Planta: puerta y llaves al occidente, cocina abierta con isla al noroccidente,
// alcoba principal al nororiente, comedor y sala al sur con balcón. Las otras
// dos alcobas y el baño quedan detrás de puertas cerradas.
import {ACABADO as A} from './casaObra.js'
const {PI,cos,sin}=Math
const ANCHO=11,FONDO=8.6,ALTO=2.7
// Los dos ventanales, y el rectángulo que los abarca para la luz y el reflejo.
const VANOS=[[.7,3.3],[4.5,8.1]],VENTANA={u:ANCHO+.06,v0:.7,v1:8.1,y0:.06,y1:2.42,lado:1}
const C={pared:0xf0ece3,techo:0xf7f5f0,verde:0x2f4a40,nogal:0x6b452b,roble:0xb58a5c,piso:0xa87c50,negro:0x1c1d1f,marmol:0xe9e6e0,laton:0xc2994f,
 lino:0xd8cdb8,sofa:0x8d9a8c,crema:0xf3efe6,terracota:0xb5613f,azul:0x2e4d6b,hoja:0x3b6b3a,hojaClara:0x6c9a4c,cromo:0xcfd3d5,cortina:0xe9e2d3}
const LAMPARAS=[
 {p:[3.3,2,2.25],c:[1,.82,.6],i:1.1,abajo:true},{p:[1.8,2.6,1.3],c:[1,.9,.76],i:1.1,abajo:true},{p:[4.8,2.6,1.3],c:[1,.9,.76],i:1.1,abajo:true}, // cocina
 {p:[4,1.85,7],c:[1,.78,.52],i:1.2},{p:[7.7,2.6,6.2],c:[1,.84,.64],i:1.9,abajo:true},{p:[10.4,1.5,4.65],c:[1,.74,.46],i:.8}, // comedor y sala
 {p:[8.9,2.6,2.6],c:[1,.82,.6],i:1.5,abajo:true},{p:[8.2,.85,.3],c:[1,.74,.46],i:.45},{p:[10.55,.85,.3],c:[1,.74,.46],i:.45}, // alcoba
 {p:[1.3,2.6,5.2],c:[1,.86,.68],i:1.2,abajo:true} // entrada
]
const OCLUSORES=[
 [6.3,0,0,6.4,ALTO,3.9],[7.55,0,3.8,ANCHO,ALTO,3.9],[6.4,2.1,3.8,7.55,ALTO,3.9],[ANCHO,0,3.3,ANCHO+.05,ALTO,4.5],
 [0,.08,0,6.3,.9,.62],[2.1,0,1.9,4.6,.9,2.6],[6.45,0,0,7.9,ALTO,.6],[8.45,0,.05,10.3,.5,2.15],[6.2,.05,7.45,9.4,.75,8.4],[3.2,.72,6.5,4.8,.76,7.5],[7,.1,5.9,8.4,.38,6.6]
]
export const chico={
 nombre:'Apartamento del Chicó',piso:'Piso 14',
 ancho:ANCHO,fondo:FONDO,alto:ALTO,ventana:VENTANA,
 sitio:{x:14,z:-139,sobre:46},
 lamparas:LAMPARAS,ambiente:[.09,.08,.068],oclusores:OCLUSORES,
 // Lo que no se atraviesa: [u0,v0,u1,v1,alto,desde?]
 solidos:[
  [6.3,0,6.4,3.9,ALTO],[7.55,3.8,ANCHO,3.9,ALTO],[6.4,3.8,6.6,3.9,ALTO],[6.4,3.8,7.55,3.9,ALTO,2.1],
  [0,0,6.3,.66,.95],[0,0,.75,.7,2.2],[.75,0,6.3,.38,2.3,1.5],[2.1,1.9,4.6,2.6,.95],[2.35,2.68,2.75,3.05,.75],[3.15,2.68,3.55,3.05,.75],[3.95,2.68,4.35,3.05,.75],
  [6.45,0,7.9,.62,ALTO],[8.45,0,10.3,2.15,.6],[7.98,.05,8.4,.5,.6],[10.36,.05,10.78,.5,.6],
  [3.15,6.45,4.85,7.55,.76],[2.75,6.6,3.2,7.4,.92],[4.8,6.6,5.25,7.4,.92],
  [6.2,7.45,9.4,8.45,.8],[7,5.9,8.4,6.6,.4],[10.2,4.5,10.6,4.9,1.6],[9.75,7.5,10.7,8.4,.9],[5.4,8.2,6.1,8.55,1.3],[0,7.5,.4,8.5,2.1]
 ],
 entrada:{u:1.35,v:5.85,a:PI/2},
 usos:[
  {id:'cama',u:9.35,v:2.6,r:1.05,etiqueta:'Descansar · guardar la partida'},
  {id:'closet',u:7.2,v:1.15,r:.85,etiqueta:'Abrir el clóset'},
  {id:'llaves',u:.62,v:7,r:.62,etiqueta:'Llaves del garaje'},
  {id:'puerta',u:.6,v:5.8,r:.75,etiqueta:'Salir del apartamento'}
 ],
 retrato:{u:7.2,v:1.18,a:PI,camara:[7.95,1.45,3.5],mira:[7.48,1.02,1.18]},
 hojas:[['closetIzq',-1.75],['closetDer',1.75]],
 dibujar,construir
}

// --- Láminas del atlas -----------------------------------------------------------
function dibujar(g){
 const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},azar=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(11)
 const disco=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 // 1. Abstracto de la sala (0,0,600,400): sol, cordillera y sabana
 R(0,0,600,400,'#efe5d2');disco(410,130,78,'#d8703f')
 for(const [y,c,f] of [[210,'#2f4a40',.012],[250,'#5f7f68',.017],[295,'#c9a24e',.009],[340,'#2e4d6b',.014]]){g.fillStyle=c;g.beginPath();g.moveTo(0,400);for(let x=0;x<=600;x+=6)g.lineTo(x,y-46*sin(x*f+y)*sin(x*f*.6+1));g.lineTo(600,400);g.fill()}
 for(let i=0;i<1500;i++){g.fillStyle=`rgba(${azar()>.5?255:30},${azar()>.5?250:30},${azar()>.5?235:30},.06)`;g.fillRect(azar()*600,azar()*400,2+azar()*9,1+azar()*2)}
 // 2. Dos láminas botánicas (610,0,200,280) y (815,0,200,280)
 for(const [x,c] of [[610,'#3b6b3a'],[815,'#7a4a6a']]){R(x,0,200,280,'#f7f3e8');g.strokeStyle=c;g.lineWidth=4;g.beginPath();g.moveTo(x+100,250);g.quadraticCurveTo(x+90,140,x+104,40);g.stroke();for(let i=0;i<7;i++)for(const s of [-1,1]){g.save();g.translate(x+98,226-i*28);g.rotate(s*(.95-i*.05));g.fillStyle=c;g.globalAlpha=.65+.05*i;g.beginPath();g.ellipse(s*(38-i*2),0,36-i*3,10,0,0,7);g.fill();g.restore()}
  g.globalAlpha=1;g.fillStyle='#444';g.font='italic 14px Georgia';g.textAlign='center';g.fillText(x<700?'Quercus humboldtii':'Cattleya trianae',x+100,270)}
 // 3. Lomos de libros (0,410,1024,110)
 for(let x=0;x<1024;){const w=13+azar()*24,h=80+azar()*30;R(x,410,w,110,'#2a1c12');R(x,520-h,w-1,h,['#7d2b2b','#2c4a6e','#d9c9a2','#3b5d3a','#a0632d','#1f1f23','#c9b43c','#e8e1d1'][Math.floor(azar()*8)]);R(x+2,520-h+10,w-5,3,'#e9d79a');x+=w}
 // 4. Tapete de la sala (0,530,480,330) y tejido de la hamaca (490,530,300,200)
 R(0,530,480,330,'#e6dcc6');g.strokeStyle='#8a5a3c';g.lineWidth=5;for(let i=0;i<7;i++){g.beginPath();for(let x=0;x<=480;x+=40)g.lineTo(x,560+i*45+(x/40%2?16:-16));g.stroke()};g.strokeStyle='#2f4a40';g.lineWidth=12;g.strokeRect(10,540,460,310)
 for(let i=0;i<20;i++)R(490+i*15,530,15,200,['#c0392b','#f3efe6','#e2a03c','#2e4d6b','#3b6b3a'][i%5])
 // 5. Televisor: los cerros al atardecer (800,530,224,126)
 let gr=g.createLinearGradient(0,530,0,656);gr.addColorStop(0,'#3a2f63');gr.addColorStop(.6,'#e07a4a');gr.addColorStop(1,'#f3c06a');R(800,530,224,126,gr);g.fillStyle='#1b1a2a';g.beginPath();g.moveTo(800,656);for(let x=0;x<=224;x+=8)g.lineTo(800+x,626-24*sin(x*.03)*sin(x*.011+.6));g.lineTo(1024,656);g.fill()
 // 6. Mapa enmarcado de la entrada (490,740,300,240)
 R(490,740,300,240,'#f3ead2');g.strokeStyle='#b5613f';for(let i=0;i<9;i++){g.lineWidth=i%3?1.5:4;g.beginPath();g.moveTo(500+i*34,750);g.lineTo(485+i*36,960);g.stroke();g.beginPath();g.moveTo(500,762+i*23);g.lineTo(780,756+i*24);g.stroke()};R(630,836,54,34,'#7fa06a');g.fillStyle='#2f4a40';g.font='bold 20px Georgia';g.textAlign='center';R(560,944,170,30,'#f3ead2');g.fillText('BOGOTÁ · 1938',645,966)
}

// --- Construcción ----------------------------------------------------------------
function* construir(o,R){
 const X=ANCHO,Z=FONDO,Y=ALTO,W=VENTANA
 const c=(...a)=>o.caja(...a),r=(...a)=>o.rect(...a)
 const pintura={acabado:A.pintura},madera={acabado:A.madera},tela={acabado:A.tela},metal={acabado:A.metal},formica={acabado:A.laminado},piedra={acabado:A.piedra},baldosa={acabado:A.baldosa},luminoso={acabado:A.luminoso},cuero={acabado:A.cuero}
 r('muro','y',0,0,0,X,Z,1,C.piso,{acabado:A.tablilla});r('muro','y',Y,0,0,X,Z,-1,C.techo,pintura);yield
 // Muros. El de la sala va en verde oscuro; el tabique separa la alcoba.
 r('muro','u',0,0,0,Z,Y,1,C.pared,pintura);r('muro','v',0,0,0,X,Y,1,C.pared,pintura);r('muro','v',Z,0,0,5.3,Y,-1,C.pared,pintura);r('muro','v',Z,5.3,0,X,Y,-1,C.verde,pintura);yield
 c(6.3,0,0,6.4,Y,3.9,C.pared,pintura,'at');c(7.55,0,3.8,X,Y,3.9,C.pared,pintura,'at');c(6.4,2.1,3.8,7.55,Y,3.9,C.pared,pintura,'t');c(6.4,0,3.8,6.6,2.1,3.9,C.pared,pintura,'at')
 for(const u of [6.6,7.5])c(u,0,3.78,u+.05,2.1,3.92,C.nogal,madera);c(6.6,2.05,3.78,7.55,2.1,3.92,C.nogal,madera,'t')
 // Zócalos
 for(const [a,b,e,f] of [[0,.7,.015,2.75],[0,6.35,.015,Z],[0,Z-.015,X,Z],[6.4,.62,6.415,3.8],[7.9,0,X,.015],[7.55,3.785,X,3.8],[7.55,3.9,X,3.915],[6.285,.7,6.3,3.9]])c(a,0,b,e,.1,f,C.crema,formica)
 yield
 // --- Muro oriental con los dos ventanales ---
 const muroE=(a,b,y0,y1)=>r('muro','u',X,a,y0,b,y1,-1,C.pared,pintura)
 muroE(0,VANOS[0][0],0,Y);muroE(VANOS[0][1],VANOS[1][0],0,Y);muroE(VANOS[1][1],Z,0,Y)
 for(const [a,b] of VANOS){
  muroE(a,b,0,W.y0);muroE(a,b,W.y1,Y)
  const n=b-a>3?4:3,marco=(y0,v0,y1,v1)=>c(X-.02,y0,v0,X+.09,y1,v1,C.negro,metal,'')
  marco(W.y0,a,W.y0+.05,b);marco(W.y1-.05,a,W.y1,b);for(let i=0;i<=n;i++){const v=a+(b-a)*i/n;marco(W.y0,Math.max(a,v-.025),W.y1,Math.min(b,v+.025))}
  r('vidrio','u',W.u,a,W.y0,b,W.y1,-1,0xffffff,{luz:[0,0,0,0]})
  // Cortinas de lino recogidas a los lados
  o.barra([X-.12,2.55,a-.25],[X-.12,2.55,b+.25],.012,C.negro,metal)
  for(const [v0,v1] of [[a-.25,a+.12],[b-.12,b+.25]]){
   const k=12,h=(v1-v0)/k,onda=i=>X-.15+.035*sin(i*PI/2)
   for(let i=0;i<k;i++){const m=.035*PI/2*cos((i+.5)*PI/2)/h,l=Math.hypot(1,m);o.cara('muro',[[onda(i),.03,v0+i*h],[onda(i+1),.03,v0+(i+1)*h],[onda(i+1),2.54,v0+(i+1)*h],[onda(i),2.54,v0+i*h]],[-1/l,0,m/l],C.cortina,tela)}
  }
  yield
 }
 // Balcón con baranda de vidrio, materas y hamaca. No se camina: se ve desde la sala.
 {
  const L=[.06,.055,.05,2.1],e=(acabado)=>({acabado,luz:L}),F=X+1.6,[a,b]=[4.2,8.4]
  o.paso=2
  c(X+.09,-.2,a,F,0,b,0xb9b2a6,e(A.piedra),'');for(const v of [a+.03,(a+b)/2,b-.03])c(F-.06,0,v-.02,F-.02,1.05,v+.02,C.negro,e(A.metal));c(F-.08,1.05,a,F,1.09,b,C.nogal,e(A.madera),'')
  r('vidrio','u',F-.04,a,.08,b,1.03,-1,0xffffff,{luz:[0,0,0,0]})
  // Fachada de ladrillo alrededor, vista de reojo
  for(const [p,q,y0,y1] of [[-6,.7,-9,8],[3.3,4.5,-9,8],[8.1,15,-9,8],[.7,8.1,2.42,8],[.7,8.1,-9,.06]])r('muro','u',X+.09,p,y0,q,y1,1,0xa65f42,e(A.ladrillo))
  for(const v of [4.55,8.05]){o.cilindro(X+1.2,v,.16,0,.38,C.terracota,e(A.pintura),12,.21);mata(o,X+1.2,v,.36,1.15,12,C.hoja,C.hojaClara,L)}
  const [x0,y0,x1,y1]=R.recorte(490,530,300,200),n=10,cae=t=>1.35-.85*(1-(2*t-1)**2)
  for(let i=0;i<n;i++){const s=i/n,t=(i+1)/n,v=k=>4.85+2.9*k,U=[X+.45,X+1.0],q=(x1-x0);for(const k of [1,-1])o.cuadro('rotulo',[[U[0],cae(s)+.12,v(s)],[U[1],cae(s),v(s)],[U[1],cae(t),v(t)],[U[0],cae(t)+.12,v(t)]],[0,k,0],0xffffff,{luz:[.05,.05,.05,.9],uv:[x0+q*s,y0,x0+q*s,y1,x0+q*t,y1,x0+q*t,y0]})}
  for(const [v,z] of [[4.85,4.25],[7.75,8.35]])o.barra([X+.72,1.4,v],[X+.72,2.2,z],.012,C.crema,e(A.tela),5)
  o.paso=.4
 }
 yield
 // --- Entrada: puerta, tapete, tablero de llaves, espejo y las puertas cerradas ---
 for(const [a,b,k] of [[5.35,6.3,C.nogal],[2.8,3.6,C.crema],[4,4.8,C.crema]]){
  c(0,0,a-.06,.03,2.16,a,C.nogal,madera,'ao');c(0,0,b,.03,2.16,b+.06,C.nogal,madera,'ao');c(0,2.1,a,.03,2.16,b,C.nogal,madera,'o');c(0,.01,a,.018,2.1,b,k,madera,'ao')
  for(const [y0,y1] of [[.2,.95],[1.1,1.95]])c(.018,y0,a+.12,.026,y1,b-.12,k===C.nogal?0x5f3c25:0xe6e0d2,madera,'ao')
  o.barra([.018,1.02,b-.09],[.07,1.02,b-.09],.012,C.laton,metal);o.barra([.07,1.02,b-.09],[.07,1.02,b-.21],.01,C.laton,metal)
 }
 c(.15,0,5.4,.8,.012,6.25,C.azul,tela,'a')
 c(0,1.3,6.7,.03,1.62,7.3,C.nogal,madera,'ao');for(let i=0;i<5;i++){const v=6.78+i*.11;o.barra([.03,1.42,v],[.06,1.43,v],.005,C.laton,metal,4);if(i!==2){c(.045,1.28,v-.01,.058,1.41,v+.01,C.cromo,metal,'');c(.04,1.24,v-.02,.063,1.29,v+.02,[0xc0392b,0x2e4d6b,0,0xe2a03c,0x3b6b3a][i],formica,'')}}
 c(0,1.62,6.7,.13,1.65,7.3,C.nogal,madera,'o');o.lamina('u',.012,6.68,1.78,7.32,2.29,1,R.recorte(490,740,300,240))
 // Biblioteca junto a la entrada
 c(0,0,7.5,.36,2.1,7.53,C.nogal,madera);c(0,0,8.47,.36,2.1,8.5,C.nogal,madera);c(0,0,7.53,.015,2.1,8.47,0x4f3220,madera,'ao')
 for(let i=0;i<6;i++){c(.015,.04+i*.41,7.53,.35,.07+i*.41,8.47,C.nogal,madera,'o');if(i<5&&i!==2)o.lamina('u',.27,7.54+.1*(i%2),.07+i*.41,8.36+.1*(i%2),.36+i*.41,1,R.recorte(i*150,410,360,110))}
 o.cilindro(.18,7.8,.07,.89,1.12,C.terracota,pintura,12,.1);o.cilindro(.18,8.15,.09,.89,.98,C.azul,formica,12,.05);c(.08,.89,8.28,.26,1.05,8.42,C.laton,metal)
 yield
 // --- Cocina: torre de nevera, muebles, mesón, alacena y campana ---
 c(0,.05,0,.72,2.15,.68,0xb9bdc0,metal);c(.72,.6,.62,.73,.9,.7,C.negro,metal);c(.35,.06,.68,.36,2.14,.684,C.negro,formica,'an')
 for(const u of [.3,.41])c(u,.95,.68,u+.015,1.5,.71,C.negro,metal)
 c(.75,.1,0,6.28,.86,.6,C.verde,formica,'an');c(.75,0,.03,6.28,.1,.54,C.negro,formica,'an')
 for(let i=0;i<8;i++){const u=.77+i*.69;c(u,.12,.6,u+.67,.84,.62,0x355347,formica,'an');c(u+.2,.76,.62,u+.47,.775,.635,C.laton,metal,'n')}
 c(.73,.86,0,6.3,.9,.65,C.marmol,piedra,'n');r('muro','v',.012,.75,.9,6.3,1.5,1,0xe9ede8,baldosa)
 c(.75,1.5,0,3.7,2.25,.36,C.nogal,madera,'n');c(4.7,1.5,0,6.28,2.25,.36,C.nogal,madera,'n');for(let i=1;i<5;i++)c(.75+i*.59-.003,1.51,.36,.75+i*.59+.003,2.24,.363,C.negro,madera,'an');c(5.487,1.51,.36,5.493,2.24,.363,C.negro,madera,'an')
 for(const [a,b] of [[.8,3.65],[4.75,6.23]])r('muro','y',1.497,a,.05,b,.12,-1,0xffe6bd,luminoso)
 c(3.85,1.65,0,4.55,1.72,.45,0xb9bdc0,metal,'n');c(4.05,1.72,0,4.35,Y,.28,0xb9bdc0,metal,'nt')
 c(3.85,.9,.08,4.55,.91,.56,C.negro,formica);for(const [u,v] of [[4.02,.2],[4.38,.2],[4.02,.44],[4.38,.44]])o.cilindro(u,v,.08,.91,.915,0x3a3b3e,formica,14)
 o.cilindro(4.38,.2,.1,.915,1.05,C.terracota,formica,14);o.barra([4.38,1.05,.2],[4.38,1.09,.2],.02,C.negro,formica)
 r('muro','y',.903,2.1,.14,2.7,.5,1,0x8d9194,metal);o.barra([2.4,.9,.09],[2.4,1.2,.09],.012,C.laton,metal);o.barra([2.4,1.2,.09],[2.4,1.17,.26],.012,C.laton,metal)
 o.cilindro(1.2,.3,.07,.9,1.14,0x9ea2a5,metal,12,.055);o.cilindro(1.2,.3,.045,1.14,1.2,C.negro,formica,10,.02) // greca
 c(5.2,.9,.12,5.65,.92,.45,C.roble,madera);for(let i=0;i<4;i++)o.cilindro(5.3+i*.08,.28+.05*(i%2),.036,.92,.985,[0x76a83a,0xe5b93c,0xd84a2e,0x76a83a][i],formica,8,.03)
 yield
 // Isla con butacas y tres lámparas de latón
 c(2.15,0,1.95,4.55,.86,2.5,C.nogal,madera,'at');c(2.08,.86,1.88,4.62,.91,2.68,C.marmol,piedra,'')
 for(const u of [2.55,3.35,4.15]){
  o.cilindro(u,2.86,.17,.66,.71,C.roble,madera,14);for(const [a,b] of [[-.12,-.12],[.12,-.12],[-.12,.12],[.12,.12]])o.barra([u+a*1.3,0,2.86+b*1.3],[u+a*.8,.66,2.86+b*.8],.013,C.negro,metal,5)
  o.barra([u,Y,2.25],[u,1.98,2.25],.006,C.negro,metal,4);o.cilindro(u,2.25,.15,1.82,1.98,C.laton,metal,16,.04,false);o.cilindro(u,2.25,.055,1.8,1.88,0xffe2b0,luminoso,10)
 }
 o.cilindro(3.75,2.2,.17,.91,.98,C.roble,madera,16,.21);for(let i=0;i<7;i++)o.cilindro(3.75+.1*cos(i*.9),2.2+.1*sin(i*.9),.045,.96,1.05,[0xe2b33a,0xd8622e,0x7cb342,0xb5342a][i%4],formica,8,.035)
 yield
 // --- Comedor: mesa, cuatro sillas y lámpara de fibra ---
 c(3.2,.72,6.5,4.8,.76,7.5,C.nogal,madera,'');for(const u of [3.45,4.5])c(u,0,6.75,u+.06,.72,7.25,C.negro,metal)
 for(const s of [-1,1])for(const v of [6.75,7.25]){const u=4+s*1;c(u-.2,.43,v-.2,u+.2,.47,v+.2,C.roble,madera,'');for(const [a,b] of [[-.17,-.17],[.17,-.17],[-.17,.17],[.17,.17]])o.barra([u+a,0,v+b],[u+a,a*s>0?.86:.43,v+b],.014,C.roble,madera,6);c(u+s*.17-.012,.62,v-.18,u+s*.17+.012,.86,v+.18,C.lino,tela,'')}
 for(const s of [-1,1])for(const v of [6.75,7.25]){o.cilindro(4+s*.5,v,.13,.76,.775,C.crema,formica,16);o.cilindro(4+s*.32,v+.16,.03,.76,.86,0xd6e2e6,formica,8,.034)}
 o.cilindro(4,7,.05,.76,1,C.azul,formica,10,.07);mata(o,4,7,.98,1.32,9,C.hoja,C.hojaClara)
 o.barra([4,Y,7],[4,2.05,7],.006,C.negro,metal,4);o.cilindro(4,7,.34,1.78,2.05,0xc79a62,tela,20,.1,false);o.cilindro(4,7,.08,1.8,1.92,0xffdfa8,luminoso,10)
 yield
 // --- Sala: sofá, mesa de centro, poltrona, televisor en el tabique y tapete ---
 o.lamina('y',.012,6.1,5,9.7,7.4,1,R.recorte(0,530,480,330));c(6.1,0,5,9.7,.011,7.4,C.crema,tela,'at')
 c(6.2,.12,7.5,9.4,.42,8.4,C.sofa,tela);c(6.2,.42,8.1,9.4,.8,8.4,C.sofa,tela);for(const u of [6.2,9.18])c(u,.42,7.5,u+.22,.62,8.1,C.sofa,tela)
 for(let i=0;i<3;i++){const u=6.44+i*.915;c(u+.01,.42,7.52,u+.9,.52,8.1,0x98a597,tela);c(u+.03,.52,7.95,u+.88,.84,8.12,0x98a597,tela)}
 for(const [u,k] of [[6.55,C.terracota],[7.05,C.crema],[8.7,0xd2a24a]])c(u,.52,7.78,u+.42,.88,7.94,k,tela)
 for(const [u,v] of [[6.28,7.58],[9.32,7.58],[6.28,8.32],[9.32,8.32]])o.cilindro(u,v,.025,0,.12,C.nogal,madera,8)
 c(7,.34,5.9,8.4,.38,6.6,C.marmol,piedra,'');for(const [u,v] of [[7.1,6],[8.3,6],[7.1,6.5],[8.3,6.5]])o.barra([u,0,v],[u,.34,v],.014,C.laton,metal,6)
 c(7.2,.38,6.1,7.55,.41,6.35,C.azul,formica);c(7.22,.41,6.12,7.52,.43,6.33,C.terracota,formica);o.cilindro(8,6.25,.12,.38,.44,C.negro,formica,16,.16)
 o.lamina('v',Z-.03,6.9,1.2,8.7,2.4,-1,R.recorte(0,0,600,400));c(6.86,1.16,Z-.028,8.74,2.44,Z,C.laton,metal,'s')
 yield
 // Televisor sobre un mueble bajo, contra el tabique de la alcoba
 c(7.75,.18,3.9,9.75,.5,4.28,C.nogal,madera,'n');for(const u of [7.85,9.6])c(u,0,3.95,u+.05,.18,4.22,C.negro,metal);for(let i=1;i<4;i++)c(7.75+i*.5-.003,.2,4.28,7.75+i*.5+.003,.48,4.283,C.negro,madera,'an')
 c(8,.72,3.9,9.5,1.58,3.95,C.negro,formica,'n');o.lamina('v',3.955,8.02,.74,9.48,1.56,1,R.recorte(800,530,224,126),{luz:[.9,.9,.9,0]})
 c(7.85,.5,4,8.15,.62,4.18,0x3a3b3e,formica);mata(o,9.62,4.1,.5,.92,8,C.hoja,C.hojaClara)
 // Poltrona de cuero junto al ventanal, lámpara de pie y mata grande
 c(9.8,.14,7.55,10.65,.42,8.35,0x8a4f2c,cuero);c(9.8,.42,8.15,10.65,.9,8.35,0x8a4f2c,cuero);for(const u of [9.8,10.5])c(u,.42,7.55,u+.15,.6,8.15,0x8a4f2c,cuero);c(9.97,.42,7.6,10.48,.5,8.13,0x96582f,cuero)
 o.cilindro(10.4,4.68,.15,0,.03,C.negro,metal,14);o.barra([10.4,.03,4.68],[10.4,1.42,4.68],.012,C.laton,metal);o.cilindro(10.4,4.68,.2,1.38,1.64,0xf3dfb8,luminoso,16,.14,false)
 o.cilindro(5.75,8.35,.17,0,.36,C.crema,formica,14,.21);mata(o,5.75,8.35,.34,1.6,20,C.hoja,C.hojaClara)
 yield
 // --- Alcoba: clóset, cama, mesas de noche y láminas botánicas ---
 const k={u0:6.45,u1:7.9,f:.6}
 c(k.u0,0,0,k.u0+.02,Y,k.f,C.nogal,madera);c(k.u1-.02,0,0,k.u1,Y,k.f,C.nogal,madera);c(k.u0,2.28,0,k.u1,Y,k.f,C.nogal,madera,'t');c(k.u0,0,0,k.u1,.08,k.f,C.negro,madera)
 r('muro','v',.02,k.u0,.08,k.u1,2.28,1,C.roble,madera);c(k.u0+.02,1.9,.02,k.u1-.02,1.92,k.f-.02,C.roble,madera,'');o.barra([k.u0+.02,1.8,.32],[k.u1-.02,1.8,.32],.012,C.cromo,metal)
 ;[0x26313f,0x26313f,0xe9e4d8,0x8a2f2a,0x4f5b46,0xb8a88a,0x1f1f22,0x6f7d8c,0xe9e4d8,0x3a4d66,0xb27a3c,0x5a2e4a,0x26313f].forEach((col,i)=>{const u=k.u0+.09+i*.098,l=i%3===1?1:i%4===0?.72:.86;c(u,1.76-l,.12,u+.07,1.76,.5,col,tela,'')})
 for(let i=0;i<5;i++)c(k.u0+.1+i*.26,.08,.16,k.u0+.3+i*.26,.18,.46,[0x3a2a1f,0xeeeeee,0x1b1b1b,0x7a4b2b,0x2e4d6b][i],formica);c(k.u0+.1,1.92,.1,k.u0+.6,2.14,.5,C.lino,tela);c(k.u0+.75,1.92,.1,k.u0+1.25,2.1,.52,0x7a8a9a,tela)
 for(const [nombre,u0,u1,eje] of [['closetIzq',k.u0+.02,(k.u0+k.u1)/2,k.u0+.02],['closetDer',(k.u0+k.u1)/2,k.u1-.02,k.u1-.02]]){
  o.pieza={nombre,eje:[eje,0,k.f]};c(u0+.003,.09,k.f,u1-.003,2.27,k.f+.022,C.nogal,madera,'');const m=nombre==='closetIzq'?u1-.05:u0+.05;c(m-.008,.95,k.f+.022,m+.008,1.35,k.f+.045,C.laton,metal,'');o.pieza=null
 }
 yield
 c(8.35,0,0,10.4,1.15,.06,C.verde,tela);for(let i=1;i<8;i++)c(8.35+i*.256-.004,.3,.06,8.35+i*.256+.004,1.13,.064,0x24392f,tela,'an')
 c(8.45,.1,.06,10.3,.28,2.12,C.nogal,madera);c(8.47,.28,.08,10.28,.5,2.1,C.crema,tela);c(8.44,.26,.75,10.31,.54,2.135,C.lino,tela);c(8.44,.54,1.45,10.31,.57,2,C.terracota,tela)
 for(const u of [8.58,9.42])c(u,.5,.14,u+.74,.68,.55,0xfaf8f2,tela);for(const u of [8.75,9.6])c(u,.55,.5,u+.42,.8,.62,0x9aa893,tela)
 for(const u of [7.98,10.36]){c(u,.08,.05,u+.42,.52,.48,C.nogal,madera);c(u+.02,.3,.48,u+.4,.5,.49,0x5f3c25,madera,'an');o.cilindro(u+.21,.26,.06,.52,.68,C.terracota,formica,12,.04);o.cilindro(u+.21,.26,.13,.7,.9,0xf6e3c0,luminoso,14,.09,false)}
 for(const [u,x] of [[8.75,610],[9.55,815]]){c(u-.03,1.42,.005,u+.48,2.13,.02,C.laton,metal,'n');o.lamina('v',.025,u,1.45,u+.45,2.1,1,R.recorte(x,0,200,280))}
 c(8.5,0,2.2,10.4,.012,3.3,0xcfc3ab,tela,'a')
 // Mochila tejida colgada junto a la puerta de entrada
 o.barra([0,1.7,5.08],[.07,1.72,5.08],.008,C.laton,metal);o.barra([.06,1.7,5.08],[.07,1.32,4.98],.008,C.terracota,tela,4);o.barra([.06,1.7,5.08],[.07,1.32,5.18],.008,C.terracota,tela,4);for(let i=0;i<5;i++)o.cilindro(.115,5.08,.105,1+i*.064,1.064+i*.064,[C.terracota,C.crema,C.azul,C.crema,C.terracota][i],tela,12,.105,false)
 yield
 // Luces empotradas del techo
 for(const [u,v] of [[1.8,1.3],[4.8,1.3],[1.3,5.2],[7,5.6],[8.6,5.6],[7.7,6.9],[8.9,2.6],[7.2,2.4]])o.rect('muro','y',Y-.006,u-.07,v-.07,u+.07,v+.07,-1,0xfff0d4,luminoso)
}
// Mata de hojas en arco que se abre desde la matera.
function mata(o,u,v,y0,y1,n,c1,c2,luz){
 const ex={acabado:A.laminado,...(luz?{luz}:{})},H=y1-y0
 for(let i=0;i<n;i++){
  const a=i*2.399,k=((i*7)%n)/n,L=H*(.45+.25*((i*3)%5)/5),alto=y0+H*(.3+.6*k),d=.05+.1*(1-k),C=cos(a),S=sin(a),w=L*.17
  const P=(t,s)=>{const q=d+L*t,b=w*sin(PI*Math.min(1,.12+t*.88))*s;return [u+C*q-S*b,alto+L*(.55*t-.75*t*t)-Math.abs(b)*.2,v+S*q+C*b]}
  o.barra([u,y0,v],P(0,0),.005,c1,ex,4)
  for(let j=0;j<3;j++){const t=j/3,e=(j+1)/3;for(const s of [1,-1])for(const cara of [1,-1])o.cuadro('muro',[P(t,0),P(t,s),P(e,s),P(e,0)],[-S*.3*s*cara,cara,C*.3*s*cara],i%3?c1:c2,ex)}
 }
}
