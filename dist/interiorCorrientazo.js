// Donde Rosalba: corrientazo de 10 × 8,4 m en una casa vieja de La Candelaria.
// Ejes locales en metros: u hacia el oriente (la ventana al patio), v hacia el
// sur (la puerta), y desde el piso terminado.
// Planta: estufa contra el muro norte, barra con los cuatro platos del día, caja
// al nororiente y cinco mesas. La gente y los platos van en salonCorrientazo.js.
import {ACABADO as A} from './casaObra.js'
const ANCHO=10,FONDO=8.4,ALTO=3.3
const VENTANA={u:ANCHO,v0:3.6,v1:7.4,y0:.95,y1:2.45,lado:1}
export const MESAS=[[1.75,4.3],[5,4.3],[8.25,4.3],[1.75,6.7],[8.25,6.7]],PUESTOS=[2.7,4,5.3,6.6]
const C={cal:0xf3eee0,verde:0x2f7d5b,franja:0xd9a23a,teja:0xa8553a,viga:0x4a2e1c,madera:0x8a5a34,oscura:0x4f3220,acero:0xb9bdbf,negro:0x1b1b1d,mantel:0xc23b34,crema:0xf4ecd8,barro:0x9c4a2c,azul:0x2d5f8c}
const LAMPARAS=[
 {p:[2.4,2.5,5.2],c:[1,.8,.52],i:2.1},{p:[5,2.5,5.2],c:[1,.8,.52],i:2.1},{p:[7.6,2.5,5.2],c:[1,.8,.52],i:2.1},
 {p:[3.4,2.9,1.7],c:[1,.93,.8],i:1.9,abajo:true},{p:[6.4,2.9,1.7],c:[1,.93,.8],i:1.9,abajo:true},{p:[9,2.7,2],c:[1,.85,.62],i:1,abajo:true}
]
const OCLUSORES=[[2,0,1.6,7.4,1.02,2.15],[2.4,0,0,7,.95,.7],[8.2,0,1.6,9.7,1.02,2.15],...MESAS.map(([u,v])=>[u-.4,.7,v-.4,u+.4,.75,v+.4])]
export const corrientazo={
 nombre:'Donde Rosalba',piso:'La Candelaria',
 ancho:ANCHO,fondo:FONDO,alto:ALTO,ventana:VENTANA,
 sitio:{x:1799,z:8920,sobre:40},
 lamparas:LAMPARAS,ambiente:[.2,.17,.13],oclusores:OCLUSORES,
 // Lo que no se atraviesa: [u0,v0,u1,v1,alto,desde?]
 solidos:[[2,0,7.4,2.15,1.1],[7.4,1.6,9.9,2.15,1.1],[0,0,2,.7,1.9],...MESAS.map(([u,v])=>[u-.85,v-.4,u+.85,v+.4,1]),[.02,7.6,.5,8.3,1.2],[0,1.6,2,2.15,1.1]],
 entrada:{u:5,v:7.1,a:0},
 vendedor:{u:8.95,v:1.15,a:0},
 // Las mesas y los platos se ofrecen durante el turno (corrientazo.js).
 usos:[
  {id:'caja',u:8.95,v:2.7,r:.85,etiqueta:'Hablar con Doña Rosalba'},
  ...PUESTOS.map((u,i)=>({id:'plato',i,u,v:2.55,r:.75,oculto:true})),
  ...MESAS.map(([u,v],i)=>({id:'mesa',i,u,v,r:1.45,oculto:true})),
  {id:'puerta',u:5,v:7.95,r:.75,etiqueta:'Salir a la calle'}
 ],
 retrato:{u:5,v:6,a:0,camara:[5,1.6,3.6],mira:[5,1.2,6]},
 dibujar,construir
}

// --- Láminas del atlas -----------------------------------------------------------
function dibujar(g){
 const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const texto=(t,x,y,fuente,color)=>{g.font=fuente;g.fillStyle=color;g.fillText(t,x,y)}
 const punto=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 g.textAlign='center'
 // 1. Tablero de tiza con el almuerzo (0,0,640,400)
 R(0,0,640,400,'#6b4425');R(18,18,604,364,'#22302a');texto('Donde Rosalba',320,86,'italic bold 62px Georgia','#ffe9a8');R(120,104,400,3,'#e9e4d4')
 ;['Ajiaco','Sancocho','Bandeja','Mondongo'].forEach((t,i)=>texto(t,i%2?460:180,170+(i>>1)*58,'bold 38px Georgia','#f4f1e6'))
 texto('sopa, seco, jugo y dulcecito',320,292,'italic 29px Georgia','#ffb59a');texto('No se fía ni en Semana Santa',320,346,'25px Georgia','#cfe3d6')
 // 2. Cuadros (650,0,360,240), (650,250,175,240) y (835,250,175,240)
 R(650,0,360,240,'#5b3a20');R(664,14,332,212,'#9cc4dc');g.fillStyle='#4f7a52';g.beginPath();g.moveTo(664,170);g.lineTo(740,70);g.lineTo(800,130);g.lineTo(870,50);g.lineTo(996,170);g.closePath();g.fill()
 R(664,168,332,58,'#7fa06a');R(858,40,24,20,'#f5f2ea');R(866,28,8,14,'#f5f2ea');for(let i=0;i<7;i++){R(680+i*44,176,34,30,'#efe7d6');g.fillStyle='#a8553a';g.beginPath();g.moveTo(674+i*44,178);g.lineTo(697+i*44,160);g.lineTo(720+i*44,178);g.fill()}
 R(650,250,175,240,'#d9a23a');R(660,260,155,220,'#f7efdc');punto(737,350,46,'#c23b34');punto(737,350,30,'#f2c14e');for(let i=0;i<8;i++)punto(737+58*Math.cos(i*.785),350+58*Math.sin(i*.785),14,'#2f7d5b');texto('ABIERTO',737,460,'bold 28px Arial','#2f7d5b')
 R(835,250,175,240,'#fff');R(835,250,175,52,'#c23b34');texto('DICIEMBRE',922,286,'bold 24px Arial','#fff');g.textAlign='left';for(let i=0;i<31;i++)texto(String(i+1),848+i%7*22,336+Math.floor(i/7)*30,'15px Arial',i%7===6?'#c23b34':'#333');g.textAlign='center'
 // 3. Mantel de cuadros (0,410,300,300)
 R(0,410,300,300,'#fbf6ec');for(let i=0;i<10;i+=2){R(i*30,410,30,300,'rgba(194,59,52,.55)');R(0,410+i*30,300,30,'rgba(194,59,52,.55)')}
 // 4. Azulejo de la barra (310,410,300,300)
 R(310,410,300,300,'#f4ecd8');for(let i=0;i<3;i++)for(let j=0;j<3;j++){const x=360+i*100,y=460+j*100;g.strokeStyle='#2d5f8c';g.lineWidth=3;g.strokeRect(x-49,y-49,98,98);punto(x,y,24,'#2d5f8c');punto(x,y,14,'#f2c14e');for(let k=0;k<4;k++)punto(x+34*Math.cos(k*1.571+.785),y+34*Math.sin(k*1.571+.785),9,'#2f7d5b')}
 // 5. Letrero de la caja (650,500,360,110) y de la calle (650,620,360,110)
 R(650,500,360,110,'#2f7d5b');texto('CAJA',830,574,'bold 62px Georgia','#fff4dc')
 R(650,620,360,110,'#f4ecd8');texto('GRACIAS POR SU VISITA',830,684,'bold 26px Georgia','#c23b34')
}

// --- Construcción ----------------------------------------------------------------
function* construir(o,R){
 const X=ANCHO,Z=FONDO,Y=ALTO,W=VENTANA
 const c=(...a)=>o.caja(...a),r=(...a)=>o.rect(...a)
 const cal={acabado:A.pintura},madera={acabado:A.madera},metal={acabado:A.metal},formica={acabado:A.laminado},barro={acabado:A.baldosa},luminoso={acabado:A.luminoso},piedra={acabado:A.piedra}
 r('muro','y',0,0,0,X,Z,1,C.teja,barro);r('muro','y',Y,0,0,X,Z,-1,C.crema,cal)
 // Muros encalados con zócalo verde y franja, como en las casas del barrio
 const muro=(eje,k,a,b,s)=>{r('muro',eje,k,a,0,b,1.05,s,C.verde,cal);r('muro',eje,k,a,1.05,b,1.13,s,C.franja,cal);r('muro',eje,k,a,1.13,b,Y,s,C.cal,cal)}
 muro('v',0,0,X,1);yield
 muro('u',0,0,Z,1);muro('v',Z,0,4.35,-1);muro('v',Z,5.65,X,-1);r('muro','v',Z,4.35,2.35,5.65,Y,-1,C.cal,cal);yield
 muro('u',X,0,W.v0,-1);muro('u',X,W.v1,Z,-1);r('muro','u',X,W.v0,0,W.v1,W.y0,-1,C.verde,cal);r('muro','u',X,W.v0,W.y1,W.v1,Y,-1,C.cal,cal);yield
 // Vigas a la vista
 for(let v=.7;v<Z;v+=1.4)c(0,Y-.2,v-.08,X,Y,v+.08,C.viga,madera,'toe')
 yield
 // --- Estufa, campana y ollas ---
 c(2.4,0,0,7,.9,.68,C.acero,metal,'an');c(2.36,.9,0,7.04,.94,.72,C.negro,metal,'n');r('muro','v',.012,2.2,.94,7.2,1.75,1,0xe9ede8,barro)
 for(let u=2.7;u<7;u+=1.02)c(u,.2,.68,u+.8,.76,.695,0x8f9496,metal,'an')
 c(2.7,1.95,0,6.7,2.4,.75,C.acero,metal,'n')
 for(const [u,q,h,k] of [[3,.2,.34,0xb7babc],[3.75,.17,.24,0x3a3b3e],[4.6,.22,.4,0xb7babc],[5.45,.18,.26,0xa24a32],[6.3,.2,.32,0xb7babc]]){
  o.cilindro(u,.36,q,.95,.95+h,k,metal,16,q,false);o.cilindro(u,.36,q*.94,.95+h-.05,.95+h-.04,0xb98a3c,formica,16);for(const s of [-1,1])o.barra([u+s*q,.9+h,.36],[u+s*(q+.06),.9+h,.36],.012,C.negro,metal,5)
  for(let i=0;i<5;i++)c(u-.05+.02*i,.94,.3,u-.04+.02*i,.955,.42,0x4aa8ff,luminoso,'a')
 }
 for(let i=0;i<7;i++){const u=3+i*.55;o.barra([u,1.95,.7],[u,1.7,.72],.006,C.acero,metal,4);o.cilindro(u,.72,i%2?.06:.045,1.6,1.7,C.acero,metal,10,i%2?.045:.045)}
 yield
 // Nevera, bultos y ristras
 c(.1,0,.05,.95,1.85,.7,0xe8e6de,formica,'an');c(.9,.9,.7,.93,1.4,.73,C.acero,metal);c(1.05,0,.1,1.85,.5,.65,0xc9b48a,{acabado:A.tela},'a');c(1.12,.5,.14,1.78,.86,.6,0xd6c49c,{acabado:A.tela},'a')
 for(const u of [2.15,7.25])for(let i=0;i<9;i++)o.cilindro(u+(i%2?.03:-.03),.08,.045,2.5-i*.1,2.58-i*.1,i%3?0xe9e0cb:0xd8b48a,formica,7,.02)
 // --- Barra de servir y caja ---
 for(const [a,b] of [[0,7.4],[7.4,9.9]]){c(a,0,1.62,b,.98,2.1,C.cal,cal,'at');c(a,.98,1.55,b,1.03,2.17,C.madera,madera,'')}
 for(let u=.05;u<9.8;u+=.7)o.lamina('v',2.106,u,.14,Math.min(9.88,u+.7),.84,1,R.recorte(310,410,300,300))
 yield
 for(const u of PUESTOS){c(u-.27,1.03,1.63,u+.27,1.045,2.09,C.oscura,madera,'a');o.barra([u,Y-.2,1.86],[u,2.5,1.86],.006,C.negro,metal,4);o.cilindro(u,1.86,.13,2.32,2.5,C.verde,metal,12,.05);o.cilindro(u,1.86,.05,2.28,2.36,0xffe2a8,luminoso,8)}
 c(8.3,1.03,1.68,8.75,1.13,2,C.negro,formica);c(8.36,1.13,1.72,8.4,1.42,1.98,C.negro,formica);o.lamina('v',2.108,8.5,.5,9.4,.78,1,R.recorte(650,500,360,110))
 o.cilindro(9.45,1.85,.09,1.03,1.25,0xdfeaf0,formica,12);for(let i=0;i<6;i++)o.cilindro(9.45+.04*Math.cos(i*1.05),1.85+.04*Math.sin(i*1.05),.028,1.04+.02*i,1.09+.02*i,[0xc23b34,0xf2c14e,0x2f7d5b][i%3],formica,6) // dulces
 // Repisa con frascos y santos de barro detrás de la caja
 c(7.7,1.5,0,9.8,1.54,.28,C.madera,madera,'n');c(7.7,2,0,9.8,2.04,.28,C.madera,madera,'n')
 for(let i=0;i<9;i++){const u=7.85+i*.22;o.cilindro(u,.14,.06,1.54,1.72,[0xd98f2b,0xa3341f,0x6f8a3a,0xe6d6b0][i%4],formica,9);o.cilindro(u,.14,.062,1.72,1.75,C.acero,metal,9);if(i%2)o.cilindro(u,.14,.05,2.04,2.2,C.barro,{acabado:A.pintura},8,.07)}
 o.lamina('v',.4,3.2,2.42,5.1,3.08,1,R.recorte(0,0,640,400));c(3.15,2.4,.34,5.15,3.1,.39,C.oscura,madera,'')
 yield
 // --- Mesas con mantel, sillas de vaqueta y salsero ---
 for(const [u,v] of MESAS){
  for(const [a,b] of [[-.34,-.34],[.34,-.34],[-.34,.34],[.34,.34]])c(u+a-.025,0,v+b-.025,u+a+.025,.72,v+b+.025,C.oscura,madera)
  c(u-.4,.72,v-.4,u+.4,.745,v+.4,C.crema,formica,'')
  const [x0,y0,x1,y1]=R.recorte(0,410,300,300)
  o.rect('rotulo','y',.75,u-.42,v-.42,u+.42,v+.42,1,0xffffff,{uv:[x0,y0,x1,y0,x1,y1,x0,y1]})
  for(const s of [-1,1]){o.rect('muro','v',v+s*.42,u-.42,.56,u+.42,.75,s,C.mantel,{acabado:A.tela});o.rect('muro','u',u+s*.42,v-.42,.62,v+.42,.75,s,C.mantel,{acabado:A.tela})}
  o.cilindro(u-.03,v-.25,.028,.75,.87,0xb3261e,formica,8,.022);o.cilindro(u+.06,v-.27,.035,.75,.81,0x6f8a3a,formica,9)
  for(const s of [-1,1]){
   const k=u+s*.66
   c(k-.2,.42,v-.2,k+.2,.46,v+.2,0x9b6a3c,{acabado:A.cuero},'')
   for(const [a,b] of [[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]])o.barra([k+a,0,v+b],[k+a,a*s>0?.98:.42,v+b],.017,C.madera,madera,6)
   for(const y of [.66,.86])c(k+s*.18-.012,y,v-.18,k+s*.18+.012,y+.1,v+.18,0x9b6a3c,{acabado:A.cuero},'')
  }
  yield
 }
 for(const u of [2.4,5,7.6]){o.barra([u,Y-.2,5.2],[u,2.72,5.2],.007,C.negro,metal,4);o.cilindro(u,5.2,.24,2.48,2.72,0xc9803a,{acabado:A.tela},16,.08,false);o.cilindro(u,5.2,.07,2.46,2.56,0xffdfa2,luminoso,10)}
 // --- Cuadros, calendario y puerta ---
 o.lamina('u',.012,3.7,1.5,5,2.37,1,R.recorte(650,0,360,240));o.lamina('v',Z-.012,2.2,1.45,2.85,2.34,-1,R.recorte(650,250,175,240));o.lamina('v',Z-.012,7.1,1.45,7.75,2.34,-1,R.recorte(835,250,175,240));o.lamina('u',.012,6.1,1.6,7.4,2,1,R.recorte(650,620,360,110))
 for(const u of [4.35,5.6])c(u,0,Z-.06,u+.05,2.35,Z,C.oscura,madera,'as');c(4.35,2.3,Z-.06,5.65,2.35,Z,C.oscura,madera,'s')
 for(const u of [4.4,5.005]){c(u,.01,Z-.04,u+.595,2.3,Z,C.verde,madera,'as');for(const y of [.2,1.25])c(u+.08,y,Z-.055,u+.515,y+.85,Z-.04,0x276a4d,madera,'s')}
 o.barra([4.94,1,Z-.09],[4.94,1.2,Z-.09],.012,C.franja,metal)
 // Matera de barro con helecho en el rincón
 o.cilindro(.27,7.95,.15,0,.42,C.barro,cal,14,.21);for(let i=0;i<12;i++){const a=i*.52,q=.2+.05*(i%3);o.cuadro('muro',[[.27,.42,7.95],[.27+q*.5*Math.cos(a-.15),.95,7.95+q*.5*Math.sin(a-.15)],[.27+q*Math.cos(a),.8+.1*(i%2),7.95+q*Math.sin(a)],[.27+q*.5*Math.cos(a+.15),.93,7.95+q*.5*Math.sin(a+.15)]],[Math.cos(a)*.4,.9,Math.sin(a)*.4],0x3f7d3a,{acabado:A.tela})}
 yield
 // --- Ventana de madera y patio con materas ---
 for(const [a,b,y0,y1] of [[W.v0,W.v1,W.y0-.05,W.y0+.02],[W.v0,W.v1,W.y1-.05,W.y1],[W.v0,W.v0+.06,W.y0,W.y1],[W.v1-.06,W.v1,W.y0,W.y1],[5.47,5.53,W.y0,W.y1]])c(X-.08,y0,a,X+.05,y1,b,C.verde,madera,'')
 for(let v=W.v0+.32;v<W.v1;v+=.32)o.barra([X+.02,W.y0,v],[X+.02,W.y1,v],.012,C.verde,madera,5)
 const F=X+3.4,luz=[.05,.045,.035,.62],q={acabado:A.pintura,luz},v0=1.5,v1=9.5
 o.paso=2
 r('muro','y',0,X,v0,F,v1,1,0xb8a58a,{acabado:A.piedra,luz});r('muro','u',F,v0,0,v1,1,-1,C.azul,q);r('muro','u',F,v0,1,v1,5,-1,C.cal,q);for(const [v,s] of [[v0,1],[v1,-1]])r('muro','v',v,X,0,F,5,s,C.cal,q)
 r('muro','y',5,X,v0,F,v1,-1,0xbfdcf2,{acabado:A.pintura,luz:[0,0,0,1.5]})
 for(let i=0;i<6;i++){const v=2.4+i*1.25,y=1.5+.35*(i%2);c(F-.2,y,v-.12,F,y+.18,v+.12,C.barro,q,'');for(let k=0;k<9;k++)c(F-.24+.05*(k%3),y+.17+.05*(k%2),v-.16+.036*k,F-.16+.05*(k%3),y+.27+.06*(k%2),v-.09+.036*k,k%3?0x3f7d3a:0xd8344a,{acabado:A.tela,luz})}
 o.cilindro(X+1.8,5.5,.5,0,.7,0xa99f8c,{acabado:A.piedra,luz},16,.55);o.cilindro(X+1.8,5.5,.09,.7,1.3,0xa99f8c,{acabado:A.piedra,luz},10,.07);o.cilindro(X+1.8,5.5,.1,1.3,1.4,0xa99f8c,{acabado:A.piedra,luz},14,.3)
 o.paso=.4
 r('vidrio','u',X,W.v0,W.y0,W.v1,W.y1,-1,0xffffff,{luz:[0,0,0,0]})
 yield
}
