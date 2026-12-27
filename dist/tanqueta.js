// Tanqueta de la Policía: blindado de cuatro ruedas hecho aquí mismo, sin modelo descargado. El frente mira
// hacia −z y el origen queda en el piso, igual que los carros. La geometría se arma una vez y se comparte;
// cada tanqueta sólo estrena la pintura, que desgaste.js reemplaza al recibir tiros.
import {cajaBlanco} from './desgaste.js'
export const CONTORNO_TANQUETA={ancho:1.25,largo:2.9,centro:0,eje:1.65}
export const VOLUMEN_TANQUETA=cajaBlanco(1.27,2.62,2.95)
// Altura de la boca del cañón y su distancia al eje de la torreta.
export const BOCA={y:2.86,r:1.55}
const VERDE=0x2c4636
let piezas=null

// Cinta cerrada: el perfil [z,y] se extruye a lo ancho, más angosto arriba.
function casco(T){
 const perfil=[[-2.85,.62],[-2.95,1.18],[-1.75,1.72],[-1.15,2.42],[2.5,2.42],[2.9,1.5],[2.8,.55]],n=perfil.length
 const ancho=y=>y>1.5?1.22-.26*(y-1.5)/.92:1.22,pos=[],tri=(a,b,c)=>pos.push(...a,...b,...c)
 const P=(i,s)=>{const [z,y]=perfil[i%n];return [s*ancho(y),y,z]}
 for(let i=0;i<n;i++){
  const a=P(i,-1),b=P(i,1),c=P(i+1,1),d=P(i+1,-1)
  tri(a,c,b);tri(a,d,c)
  // Los costados se cierran desde la esquina de atrás, la única que ve todas las demás.
  if(i<n-2){tri(P(n-1,1),P(i,1),P(i+1,1));tri(P(n-1,-1),P(i+1,-1),P(i,-1))}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals()
 return g
}
// Varias cajas en una sola geometría: [x,y,z,ancho,alto,largo].
function cajas(T,lista){
 const pos=[],nor=[],ind=[]
 for(const [x,y,z,w,h,l] of lista){
  const g=new T.BoxGeometry(w,h,l).translate(x,y,z),base=pos.length/3
  pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array)
  for(const i of g.index.array)ind.push(base+i)
  g.dispose()
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(ind)
 return g
}
function letrero(T){
 const c=document.createElement('canvas');c.width=512;c.height=96
 const x=c.getContext('2d')
 x.fillStyle='#f2f4f1';x.textAlign='center';x.font='bold 84px Arial';x.fillText('P O L I C Í A',256,78,480)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return new T.MeshLambertMaterial({map,alphaTest:.5})
}
function preparar(T){
 const negro=new T.MeshStandardMaterial({color:0x14171a,roughness:.9}),vidrio=new T.MeshStandardMaterial({color:0x1b2a33,roughness:.25,metalness:.3})
 return {
  casco:casco(T),negro,vidrio,
  rueda:new T.CylinderGeometry(.58,.58,.36,18).rotateZ(Math.PI/2),
  // Defensa, estribos, rejillas y tubo de escape.
  oscuras:cajas(T,[[0,.72,-3,2.3,.34,.2],[-1.27,.74,0,.12,.12,2],[1.27,.74,0,.12,.12,2],[0,.7,2.92,2.1,.26,.14],[1.02,2.5,1.7,.14,.5,.14]]),
  // Parabrisas partido y troneras laterales.
  lunas:cajas(T,[[-1.09,2.02,-.55,.06,.3,.62],[1.09,2.02,-.55,.06,.3,.62],[-1.09,2.02,.9,.06,.2,.4],[1.09,2.02,.9,.06,.2,.4]]),
  frente:new T.PlaneGeometry(.82,.44),
  torre:new T.CylinderGeometry(.5,.62,.5,10).translate(0,.25,0),
  canon:cajas(T,[[0,.44,-.95,.12,.12,1.2],[0,.44,-.45,.3,.26,.4]]),
  letra:new T.PlaneGeometry(2.1,.39),tinta:letrero(T),
  baliza:new T.BoxGeometry(.34,.14,.2),roja:new T.MeshBasicMaterial({color:0xff2020}),azul:new T.MeshBasicMaterial({color:0x2050ff})
 }
}
export function tanqueta(T,scene){
 piezas??=preparar(T)
 const q=piezas,g=new T.Group(),pintura=new T.MeshStandardMaterial({color:VERDE,roughness:.72,metalness:.2})
 const pon=(geo,m,x=0,y=0,z=0,padre=g)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;padre.add(o);return o}
 pon(q.casco,pintura).name='chapa'
 pon(q.oscuras,q.negro);pon(q.lunas,q.vidrio)
 // El parabrisas sigue la inclinación del frente.
 for(const s of [-1,1]){const o=pon(q.frente,q.vidrio,s*.47,2.09,-1.47);o.rotation.set(-.71,Math.PI,0,'YXZ')}
 const ruedas=[]
 for(const s of [-1,1])for(const z of [-1.75,1.75])ruedas.push(pon(q.rueda,q.negro,s*1.05,.58,z))
 for(const s of [-1,1])pon(q.letra,q.tinta,s*1.235,1.2,.35).rotation.y=s*Math.PI/2
 const torre=new T.Group();torre.position.set(0,2.42,.35);g.add(torre)
 pon(q.torre,pintura,0,0,0,torre);pon(q.canon,q.negro,0,0,0,torre)
 const roja=pon(q.baliza,q.roja,-.55,2.5,-.85),azul=pon(q.baliza,q.azul,.55,2.5,-.85)
 g.userData={roja,azul,torre,ruedas,recursos:[pintura]}
 scene.add(g)
 return g
}
