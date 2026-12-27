// Lo que se mueve en Donde Rosalba: comensales, cocinera, platos y los globos
// con lo que quiere cada mesa. La cuenta del turno está en turnoMesero.js.
import {personaLocal} from './genteLocal.js'
import {luzLocal} from './luzLocal.js'
import {bailarin} from './baile.js'
import {MESAS,PUESTOS} from './interiorCorrientazo.js'
import {PLATOS} from './turnoMesero.js'
import {telefono} from './telefono.js'
const {sin,cos,PI,max,min}=Math
const MOVIL=telefono||!!globalThis.matchMedia?.('(pointer:coarse)').matches
// Por mesa, quién se sienta al occidente y quién al oriente. En celular, uno.
const GENTE=MOVIL?[['obrero01'],[,'mujer07'],['hombre17'],['mujer07'],[,'obrero01']]:
 [['obrero01','hombre05'],['mujer07','oficina06'],['mujer09','mujer14'],['oficina06','mujer14'],['hombre05','mujer09']]

// Cada plato visto desde arriba, en un lienzo de 128 × 128 con el borde del plato.
const COMIDA={
 ajiaco(g,p,r){p(64,64,47,'#e8c04c');for(const [x,y] of [[48,50],[78,74],[60,82]])p(x,y,9,'#f3e2a0');r(62,38,30,13,'#f7d23c',.5);r(38,70,24,8,'#f6ead2',-.4);p(82,54,8,'#fffdf4');for(let i=0;i<9;i++)p(40+i*17%50,42+i*29%46,2,'#4f7a2c')},
 sancocho(g,p,r){p(64,64,47,'#b9a24a');r(40,46,30,13,'#e8b84a',.3);r(62,72,34,13,'#f4ecd0',-.3);r(74,44,20,14,'#f7d23c',.9);p(48,80,11,'#8a5a34');for(let i=0;i<14;i++)p(30+i*23%68,30+i*37%68,2.2,'#3c8a2f')},
 bandeja(g,p,r){p(64,64,49,'#f7f3ea');p(46,48,19,'#fffef8');p(80,50,17,'#7a2f22');for(let i=0;i<9;i++)p(70+i*7%20,41+i*5%19,3,'#93402f');r(32,74,34,12,'#8a4a26',.1);r(66,72,32,9,'#d98f2b',-.3);p(66,94,9,'#fffef8');p(66,94,4,'#f2b01e');r(44,90,18,8,'#7fae4a',.4)},
 mondongo(g,p,r){p(64,64,47,'#c9622b');for(let i=0;i<9;i++)r(34+i*31%52,38+i*19%50,11,9,i%2?'#f1dcc0':'#e8a04a',i);for(let i=0;i<10;i++)p(32+i*27%64,34+i*41%62,2,'#3c8a2f')}
}
const TRAZO={
 pregunta:g=>{g.font='bold 78px Arial';g.fillStyle='#2f7d5b';g.fillText('?',64,84)},
 puntos:g=>{g.fillStyle='#6b5a44';for(const x of [38,64,90]){g.beginPath();g.arc(x,60,9,0,7);g.fill()}},
 gusto:g=>{g.fillStyle='#d8344a';g.beginPath();g.moveTo(64,92);g.bezierCurveTo(10,52,34,18,64,44);g.bezierCurveTo(94,18,118,52,64,92);g.fill()},
 brava:g=>{g.font='bold 70px Arial';g.fillStyle='#c0262d';g.fillText('!!',64,84)}
}
export function salon({T,g,scene}){
 const grupo=new T.Group();g.add(grupo)
 const lienzo=(alto,f)=>{const c=document.createElement('canvas');c.width=128;c.height=alto;const x=c.getContext('2d');x.textAlign='center';f(x);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map}
 const comida=(x,plato)=>{
  const p=(a,b,r,c)=>{x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,7);x.fill()}
  p(64,64,63,'#fbf8f0');p(64,64,56,'#d9d2c2');p(64,64,53,'#fbf8f0')
  COMIDA[plato](x,p,(a,b,w,h,c,giro)=>{x.save();x.translate(a,b);x.rotate(giro);x.fillStyle=c;x.fillRect(-w/2,-h/2,w,h);x.restore()})
 }
 // --- Platos ---
 const forma=new T.CylinderGeometry(.14,.09,.035,22),borde=new T.MeshBasicMaterial({color:0xcfc8b8})
 const servido=Object.fromEntries(PLATOS.map(q=>{const cara=new T.MeshBasicMaterial({map:lienzo(128,x=>comida(x,q)),color:0xdddddd});return [q,[borde,cara,borde]]}))
 const nuevo=(u,y,v)=>{const m=new T.Mesh(forma,borde);m.position.set(u,y,v);m.visible=false;m.castShadow=false;grupo.add(m);return m}
 const poner=(m,q)=>{m.visible=!!q;if(q)m.material=servido[q]}
 PUESTOS.forEach((u,i)=>{for(const d of [-.13,.14])poner(nuevo(u+d,1.065,1.86),PLATOS[i])})
 const puestos=MESAS.map(([u,v])=>[-1,1].map(s=>nuevo(u+s*.24,.77,v))),llevados=[0,1].map(()=>nuevo(0,0,0))
 // --- Globos ---
 const globo=(f)=>lienzo(144,x=>{
  x.fillStyle='#fffdf6';x.strokeStyle='#4f3220';x.lineWidth=5;x.beginPath();x.roundRect(4,4,120,112,26);x.fill();x.stroke()
  x.beginPath();x.moveTo(50,114);x.lineTo(64,140);x.lineTo(80,114);x.fill();x.stroke();x.fillRect(52,108,26,8);f(x)
 })
 const caras={}
 for(const [k,f] of Object.entries(TRAZO))caras[k]=globo(f)
 for(const q of PLATOS)caras[q]=globo(x=>{x.save();x.translate(13,9);x.scale(.8,.8);comida(x,q);x.restore()})
 const globos=MESAS.map(([u,v])=>{const s=new T.Sprite(new T.SpriteMaterial({map:caras.pregunta,transparent:true,fog:false}));s.position.set(u,1.72,v);s.scale.set(.36,.405,1);s.visible=false;s.renderOrder=5;grupo.add(s);return s})
 // --- Gente ---
 const luz=luzLocal(T,scene),sentados=[];let cocinera=null,carga=null,tiempo=0
 const cargar=()=>carga??=(async()=>{
  const listo=(que,f)=>que.then(f).catch(e=>console.warn('Gente del corrientazo',e))
  await Promise.all([
   ...GENTE.flatMap((par,i)=>par.map((q,j)=>q&&listo(personaLocal(T,grupo,q,MESAS[i][0]+(j?.66:-.66),MESAS[i][1],j?-PI/2:PI/2),f=>sentados.push({f,i,fase:i*2.3+j*4.1})))),
   MOVIL?null:listo(personaLocal(T,grupo,'mujer04',4.6,1.12,PI),f=>{cocinera=f})
  ])
 })()
 return {
  grupo,cargar,apagar:luz.quitar,
  cuerpo(figura){const b=bailarin(T,figura);return b&&Object.assign(b,{figura})},
  // turno: el de turnoMesero.js o null. cuerpo: el jugador, para que lleve los platos; en
  // primera persona no se dibuja y van delante de los ojos, desde p.
  actualizar(dt,turno,cuerpo,p){
   tiempo+=dt;luz.poner(2.3,1,.9,.76,.5,.38,.28)
   for(let i=0;i<MESAS.length;i++){
    const m=turno?.mesas[i],s=globos[i],come=m?.estado==='come'
    // Sin turno, las mesas pares ya están almorzando.
    const plato=turno?(come?m.plato:null):i%2?null:PLATOS[i%4]
    for(const q of puestos[i])poner(q,plato)
    const cara=!m||m.estado==='lee'?null:m.estado==='pide'?'pregunta':m.estado==='brava'?'brava':come?(m.queda>7?'gusto':null):m.visto>0?m.plato:'puntos'
    s.visible=!!cara
    if(!cara)continue
    if(s.material.map!==caras[cara])s.material.map=caras[cara]
    // Se va poniendo rojo mientras se acaba la paciencia, y al final tiembla.
    const p=turno.paciencia(i),k=max(0,min(1,p*1.6));s.material.color.setRGB(1,.35+.65*k,.35+.65*k)
    s.position.y=1.72+.03*sin(tiempo*3+i);s.position.x=MESAS[i][0]+(p<.25?.02*sin(tiempo*40):0)
   }
   for(const {f,i,fase} of sentados){
    const m=turno?.mesas[i];f.baila?.sentar(tiempo+fase,(turno?m.estado==='come':i%2===0)?1:0)
   }
   if(cocinera?.baila){
    const b=cocinera.baila,a=tiempo*3
    b.brazos[0].meta.set(.24,1.12,.42);b.brazos[1].meta.set(-.05+.07*cos(a),1.36,.5+.06*sin(a));b.posar(tiempo*.8,'cumbia',.12,.08)
   }
   const manos=turno?.manos
   for(let k=0;k<2;k++){
    const q=manos?.[k],m=llevados[k]
    if(!q){m.visible=false;continue}
    poner(m,q)
    if(!cuerpo?.figura.visible){
     const s=sin(p.a),c=cos(p.a),w=k?-.21:.21
     if(m.parent!==grupo)grupo.add(m)
     m.position.set(p.x-g.position.x+.74*s+w*c,1.37,p.z-g.position.z-.74*c+w*s);continue
    }
    // El primero en la mano derecha y el segundo en la izquierda.
    const i=k?0:1,l=cuerpo.brazos[i];l.meta.set(l.k*.4,1.2,.24);cuerpo.manos(i)
    if(m.parent!==cuerpo.base)cuerpo.base.add(m)
    m.position.set(l.k*.43,1.265,.3)
   }
  }
 }
}
