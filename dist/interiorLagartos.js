// Penthouse de Los Lagartos: 14 × 9,4 m en el último piso, con terraza sobre el
// lago del club. Ejes locales en metros: u hacia el oriente, v hacia el sur, y
// desde el piso terminado.
// Planta: terraza al occidente (jacuzzi, telescopio, asoleadoras), sala con
// chimenea al norte, cocina al nororiente, comedor al suroriente y la alcoba con
// vista al lago al suroccidente. La puerta queda al oriente.
import {ACABADO as A} from './casaObra.js'
import {mata} from './matas.js'
const {PI,cos,sin}=Math
const ANCHO=14,FONDO=9.4,ALTO=2.9,T0=4 // T0: el ventanal entre la terraza y la casa
const PUERTA=[3.95,5.35]              // la corredera abierta
const VENTANA={u:T0+.05,v0:.35,v1:9.05,y0:.05,y1:2.6,lado:-1}
const C={pared:0xefe8dc,techo:0xf8f5ee,ladrillo:0xa95f40,piso:0xb08a5e,negro:0x1b1c1e,carbon:0x34363a,marmol:0xeeece8,laton:0xc49a50,nogal:0x5f3d27,roble:0xb78d5f,
 crema:0xf1eadc,sofa:0xc9b79c,cuero:0x7b4326,teja:0xb35c3c,vino:0x6e2a34,azul:0x27465f,hoja:0x35663a,hojaClara:0x6b9a4d,piedra:0xa9a297,deck:0x8a6242,agua:0x3fa6b5,lino:0xe6dccb,cromo:0xcfd3d5}
const LAMPARAS=[
 {p:[7.2,.7,.75],c:[1,.55,.24],i:1.5},{p:[6.2,2.8,2.2],c:[1,.82,.6],i:1.5,abajo:true},{p:[8.8,2.8,2.6],c:[1,.82,.6],i:1.3,abajo:true}, // chimenea y sala
 {p:[11,2.8,1.4],c:[1,.9,.75],i:1.4,abajo:true},{p:[13,2.8,1.4],c:[1,.9,.75],i:1.1,abajo:true}, // cocina
 {p:[11.5,1.95,7.4],c:[1,.8,.55],i:1.6},{p:[12.6,2.8,4.7],c:[1,.85,.65],i:1.3,abajo:true}, // comedor y entrada
 {p:[6.2,2.8,6.9],c:[1,.82,.6],i:1.4,abajo:true},{p:[4.8,.9,9.05],c:[1,.74,.46],i:.5},{p:[7.6,.9,9.05],c:[1,.74,.46],i:.5} // alcoba
]
const OCLUSORES=[
 [4.1,0,5.5,7.85,ALTO,5.6],[7.85,2.1,5.5,8.9,ALTO,5.6],[8.9,0,5.5,9.1,ALTO,FONDO],[8.4,0,6.6,9,ALTO,8.4],
 [6.1,1.15,0,8.3,ALTO,.5],[5.7,.1,2.85,8.7,.78,3.8],[9.9,.05,0,14,.9,.64],[10.3,0,1.95,13,.9,2.7],[5.15,.05,7.25,7.25,.5,9.35],[10.2,.72,6.85,12.8,.76,7.95]
]
export const lagartos={
 nombre:'Penthouse de Los Lagartos',piso:'Último piso',
 ancho:ANCHO,fondo:FONDO,alto:ALTO,ventana:VENTANA,
 sitio:{x:-4428,z:-1378,sobre:40},
 lamparas:LAMPARAS,ambiente:[.09,.078,.064],oclusores:OCLUSORES,
 // Lo que no se atraviesa: [u0,v0,u1,v1,alto,desde?]
 solidos:[
  [T0,0,T0+.12,PUERTA[0],ALTO],[T0,PUERTA[1],T0+.12,FONDO,ALTO],[T0,0,T0+.12,FONDO,ALTO,2.6],
  [4.1,5.5,7.85,5.6,ALTO],[7.85,5.5,8.9,5.6,ALTO,2.1],[8.9,5.5,9.1,FONDO,ALTO],[8.4,6.6,9,8.4,ALTO],
  [0,0,.12,FONDO,1.1],[0,0,T0,.12,1.1],[0,FONDO-.12,T0,FONDO,1.1],
  [.35,.35,2.65,2.65,.66],[2.65,1.1,3.05,1.9,.34],[.3,4.42,.8,4.78,1.5],[.9,6.1,2.85,6.8,.55],[.9,7.5,2.85,8.2,.55],[1.6,6.95,2.1,7.35,.5],
  [.2,8.6,3.8,9.1,.6],[.2,8.6,3.8,9.1,1.4,.6],[3.3,.2,3.85,.75,1.6],
  [6.1,0,8.3,.52,ALTO],[5.7,2.85,8.7,3.8,.85],[6.5,1.55,7.9,2.2,.42],[4.4,.45,5.2,1.3,.95],[4.4,2.9,4.85,3.35,1.7],
  [9.9,0,14,.68,.95],[13.25,0,14,.72,2.3],[9.9,0,13.25,.38,2.4,1.55],[10.3,1.95,13,2.7,.95],[10.6,2.78,11,3.15,.76],[11.45,2.78,11.85,3.15,.76],[12.3,2.78,12.7,3.15,.76],
  [10.15,6.8,12.85,8,.78],[10.3,6.3,12.7,6.82,.92],[10.3,7.98,12.7,8.5,.92],[9.1,8.5,9.7,9.35,1.6],[13.55,7.9,14,9.3,.9],
  [5.15,7.25,7.25,9.4,.62],[4.55,8.8,5.05,9.35,.6],[7.35,8.8,7.85,9.35,.6]
 ],
 entrada:{u:12.5,v:4.65,a:-PI/2},
 usos:[
  {id:'cama',u:6.2,v:6.82,r:1.05,etiqueta:'Descansar · guardar la partida'},
  {id:'closet',u:7.85,v:7.5,r:.75,etiqueta:'Abrir el clóset'},
  {id:'llaves',u:13.4,v:5.8,r:.62,etiqueta:'Llaves del garaje'},
  {id:'puerta',u:13.4,v:4.6,r:.75,etiqueta:'Salir del apartamento'},
  {id:'telescopio',u:1.2,v:4.6,r:.75,etiqueta:'Mirar por el telescopio'}
 ],
 telescopio:{ojo:[.05,1.62,4.6],zoom:7,a:-1.9,pitch:-.1},
 retrato:{u:7.85,v:7.5,a:-PI/2,camara:[5.5,1.45,7.05],mira:[7.85,1.02,7.85]},
 hojas:[['closetIzq',-1.75],['closetDer',1.75]],
 dibujar,construir
}

// --- Láminas del atlas -----------------------------------------------------------
function dibujar(g){
 const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},azar=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(23)
 // 1. El lago al amanecer, sobre el comedor (0,0,640,360)
 let q=g.createLinearGradient(0,0,0,360);q.addColorStop(0,'#26395a');q.addColorStop(.42,'#d98a5c');q.addColorStop(.5,'#f2c98a');q.addColorStop(.52,'#b97a5e');q.addColorStop(1,'#1f3347');R(0,0,640,360,q)
 g.fillStyle='#22352f';g.beginPath();g.moveTo(0,184);for(let x=0;x<=640;x+=8)g.lineTo(x,168-16*Math.abs(sin(x*.021))-9*Math.abs(sin(x*.09)));g.lineTo(640,184);g.fill()
 for(let i=0;i<150;i++){g.fillStyle=`rgba(255,215,150,${.08+.25*azar()})`;g.fillRect(320+(azar()-.5)*(60+i*3),190+i,12+azar()*50,1.6)}
 g.strokeStyle='#111a22';g.lineWidth=3;for(const x of [150,176,470]){g.beginPath();g.moveTo(x,300);g.lineTo(x,240);g.quadraticCurveTo(x+16,232,x+22,244);g.stroke();g.fillStyle='#111a22';g.beginPath();g.ellipse(x-6,292,20,9,0,0,7);g.fill()}
 // 2. Tapete de la sala (0,370,520,320)
 R(0,370,520,320,'#7a2f34');g.lineWidth=7;for(let k=0;k<5;k++){g.strokeStyle=['#e7d6b4','#c9803f','#e7d6b4','#27465f','#e7d6b4'][k];g.strokeRect(16+k*20,386+k*20,488-k*40,288-k*40)}
 for(let i=0;i<9;i++){g.fillStyle=i%2?'#e7d6b4':'#c9803f';g.save();g.translate(140+i*30,530);g.rotate(PI/4);g.fillRect(-9,-9,18,18);g.restore()}
 // 3. Máscara dorada y vasija para la chimenea (530,370,240,320)
 R(530,370,240,320,'#1d1f22');q=g.createRadialGradient(650,490,10,650,500,110);q.addColorStop(0,'#f7dc8a');q.addColorStop(1,'#a5762a');g.fillStyle=q;g.beginPath();g.arc(650,500,86,0,7);g.fill()
 g.fillStyle='#6b4a18';for(let i=0;i<24;i++){const a=i/24*2*PI;g.beginPath();g.arc(650+98*cos(a),500+98*sin(a),5,0,7);g.fill()}for(const s of [-1,1]){g.fillRect(650+s*34-16,480,32,7);g.beginPath();g.arc(650+s*74,522,9,0,7);g.fill()}g.fillRect(645,492,10,34);g.fillRect(622,544,56,8)
 g.fillStyle='#c9b27a';g.font='italic 17px Georgia';g.textAlign='center';g.fillText('El Dorado',650,655)
 // 4. Lomos de libros (0,700,1024,110)
 for(let x=0;x<1024;){const w=13+azar()*24,h=76+azar()*32;R(x,700,w,110,'#22160e');R(x,810-h,w-1,h,['#6e2a34','#27465f','#d9c9a2','#35663a','#a0632d','#1f1f23','#e8e1d1'][Math.floor(azar()*7)]);R(x+2,820-h,w-5,3,'#e9d79a');x+=w}
 // 5. Fuego (780,370,244,160)
 R(780,370,244,160,'#120a06');for(let i=0;i<46;i++){const x=800+azar()*204,h=40+azar()*95*sin((x-780)/244*PI),w=9+azar()*15;q=g.createLinearGradient(0,528,0,528-h);q.addColorStop(0,'#fff0b0');q.addColorStop(.35,'#ff9a2e');q.addColorStop(1,'#c2280000');g.fillStyle=q;g.beginPath();g.moveTo(x-w,528);g.quadraticCurveTo(x-w*.6,528-h*.5,x+w*(azar()-.5),528-h);g.quadraticCurveTo(x+w*.7,528-h*.5,x+w,528);g.fill()}
}

// --- Construcción ----------------------------------------------------------------
function* construir(o,R){
 const X=ANCHO,Z=FONDO,Y=ALTO,W=VENTANA
 const c=(...a)=>o.caja(...a),r=(...a)=>o.rect(...a)
 const pintura={acabado:A.pintura},madera={acabado:A.madera},tela={acabado:A.tela},metal={acabado:A.metal},formica={acabado:A.laminado},piedra={acabado:A.piedra},ladrillo={acabado:A.ladrillo},luminoso={acabado:A.luminoso},cuero={acabado:A.cuero}
 // Afuera la luz es fija: la del cielo, y un poco de lámpara para la noche.
 const L=[.12,.095,.065,2.05],e=acabado=>({acabado,luz:L}),S=[.05,.042,.03,1.25],sombra=acabado=>({acabado,luz:S})
 // --- Terraza ---
 o.paso=3
 for(let i=0;i<29;i++)r('muro','y',0,.02+i*.138,0,.15+i*.138,Z,1,i%3?C.deck:0x7d5738,e(A.madera))
 r('muro','y',-.012,-.1,-.1,T0,Z+.1,1,0x2a1f16,e(A.madera));c(-.12,-.35,-.12,T0,-.015,Z+.12,0xb8afa2,e(A.piedra),'at')
 // Baranda de vidrio con pasamanos
 const F=.05,posteB=(u,v)=>c(u-.02,0,v-.02,u+.02,1.04,v+.02,C.negro,e(A.metal))
 for(let i=0;i<=6;i++)posteB(F,F+(Z-2*F)*i/6);for(const v of [F,Z-F])for(const u of [1.35,2.7,3.95])posteB(u,v)
 c(F-.035,1.04,F-.035,F+.035,1.09,Z-F+.035,C.nogal,e(A.madera),'');for(const v of [F,Z-F])c(F,1.04,v-.035,T0,1.09,v+.035,C.nogal,e(A.madera),'')
 r('vidrio','u',F,F,.06,Z-F,1.02,1,0xffffff,{luz:[0,0,0,0]});r('vidrio','v',F,F,.06,T0,1.02,1,0xffffff,{luz:[0,0,0,0]});r('vidrio','v',Z-F,F,.06,T0,1.02,-1,0xffffff,{luz:[0,0,0,0]})
 yield
 // Jacuzzi con escalón, borde de piedra y agua
 c(.35,0,.35,2.65,.58,2.65,C.nogal,e(A.madera),'at');for(const [a,b,f,h] of [[.3,.3,2.7,.58],[.3,2.42,2.7,2.7],[.3,.58,.58,2.42],[2.42,.58,2.7,2.42]])c(a,.58,b,f,.65,h,C.piedra,e(A.piedra),'')
 r('muro','y',.55,.58,.58,2.42,2.42,1,C.agua,{acabado:A.laminado,luz:[.35,.5,.5,1.6]});for(let i=0;i<34;i++){const a=i*2.4,d=.12+.7*((i*7)%34)/34;o.cilindro(1.5+d*cos(a),1.5+d*sin(a),.035+.02*(i%3),.551,.558,0xd8f2f2,{acabado:A.laminado,luz:[.4,.5,.5,1.8]},8)}
 c(2.65,0,1.1,3.05,.3,1.9,C.nogal,e(A.madera));c(2.45,.65,2.45,2.65,.72,2.66,C.crema,e(A.tela))
 // Telescopio en su trípode, apuntando al lago
 for(const [a,b] of [[.32,4.45],[.32,4.75],[.8,4.6]])o.barra([a,0,b],[.52,1.18,4.6],.014,C.nogal,e(A.madera),6)
 o.cilindro(.52,4.6,.045,1.15,1.3,C.laton,e(A.metal),12);o.barra([.95,1.55,4.6],[.2,1.36,4.6],.05,C.marmol,e(A.laminado),14);o.barra([.24,1.37,4.6],[.1,1.335,4.6],.064,C.laton,e(A.metal),14);o.barra([1.05,1.575,4.6],[.94,1.548,4.6],.026,C.negro,e(A.metal),10);o.barra([.8,1.6,4.6],[.6,1.55,4.6],.014,C.negro,e(A.metal),8)
 yield
 // Asoleadoras con cojín, mesita con jarra de lulada y matera larga
 for(const v of [6.1,7.5]){
  c(.9,.24,v,2.85,.3,v+.7,C.roble,e(A.madera),'');for(const [a,b] of [[.95,.04],[2.72,.04],[.95,.6],[2.72,.6]])c(a,0,v+b,a+.06,.24,v+b+.06,C.roble,e(A.madera))
  c(.93,.3,v+.03,2.1,.38,v+.67,C.crema,e(A.tela));for(const n of [1,-1])o.cara('muro',[[2.1,.38,v+.03],[2.1,.38,v+.67],[2.8,.8,v+.67],[2.8,.8,v+.03]],[-.5*n,.86*n,0],C.crema,e(A.tela));for(const s of [.03,.67])o.cara('muro',[[2.1,.3,v+s],[2.8,.3,v+s],[2.8,.8,v+s],[2.1,.38,v+s]],[0,0,s>.3?1:-1],C.crema,e(A.tela));c(2.78,.3,v+.03,2.82,.8,v+.67,C.crema,e(A.tela));c(.95,.38,v+.05,1.35,.41,v+.65,C.teja,e(A.tela))
 }
 o.cilindro(1.85,7.15,.2,.4,.44,C.roble,e(A.madera),16);o.cilindro(1.85,7.15,.03,0,.4,C.negro,e(A.metal),8);o.cilindro(1.8,7.12,.055,.44,.66,0xc7d36a,e(A.laminado),12,.045);for(const v of [7.05,7.26])o.cilindro(1.95,v,.03,.44,.55,0xd6dd8e,e(A.laminado),10)
 c(.2,0,8.6,3.8,.5,9.1,C.carbon,e(A.pintura),'a');for(let i=0;i<8;i++)mata(o,.45+i*.45,8.85,.48,1.1+.18*(i%3),9,C.hoja,C.hojaClara,L)
 o.cilindro(3.57,.48,.22,0,.46,C.teja,e(A.pintura),14,.28);mata(o,3.57,.48,.44,1.75,18,C.hoja,C.hojaClara,L)
 // Guirnalda de bombillos entre dos postes y la casa
 for(const v of [.2,9.2]){o.barra([.12,0,v],[.12,2.75,v],.025,C.negro,e(A.metal),8)}
 const cable=(P,Q,n)=>{let a=P;for(let i=1;i<=n;i++){const t=i/n,b=[P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t-.42*4*t*(1-t),P[2]+(Q[2]-P[2])*t];o.barra(a,b,.006,C.negro,e(A.metal),3);if(i<n)o.cilindro(b[0],b[2],.032,b[1]-.09,b[1]-.01,0xffe0a0,luminoso,8,.02);a=b}}
 cable([.12,2.7,.2],[.12,2.7,9.2],14);cable([.12,2.7,.2],[T0,2.8,4.6],9);cable([.12,2.7,9.2],[T0,2.8,4.6],9)
 yield
 // Fachada sobre el ventanal, alero y muros laterales vistos desde la terraza
 r('muro','u',T0,0,W.y1,Z,3.5,-1,C.ladrillo,e(A.ladrillo));for(const [a,b] of [[0,W.v0],[W.v1,Z]])r('muro','u',T0,a,0,b,W.y1,-1,C.ladrillo,e(A.ladrillo));c(T0-.7,2.98,0,T0,3.08,Z,C.nogal,sombra(A.madera),'e')
 for(const v of [1.2,3.2,6.2,8.2])o.cilindro(T0-.35,v,.06,2.96,2.985,0xffe6bd,luminoso,10)
 // --- Ventanal: paños fijos y la corredera abierta ---
 o.paso=.4
 const perfil=(y0,v0,y1,v1,a=T0,b=T0+.1)=>c(a,y0,v0,b,y1,v1,C.negro,metal,'')
 perfil(W.y1-.06,W.v0,W.y1,W.v1);perfil(0,W.v0,.05,PUERTA[0]);perfil(0,PUERTA[1],.05,W.v1)
 for(const v of [W.v0,1.55,2.75,PUERTA[0]-.05,PUERTA[1],6.6,7.8,W.v1-.05])perfil(.05,v,W.y1-.06,v+.05)
 r('vidrio','u',W.u,W.v0,.05,PUERTA[0],W.y1,1,0xffffff,{luz:[0,0,0,0]});r('vidrio','u',W.u,PUERTA[1],.05,W.v1,W.y1,1,0xffffff,{luz:[0,0,0,0]})
 perfil(.02,2.65,W.y1-.06,2.7,T0+.1,T0+.14) // la hoja corrida detrás del paño fijo
 r('muro','y',.004,T0-.02,PUERTA[0],T0+.12,PUERTA[1],1,0x55585c,metal)
 yield
 // --- Piso, techo y muros ---
 r('muro','y',0,T0+.1,0,X,Z,1,C.piso,{acabado:A.tablilla});yield
 r('muro','y',Y,T0,0,X,Z,-1,C.techo,pintura);yield
 for(const [a,b,y0,y1] of [[0,W.v0,0,Y],[W.v1,Z,0,Y],[W.v0,W.v1,W.y1,Y]])r('muro','u',T0+.1,a,y0,b,y1,1,C.pared,pintura)
 r('muro','v',0,T0+.1,0,9.6,Y,1,C.ladrillo,ladrillo);r('muro','v',0,9.6,0,X,Y,1,C.pared,pintura);r('muro','v',Z,T0+.1,0,9,Y,-1,C.azul,pintura);r('muro','v',Z,9.1,0,X,Y,-1,C.pared,pintura);r('muro','u',X,0,0,Z,Y,-1,C.pared,pintura);yield
 // Tabiques de la alcoba con su vano (7,95 a 8,80)
 c(T0+.1,0,5.5,7.9,Y,5.6,C.pared,pintura,'at');c(7.9,2.1,5.5,8.9,Y,5.6,C.pared,pintura,'t');c(8.9,0,5.5,9.1,Y,Z,C.pared,pintura,'at')
 for(const u of [7.85,8.85])c(u,0,5.47,u+.05,2.1,5.63,C.nogal,madera);c(7.85,2.07,5.47,8.9,2.12,5.63,C.nogal,madera,'')
 for(const [a,b,f,h] of [[T0+.1,5.485,7.85,5.5],[T0+.1,5.6,7.85,5.615],[9.1,5.5,9.115,Z],[9.1,Z-.015,X,Z],[X-.015,.7,X,4.1],[X-.015,5.2,X,Z],[T0+.1,Z-.015,8.9,Z]])c(a,0,b,f,.1,h,C.crema,formica)
 yield
 // --- Sala: chimenea, sofá, mesa, poltrona, tapete ---
 for(const [a,b,y0,y1] of [[6.1,6.55,0,1.15],[7.85,8.3,0,1.15],[6.55,7.85,0,.3],[6.55,7.85,.95,1.15]])c(a,y0,0,b,y1,.5,C.carbon,piedra,'at')
 c(6,1.15,0,8.4,1.22,.6,C.nogal,madera,'');c(6.35,1.22,0,8.05,Y,.42,C.carbon,piedra,'at')
 r('muro','y',.3,6.55,0,7.85,.5,1,0x17120f,piedra);for(const [u,s] of [[6.55,1],[7.85,-1]])r('muro','u',u,0,.3,.5,.95,s,0x1d1714,piedra)
 o.lamina('v',.06,6.56,.3,7.84,.95,1,R.recorte(780,370,244,160),{luz:[1.5,1.4,1.3,0]});for(const [a,b,h] of [[6.75,7.6,.2],[6.85,7.7,.32],[6.8,7.55,.26]])o.barra([a,.36+(h===.26?.09:0),h],[b,.37+(h===.26?.09:0),h+.03],.045,0x3a2416,madera,8)
 for(const u of [6.6,7.2,7.8])o.barra([u,.3,.5],[u,.55,.5],.008,C.negro,metal,5);o.barra([6.58,.55,.5],[7.82,.55,.5],.008,C.negro,metal,5)
 o.lamina('v',.45,6.8,1.42,7.6,2.48,1,R.recorte(530,370,240,320));c(6.76,1.38,.42,7.64,2.52,.445,C.laton,metal,'n')
 for(const [u,h] of [[6.2,.3],[6.33,.2],[8.18,.26]]){o.cilindro(u,.4,.035,1.22,1.22+h,C.crema,formica,10);o.cilindro(u,.4,.008,1.22+h,1.26+h,0xffc267,luminoso,5)}
 for(let i=0;i<9;i++)o.barra([8.55+.13*(i%3),.08+.13*(i/3|0),.08],[8.55+.13*(i%3),.08+.13*(i/3|0),.45],.06,0x7a5233,madera,8) // leña
 yield
 o.lamina('y',.012,5.3,.9,9.1,3.3,1,R.recorte(0,370,520,320));c(5.3,0,.9,9.1,.011,3.3,C.vino,tela,'at')
 c(5.7,.12,2.9,8.7,.42,3.8,C.sofa,tela);c(5.7,.42,3.5,8.7,.82,3.8,C.sofa,tela);for(const u of [5.7,8.46])c(u,.42,2.9,u+.24,.62,3.5,C.sofa,tela)
 for(let i=0;i<3;i++){const u=5.96+i*.83;c(u+.01,.42,2.88,u+.82,.52,3.5,0xd4c4aa,tela);c(u+.03,.52,3.36,u+.8,.86,3.52,0xd4c4aa,tela)}for(const [u,k] of [[6,C.teja],[6.5,C.azul],[7.95,C.teja]])c(u,.52,3.2,u+.42,.88,3.36,k,tela)
 c(6.5,.34,1.55,7.9,.39,2.2,C.nogal,madera,'');for(const u of [6.6,7.74])c(u,0,1.6,u+.06,.34,2.15,C.negro,metal);o.cilindro(6.85,1.85,.14,.39,.46,C.teja,formica,16,.18);c(7.3,.39,1.7,7.65,.44,1.95,C.azul,formica);o.cilindro(7.5,2.05,.03,.39,.47,C.crema,formica,10,.035)
 c(4.4,.14,.45,5.2,.42,1.3,C.cuero,cuero);c(4.4,.42,.45,4.6,.95,1.3,C.cuero,cuero);for(const v of [.45,1.16])c(4.6,.42,v,5.2,.6,v+.14,C.cuero,cuero);c(4.62,.42,.6,5.18,.5,1.15,0x8a4f2f,cuero)
 o.cilindro(4.62,3.12,.15,0,.03,C.negro,metal,14);o.barra([4.62,.03,3.12],[4.62,1.5,3.12],.012,C.laton,metal);o.cilindro(4.62,3.12,.2,1.46,1.72,0xf3dfb8,luminoso,16,.14,false)
 yield
 // --- Cocina: muebles, torre, campana e isla ---
 c(13.25,.05,0,14,2.3,.7,C.carbon,metal,'e');c(13.62,.06,.7,13.626,2.28,.703,C.negro,formica,'an');for(const u of [13.55,13.68])c(u,.95,.7,u+.015,1.55,.73,C.laton,metal)
 c(9.9,.1,0,13.25,.86,.6,C.nogal,madera,'an');c(9.9,0,.03,13.25,.1,.54,C.negro,formica,'an');for(let i=0;i<5;i++){const u=9.92+i*.666;c(u,.12,.6,u+.645,.84,.62,0x6b4630,madera,'an');c(u+.19,.77,.62,u+.45,.785,.635,C.laton,metal,'n')}
 c(9.88,.86,0,13.25,.9,.65,C.marmol,piedra,'n');r('muro','v',.012,9.9,.9,13.25,1.55,1,C.marmol,piedra);c(9.9,1.55,0,11.1,2.35,.36,C.crema,formica,'n');c(12.05,1.55,0,13.25,2.35,.36,C.crema,formica,'n');for(const u of [10.5,12.65])c(u-.003,1.56,.36,u+.003,2.34,.363,C.negro,formica,'an')
 for(const [a,b] of [[9.95,11.05],[12.1,13.2]])r('muro','y',1.547,a,.05,b,.12,-1,0xffe6bd,luminoso);c(11.2,1.7,0,11.95,1.76,.46,C.negro,metal,'n');c(11.42,1.76,0,11.73,Y,.28,C.negro,metal,'nt')
 c(11.2,.9,.08,11.95,.91,.56,C.negro,formica);o.cilindro(11.4,.3,.11,.91,1.05,0x9ea2a5,metal,14);o.cilindro(10.3,.3,.07,.9,1.14,0x9ea2a5,metal,12,.055);o.cilindro(10.3,.3,.045,1.14,1.2,C.negro,formica,10,.02)
 c(10.35,0,2,12.95,.86,2.55,C.carbon,piedra,'at');c(10.28,.86,1.93,13.02,.91,2.72,C.marmol,piedra,'');r('muro','y',.913,10.6,2.08,11.15,2.45,1,0x8d9194,metal);o.barra([10.87,.91,2.03],[10.87,1.22,2.03],.012,C.laton,metal);o.barra([10.87,1.22,2.03],[10.87,1.19,2.2],.012,C.laton,metal)
 for(const u of [10.8,11.65,12.5]){o.cilindro(u,2.96,.18,.66,.72,C.cuero,cuero,14);o.cilindro(u,2.96,.16,0,.02,C.negro,metal,14);o.cilindro(u,2.96,.025,.02,.66,C.negro,metal,8);o.barra([u,Y,2.3],[u,2.12,2.3],.006,C.negro,metal,4);o.cilindro(u,2.3,.07,1.9,2.12,0xffdca6,luminoso,12,.05);o.cilindro(u,2.3,.072,2.08,2.14,C.laton,metal,12,.03)}
 o.cilindro(12.2,2.3,.17,.91,.98,C.roble,madera,16,.21);for(let i=0;i<7;i++)o.cilindro(12.2+.1*cos(i*.9),2.3+.1*sin(i*.9),.045,.96,1.05,[0xe2b33a,0xd8622e,0x7cb342,0x8a2f5a][i%4],formica,8,.035)
 yield
 // --- Entrada: puerta, tapete, llaves y consola ---
 for(const [a,b,k] of [[4.15,5.15,C.nogal],[1.5,2.3,C.crema],[2.75,3.55,C.crema]]){
  c(X-.03,0,a-.06,X,2.16,a,C.nogal,madera,'ae');c(X-.03,0,b,X,2.16,b+.06,C.nogal,madera,'ae');c(X-.03,2.1,a,X,2.16,b,C.nogal,madera,'e');c(X-.018,.01,a,X,2.1,b,k,madera,'ae');for(const [y0,y1] of [[.2,.95],[1.1,1.95]])c(X-.026,y0,a+.12,X-.018,y1,b-.12,k===C.nogal?0x54351f:0xe6ddcb,madera,'ae')
  o.barra([X-.07,1.02,b-.09],[X-.018,1.02,b-.09],.012,C.laton,metal);o.barra([X-.07,1.02,b-.09],[X-.07,1.02,b-.21],.01,C.laton,metal)
 }
 c(13.1,0,4.2,13.8,.012,5.1,C.azul,tela,'a')
 c(X-.03,1.3,5.5,X,1.62,6.1,C.nogal,madera,'ae');for(let i=0;i<6;i++){const v=5.56+i*.095;o.barra([X-.06,1.43,v],[X-.03,1.42,v],.005,C.laton,metal,4);if(i!==4){c(X-.058,1.28,v-.01,X-.045,1.41,v+.01,C.cromo,metal,'');c(X-.063,1.24,v-.02,X-.04,1.29,v+.02,[C.teja,C.azul,0xe2a03c,C.hoja,0,C.vino][i],formica,'')}}
 yield
 // --- Comedor: mesa para seis, lámpara, óleo del lago, consola y biblioteca ---
 c(10.2,.72,6.85,12.8,.77,7.95,C.nogal,madera,'');for(const u of [10.6,12.3])c(u,0,7.1,u+.1,.72,7.7,C.negro,metal)
 for(const s of [-1,1])for(const u of [10.7,11.5,12.3]){const v=7.4+s*.84;c(u-.22,.42,v-.22,u+.22,.48,v+.22,C.vino,tela,'');c(u-.21,.48,v+s*.22-.02,u+.21,.92,v+s*.22+.02,C.vino,tela,'');for(const [a,b] of [[-.19,-.19],[.19,-.19],[-.19,.19],[.19,.19]])o.barra([u+a,0,v+b],[u+a,.42,v+b],.013,C.negro,metal,5);o.cilindro(u,7.4+s*.36,.13,.77,.785,C.crema,formica,16);o.cilindro(u+.17,7.4+s*.24,.028,.77,.89,0xd6e2e6,formica,8,.034)}
 o.cilindro(11.5,7.4,.09,.77,1,C.teja,formica,12,.06);mata(o,11.5,7.4,.98,1.4,11,C.hoja,C.hojaClara)
 for(let i=0;i<7;i++){const a=i*2.4,d=.16+.07*i,u=11.5+d*cos(a),v=7.4+.45*d*sin(a),y=1.95+.09*(i%3);o.barra([u,Y,v],[u,y+.12,v],.004,C.negro,metal,3);o.cilindro(u,v,.05,y,y+.12,0xffe2b0,luminoso,10,.035)}
 o.lamina('v',Z-.03,10.4,1.15,12.6,2.4,-1,R.recorte(0,0,640,360));c(10.36,1.11,Z-.028,12.64,2.44,Z,C.laton,metal,'s')
 c(13.55,.1,7.9,14,.85,9.3,C.nogal,madera,'e');for(let i=1;i<3;i++)c(13.545,.14,7.9+i*.467-.003,13.55,.82,7.9+i*.467+.003,C.negro,madera,'ae');o.cilindro(13.78,8.2,.09,.85,1.15,C.azul,formica,12,.05);c(13.62,.85,8.6,13.95,.87,9.1,C.laton,metal);for(let i=0;i<3;i++)o.cilindro(13.78,8.7+i*.14,.035,.87,1.12,[0x3a5a2c,0x7a3a1c,0xc9a24a][i],formica,8,.015)
 c(9.1,0,8.5,9.7,.5,9.36,C.teja,pintura,'ao');mata(o,9.4,8.93,.48,1.8,18,C.hoja,C.hojaClara)
 for(let i=0;i<3;i++){c(9.1,1.15+i*.42,6,9.34,1.18+i*.42,8.1,C.nogal,madera,'o');o.lamina('u',9.3,6.1+.2*i,1.18+i*.42,7.7+.12*i,1.47+i*.42,1,R.recorte(i*170,700,680,110))}
 yield
 // --- Alcoba ---
 const k={v0:6.6,v1:8.4,f:8.4}
 c(k.f,0,k.v0,8.9,Y,k.v0+.02,C.nogal,madera);c(k.f,0,k.v1-.02,8.9,Y,k.v1,C.nogal,madera);c(k.f,2.32,k.v0,8.9,Y,k.v1,C.nogal,madera,'t');c(k.f,0,k.v0,8.9,.08,k.v1,C.negro,madera)
 r('muro','u',8.88,k.v0,.08,k.v1,2.32,-1,C.roble,madera);c(k.f+.02,1.94,k.v0+.02,8.88,1.96,k.v1-.02,C.roble,madera,'');o.barra([8.66,1.84,k.v0+.02],[8.66,1.84,k.v1-.02],.012,C.cromo,metal)
 ;[0x1f1f22,0x26313f,0xe9e4d8,0x6e2a34,0x4f5b46,0xb8a88a,0x1f1f22,0xe9e4d8,0x6f7d8c,0x27465f,0xb27a3c,0x3a3a40,0xe9e4d8,0x5a2e4a,0x26313f,0x8a8f96].forEach((col,i)=>{const v=k.v0+.1+i*.1,l=i%3===1?1.02:i%4===0?.74:.88;c(8.48,1.8-l,v,8.84,1.8,v+.07,col,tela,'')})
 for(let i=0;i<6;i++)c(8.5,.08,k.v0+.12+i*.27,8.8,.18,k.v0+.32+i*.27,[0x3a2a1f,0xeeeeee,0x1b1b1b,0x7a4b2b,0x6e2a34,0x2a2a2e][i],formica);c(8.46,1.96,k.v0+.15,8.84,2.2,k.v0+.75,C.cuero,cuero);c(8.46,1.96,k.v0+1,8.84,2.14,k.v0+1.6,C.lino,tela)
 for(const [nombre,v0,v1,eje] of [['closetIzq',k.v0+.02,7.5,k.v0+.02],['closetDer',7.5,k.v1-.02,k.v1-.02]]){o.pieza={nombre,eje:[k.f,0,eje]};c(k.f-.022,.09,v0+.003,k.f,2.31,v1-.003,C.nogal,madera,'');const m=nombre==='closetIzq'?v1-.05:v0+.05;c(k.f-.045,.95,m-.008,k.f-.022,1.4,m+.008,C.laton,metal,'');o.pieza=null}
 yield
 c(4.6,0,Z-.08,7.8,1.25,Z,C.cuero,cuero,'s');for(let i=1;i<6;i++)c(4.6+i*.533-.004,.1,Z-.084,4.6+i*.533+.004,1.24,Z-.08,0x5a2f1a,cuero,'as')
 c(5.15,.1,7.27,7.25,.28,Z-.08,C.nogal,madera);c(5.17,.28,7.29,7.23,.5,Z-.1,C.lino,tela);c(5.13,.26,7.255,7.27,.55,8.65,0xf4efe4,tela);c(5.13,.55,7.4,7.27,.58,7.95,C.azul,tela)
 for(const u of [5.3,6.28]){c(u,.5,8.86,u+.82,.7,9.28,0xffffff,tela);c(u+.15,.56,8.76,u+.67,.84,8.88,C.teja,tela)}
 for(const u of [4.55,7.35]){c(u,.1,8.85,u+.5,.55,9.31,C.nogal,madera);c(u+.02,.33,8.84,u+.48,.53,8.85,0x54351f,madera,'as');o.cilindro(u+.25,9.1,.08,.55,.72,C.carbon,formica,12,.04);o.cilindro(u+.25,9.1,.14,.74,.96,0xf6e3c0,luminoso,14,.1,false)}
 c(5,0,6.2,7.4,.012,7.25,C.lino,tela,'a')
 // Cortinas a los lados del ventanal de la alcoba y la sala
 for(const [v0,v1] of [[.02,.42],[5.62,6.0],[9,9.36]]){const n=12,h=(v1-v0)/n,onda=i=>T0+.2+.035*sin(i*PI/2);for(let i=0;i<n;i++){const m=.035*PI/2*cos((i+.5)*PI/2)/h,l=Math.hypot(1,m);o.cara('muro',[[onda(i),.03,v0+i*h],[onda(i+1),.03,v0+(i+1)*h],[onda(i+1),2.74,v0+(i+1)*h],[onda(i),2.74,v0+i*h]],[1/l,0,-m/l],C.lino,tela)}}
 for(const [a,b] of [[.02,5.45],[5.62,9.36]])o.barra([T0+.2,2.76,a],[T0+.2,2.76,b],.012,C.negro,metal)
 yield
 for(const [u,v] of [[6.2,2.2],[8.8,2.6],[11,1.4],[13,1.4],[12.6,4.7],[10,4.7],[7,4.6],[6.2,6.6],[7.8,6.4]])o.rect('muro','y',Y-.006,u-.07,v-.07,u+.07,v+.07,-1,0xfff0d4,luminoso)
}
