// La gente que atiende la ciclovía (dist/cicloviaCalle.js): guardianes, estudiantes de servicio social, policía y
// vendedores, a partir de las personas de dist/calle/gente. Se repinta la ropa sobre su propia foto (los pliegues se
// conservan), se les pone casco, gorra, morral y paleta, y se hornean sus gestos en matrices de huesos.
//   node source/cicloviaCalle.mjs        escribe dist/calle/cicloviaCalle.bin (necesita ffmpeg y cwebp)
// Formato, comprimido con gzip: largo del encabezado (uint32), encabezado JSON y bloques alineados a 4 bytes.
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gunzipSync,gzipSync} from 'node:zlib'
import * as T from '../dist/three.module.min.js'
import {protagonista} from '../dist/protagonista.js'
import {HUESOS} from '../dist/figurasTM.js'
import {trazar} from '../dist/letrasTrazo.js'
import {simplificar} from './personas/lejos.mjs'
const {abs,floor,hypot,max,min,round,sin,cos,PI}=Math
const dist=new URL('../dist/',import.meta.url)
// Persona de la que sale cada quien y cómo queda vestida.
// `ruedo`: hasta dónde baja la prenda de arriba, en metros sobre el piso.
const GENTE=[
 {clave:'guardian1',de:'hombre07',ruedo:.80,ropa:'guardian',casco:1,morral:1},
 {clave:'guardian2',de:'hombre17',ruedo:.83,ropa:'guardian',casco:1,morral:1},
 {clave:'guardiana',de:'mujer04',ruedo:.84,ropa:'guardian',casco:1,morral:1},
 {clave:'servidor',de:'hombre20',ruedo:.845,ropa:'servidor',gorra:0x20242c},
 {clave:'servidora',de:'mujer08',ruedo:.83,ropa:'servidor',gorra:0x20242c},
 {clave:'vendedora',de:'enfermera01',ruedo:.685,ropa:'bata',gorra:0xeeeeea},
 {clave:'vendedor',de:'oficina06',ruedo:.845,ropa:'bata',gorra:0xeeeeea},
 {clave:'policia',de:'policia01',ropa:null}
]
const TRIANGULOS=2700,LEJOS=650,L=1024,BALDOSA=384,COLUMNAS=4,FRANJA=96,ANCHO=BALDOSA*COLUMNAS,ALTO=BALDOSA*2+FRANJA
// Gestos: quieto, manos atrás, paleta de PARE en alto, paleta de SIGA y brazo que da paso, atender en el mostrador.
const CUADROS=16,GESTOS=['quieto','atras','pare','siga','atiende'],FILAS=CUADROS*GESTOS.length,CICLO=2*PI/1.6
const PALETA=HUESOS.length,POR_CUADRO=HUESOS.length+1

globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024})
const fetchReal=globalThis.fetch
globalThis.fetch=async u=>u.protocol==='file:'?new Response(await readFile(u)):fetchReal(u)

function foto(clave){
 let d=readFileSync(new URL('calle/'+clave+'.bin',dist));if(d[0]===31)d=gunzipSync(d)
 const n=d.readUInt32LE(12),j=JSON.parse(d.subarray(20,20+n)),v=j.bufferViews[j.images[0].bufferView],o=28+n+(v.byteOffset||0)
 return d.subarray(o,o+v.byteLength)
}
const tmp=mkdtempSync(join(tmpdir(),'ciclovia-'))
const rgb=h=>[h>>16&255,h>>8&255,h&255]
const paso=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}

// ---------------------------------------------------------------------------
// Ropa: cada punto de la foto sabe en qué parte del cuerpo cae (posición en reposo y huesos).
function vestir(q,at,indice,orden,esc){
 const entra=join(tmp,q.clave+'.webp'),sale=join(tmp,q.clave+'.rgba');writeFileSync(entra,foto(q.de))
 execFileSync('ffmpeg',['-v','error','-y','-i',entra,'-vf',`scale=${L}:${L},format=rgba`,'-f','rawvideo',sale])
 const d=readFileSync(sale),tela=new Uint8Array(L*L),zona=new Uint8Array(L*L),duena=new Int32Array(L*L).fill(-1),lugar=new Map(orden.map((j,h)=>[j,h]))
 const {hombro,cadera,rodilla,tobillo,codo,muneca,cuello}=esc
 const P=new Float32Array(L*L*3)
 const peso=(v,nombres)=>{let s=0;for(let c=0;c<4;c++)if(nombres.includes(HUESOS[lugar.get(at.skinIndex.getComponent(v,c))]))s+=at.skinWeight.getComponent(v,c);return s}
 // 1 cabeza y cuello · 2 mano · 3 tronco y brazo · 4 piernas · 5 pies
 const clase=v=>{const c=[peso(v,['Head','Neck']),peso(v,['Hand_L','Hand_R']),peso(v,['Spine','Chest','UpperArm_L','UpperArm_R','LowerArm_L','LowerArm_R']),peso(v,['Hips','UpperLeg_L','UpperLeg_R','LowerLeg_L','LowerLeg_R']),peso(v,['Foot_L','Foot_R'])];return c.indexOf(max(...c))+1}
 const clases=new Uint8Array(at.position.count);for(const v of new Set(indice))clases[v]=clase(v)
 // Cuello y cara comparten isla en la foto aunque el tronco los mueva.
 const isla=Int32Array.from({length:at.position.count},(_,i)=>i),jefe=i=>{while(isla[i]!==i)i=isla[i]=isla[isla[i]];return i}
 for(let t=0;t<indice.length;t+=3){isla[jefe(indice[t])]=jefe(indice[t+1]);isla[jefe(indice[t+2])]=jefe(indice[t+1])}
 const votos=new Map();for(const v of new Set(indice)){const r=jefe(v),e=votos.get(r)??[0,0];e[0]+=clases[v]===1;e[1]++;votos.set(r,e)}
 for(const v of new Set(indice)){const [a,b]=votos.get(jefe(v));if(a>b*.5)clases[v]=1}
 // El pelo largo cuelga del pecho: toda pieza suelta que sube de los ojos y no llega a la cadera es de la cabeza.
 const padre=Int32Array.from({length:at.position.count},(_,i)=>i),raiz=i=>{while(padre[i]!==i)i=padre[i]=padre[padre[i]];return i},de=new Map()
 for(const v of new Set(indice)){const k=[0,1,2].map(e=>at.position.getComponent(v,e).toFixed(5)).join();if(de.has(k))padre[raiz(v)]=raiz(de.get(k));else de.set(k,v)}
 for(let t=0;t<indice.length;t+=3){padre[raiz(indice[t])]=raiz(indice[t+1]);padre[raiz(indice[t+2])]=raiz(indice[t+1])}
 const tope=new Map();for(const v of new Set(indice)){const r=raiz(v),y=at.position.getY(v),e=tope.get(r)??[9,-9];tope.set(r,[min(e[0],y),max(e[1],y)])}
 for(const v of new Set(indice)){const [a,b]=tope.get(raiz(v));if(b>esc.ojos&&a>esc.cadera+.12)clases[v]=1}
 for(let t=0;t<indice.length;t+=3){
  const v=[indice[t],indice[t+1],indice[t+2]],[a,b,c]=v.map(i=>[at.uv.getX(i)*L-.5,at.uv.getY(i)*L-.5]),area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  if(!area)continue
  const cl=v.map(i=>clases[i]),z=cl[0]===cl[1]||cl[0]===cl[2]?cl[0]:cl[1]===cl[2]?cl[1]:cl[0]
  const lado=(p,q,x,y)=>((q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]))/area
  for(let y=max(0,floor(min(a[1],b[1],c[1])));y<=min(L-1,Math.ceil(max(a[1],b[1],c[1])));y++)
   for(let x=max(0,floor(min(a[0],b[0],c[0])));x<=min(L-1,Math.ceil(max(a[0],b[0],c[0])));x++){
    const w=lado(a,b,x,y),u=lado(b,c,x,y),s=lado(c,a,x,y),dentro=w>=-.02&&u>=-.02&&s>=-.02
    if(!dentro)continue
    const i=y*L+x;tela[i]=1;duena[i]=jefe(v[0])
    for(let e=0;e<3;e++)P[i*3+e]=at.position.getComponent(v[0],e)*u+at.position.getComponent(v[1],e)*s+at.position.getComponent(v[2],e)*w
    // Entre la prenda de arriba y el pantalón manda la altura del ruedo: corte recto, sin dientes.
    const brazo=abs(P[i*3])>hombro.x+.07
    zona[i]=q.ruedo&&(z===3&&!brazo||z===4)?(P[i*3+1]>q.ruedo?3:4):z
   }
 }
 // Una isla con recortes transparentes es pelo, cuelgue de donde cuelgue: no se pinta.
 const huecos=new Map();for(let i=0;i<L*L;i++)if(tela[i]){const e=huecos.get(duena[i])??[0,0];e[0]+=d[i*4+3]<180;e[1]++;huecos.set(duena[i],e)}
 for(let i=0;i<L*L;i++)if(tela[i]){const [a,b]=huecos.get(duena[i]);if(a>b*.06)zona[i]=1}
 // Tono medio de la piel (la cara) para no pintar cuello ni antebrazos desnudos cuando la prenda es de manga corta.
 const luz=i=>.3*d[i*4]+.59*d[i*4+1]+.11*d[i*4+2]
 let S=[0,0,0],n=0
 for(let i=0;i<L*L;i++)if(zona[i]===2){S[0]+=d[i*4];S[1]+=d[i*4+1];S[2]+=d[i*4+2];n++}
 const piel=S.map(s=>s/n),esPiel=i=>{const r=d[i*4],g=max(1,d[i*4+1]),b=d[i*4+2],l=r+g+b,m=piel[0]+piel[1]+piel[2];return abs(r/g-piel[0]/piel[1])<.13&&abs(b/g-piel[2]/piel[1])<.13&&l>m*.45&&l<m*1.6}
 if(q.ropa){
  // Relieve de la tela: cada punto contra el promedio de su vecindad, así los pliegues quedan y el color viejo no.
  const F=24,G=L/F|0,suma=new Float64Array((G+1)*(G+1)*6),cuenta=new Float64Array((G+1)*(G+1)*6)
  const cual=i=>{const x=i%L,y=i/L|0;return ((y/F|0)*(G+1)+(x/F|0))*6+zona[i]}
  for(let i=0;i<L*L;i++)if(zona[i]>2){suma[cual(i)]+=luz(i);cuenta[cual(i)]++}
  const pinta=(i,c,fuerza=1)=>{const k=cual(i),m=max(6,suma[k]/max(1,cuenta[k])),r=max(.55,min(1.35,1+(luz(i)/m-1)*fuerza*min(1,m/70)));for(let e=0;e<3;e++)d[i*4+e]=min(255,c[e]*r)}
  const originales=Uint8Array.from({length:L*L},(_,i)=>zona[i]>=2&&zona[i]<=3&&esPiel(i)?1:0)
  const ROJO=rgb(0xc9222b),NEGRO=rgb(0x1b1c20),GRIS=rgb(0x3b3e45),LIMA=rgb(0xc3e02c),PLATA=rgb(0xb9bdbd),AMARILLO=rgb(0xe9a91d)
  for(let i=0;i<L*L;i++){
   const z=zona[i];if(z<3)continue
   const x=P[i*3],y=P[i*3+1],zz=P[i*3+2],ax=abs(x)
   // Distancia a lo largo del brazo desde el hombro (reposo a 50 grados).
   const brazo=ax>hombro.x?hypot(ax-hombro.x,y-hombro.y):0
   if(z===3){
    const esBrazo=brazo>.06&&ax>hombro.x+.03&&(ax-hombro.x)*.643+(hombro.y-y)*.766>.05&&abs((ax-hombro.x)*.766+(y-hombro.y)*.643)<.13
    if(q.ropa==='guardian'){
     let c=ROJO
     if(esBrazo&&brazo>codo-.05+.05*zz/.06)c=NEGRO
     else if(!esBrazo&&originales[i]&&y>hombro.y-.09)continue
     else if(!esBrazo&&ax>hombro.x*.86&&y<hombro.y-.13)c=y>cadera+.06?AMARILLO:NEGRO
     else if(!esBrazo&&y>cuello-.015)c=rgb(0x8f1820)
     // Cremallera y arnés reflectivo: dos tirantes y cinturón, plata al centro y lima al borde.
     if(!esBrazo&&zz>0&&ax<.006)c=NEGRO
     const cinta=(v,a)=>v<a*.55?PLATA:v<a?LIMA:null
     if(!esBrazo){const t=cinta(abs(ax-.088),.03);if(t&&y>cadera+.1&&y<hombro.y+.09)c=t;const u=cinta(abs(y-cadera-.1),.028);if(u)c=u}
     if(!esBrazo&&y<cadera+.02)c=ROJO
     pinta(i,c,c===PLATA||c===LIMA?.4:1)
    }else if(q.ropa==='servidor'){
     // La manga corta deja el antebrazo como está; si la prenda era de manga larga, queda un camibuso blanco.
     if(esBrazo&&originales[i])continue
     if(!esBrazo&&originales[i]&&y>hombro.y-.09)continue
     pinta(i,rgb(0xe9e9e6),.8)
    }else{
     if(originales[i]&&(esBrazo||y>hombro.y-.02))continue
     pinta(i,!esBrazo&&zz>0&&ax<.004?rgb(0xb9bab8):rgb(0xeceae4),.8)
    }
   }else if(z===4){
    if(q.ropa==='guardian'){
     // Pantaloneta gris oscura sobre licra negra, con vivo claro en el muslo y banda reflectiva en el tobillo.
     const c=y>rodilla+.03?(abs(y-rodilla-.05)<.005?rgb(0x8d9092):GRIS):abs(y-tobillo-.09)<.022?LIMA:NEGRO
     pinta(i,c,.9)
    }else if(q.ropa==='servidor')pinta(i,y>cadera+.085?NEGRO:rgb(0x3c5878),1.1)
    else pinta(i,y>cadera+.01?rgb(0xeceae4):rgb(0x2a2c33),.9)
   }else if(q.ropa==='guardian')pinta(i,NEGRO,.8)
  }
 }
 // El borde de cada pieza se extiende: la malla reducida corta un poco por fuera.
 let borde=[];for(let i=0;i<L*L;i++)if(tela[i])borde.push(i)
 while(borde.length){
  const nuevo=[]
  for(const i of borde)for(const j of [i%L?i-1:-1,i%L<L-1?i+1:-1,i-L,i+L])if(j>=0&&j<L*L&&!tela[j]){tela[j]=1;d.copyWithin(j*4,i*4,i*4+3);d[j*4+3]=255;nuevo.push(j)}
  borde=nuevo
 }
 writeFileSync(sale,d);return sale
}

// ---------------------------------------------------------------------------
// Franja de abajo: las dos caras de la paleta y un muestrario de colores para los accesorios.
const COLORES=[0xc9222b,0x17181b,0xc3e02c,0xb9bdbd,0x20242c,0xeeeeea,0x8f1820,0xd9d9d4,0x2f7a4f,0xb42025],CUADRITO=48
function franja(){
 const d=Buffer.alloc(ANCHO*FRANJA*4,255),pon=(x,y,c)=>{const o=(y*ANCHO+x)*4;[d[o],d[o+1],d[o+2]]=rgb(c)}
 for(let y=0;y<FRANJA;y++)for(let x=0;x<ANCHO;x++)pon(x,y,COLORES[min(COLORES.length-1,max(0,floor((x-2*FRANJA)/CUADRITO)))])
 for(const [i,[texto,fondo]] of [['SIGA',0x12683f],['PARE',0xc01f27]].entries()){
  const {ancho,piezas}=trazar(texto,27,{negrita:true}),dentro=(p,x,y)=>{let s=false;for(let a=0,b=p.length-1;a<p.length;b=a++){const [u,v]=p[a],[w,t]=p[b];if(v>y!==t>y&&x<(w-u)*(y-v)/(t-v)+u)s=!s}return s}
  for(let y=0;y<FRANJA;y++)for(let x=0;x<FRANJA;x++){
   let n=0;for(const [a,b] of [[.25,.25],[.75,.25],[.25,.75],[.75,.75]]){const u=(x+a-48)+ancho/2,v=(48-(y+b))+9.7;if(piezas.some(p=>dentro(p,u,v)))n++}
   const X=abs(x+.5-48),Y=abs(y+.5-48),o=max(X,Y,(X+Y)*.7071),marco=o>41&&o<44.5?4:0,k=max(n,marco)/4,f=rgb(fondo),e=((y)*ANCHO+x+i*FRANJA)*4
   for(let c=0;c<3;c++)d[e+c]=round(f[c]*(1-k)+250*k)
  }
 }
 const f=join(tmp,'franja.rgba');writeFileSync(f,d);return f
}
const uvColor=c=>[(2*FRANJA+(COLORES.indexOf(c)+.5)*CUADRITO)/ANCHO,(2*BALDOSA+FRANJA/2)/ALTO]

// ---------------------------------------------------------------------------
const huesos=new Float32Array(GENTE.length*FILAS*POR_CUADRO*12),modelos=[],fotos=[],malla={posicion:[],normal:[],uv:[],hueso:[],peso:[],indice:[]}
const V=(x,y,z)=>new T.Vector3(x,y,z)
for(const [k,q] of GENTE.entries()){
 const scene=new T.Scene(),av=protagonista(T,scene,{persona:q.de,sinEquipo:true});await av.listo
 const cuerpo=scene.getObjectByProperty('isSkinnedMesh',true)??av.raiz.getObjectByProperty('isSkinnedMesh',true)
 const {bones,boneInverses}=cuerpo.skeleton,orden=HUESOS.map(n=>bones.findIndex(b=>b.name===n)),m=new T.Matrix4()
 const reposo=n=>new T.Vector3().setFromMatrixPosition(m.copy(boneInverses[orden[HUESOS.indexOf(n)]]).invert())
 const h=reposo('UpperArm_L'),c=reposo('LowerArm_L'),w=reposo('Hand_L')
 const esc={hombro:{x:abs(h.x),y:h.y},cadera:reposo('Hips').y,rodilla:reposo('LowerLeg_L').y,tobillo:reposo('Foot_L').y,codo:c.distanceTo(h),muneca:c.distanceTo(h)+w.distanceTo(c),cuello:reposo('Neck').y,ojos:av.medidas.ojos}
 const at=cuerpo.geometry.attributes,todo=cuerpo.geometry.index.array,B=n=>bones[orden[HUESOS.indexOf(n)]]
 // --- Gestos. El cuerpo respira con el reposo del juego y encima se llevan los brazos a donde toca.
 const q0=new T.Quaternion(),q1=new T.Quaternion(),padre=new T.Quaternion(),dir=V(),eje=V()
 const lleva=(n,hijo,d,giro=0)=>{
  const b=B(n);b.parent.getWorldQuaternion(padre)
  dir.copy(B(hijo).position).normalize();q0.setFromUnitVectors(dir,d.normalize())
  if(giro)q0.premultiply(q1.setFromAxisAngle(eje.copy(d),giro))
  b.quaternion.copy(padre.invert().multiply(q0));b.updateWorldMatrix(false,true)
 }
 const siguiente=(dt)=>av.actualizar(dt,{x:0,y:0,z:0,a:PI,velocidad:0})
 for(let i=0;i<240;i++)siguiente(1/60)
 let fila=k*FILAS
 const enDerecha=abs(new T.Vector3().setFromMatrixPosition(m.copy(boneInverses[orden[HUESOS.indexOf('Hand_R')]]).invert()).x)>0?Math.sign(reposo('Hand_R').x):-1
 for(const g of GESTOS){
  for(let i=0;i<CUADROS;i++){
   for(let s=0;s<8;s++)siguiente(CICLO/CUADROS/8)
   scene.updateMatrixWorld(true)
   const f=i/CUADROS*2*PI,o=sin(f)*.02,D=enDerecha
   // Direcciones en el mundo: +z es el frente, D el lado de la mano derecha.
   if(g==='atras')for(const l of [-1,1]){const s=l===D?'R':'L';lleva('UpperArm_'+s,'LowerArm_'+s,V(l*.34,-.86,-.36));lleva('LowerArm_'+s,'Hand_'+s,V(-l*.62,-.62,-.36))}
   if(g==='pare'){lleva('UpperArm_R','LowerArm_R',V(D*.62,-.52+o,.58));lleva('LowerArm_R','Hand_R',V(D*.12,.93,.34+o),D*.4)}
   if(g==='siga'){
    lleva('UpperArm_R','LowerArm_R',V(D*.55,-.76,.34));lleva('LowerArm_R','Hand_R',V(D*.42,.72,.55+o),D*.4)
    const v=.5+.5*sin(f);lleva('UpperArm_L','LowerArm_L',V(-D*(.72-.2*v),-.5+.1*v,.42+.2*v));lleva('LowerArm_L','Hand_L',V(D*(-.85+1.35*v),.1+.22*sin(f+.8),.62))
   }
   if(g==='atiende')for(const l of [-1,1]){const s=l===D?'R':'L',v=sin(f+(l>0?0:1.9));lleva('UpperArm_'+s,'LowerArm_'+s,V(l*.24,-.88,.26+.07*v));lleva('LowerArm_'+s,'Hand_'+s,V(-l*(.12+.12*v),-.06+.1*cos(f+l),.95))}
   scene.updateMatrixWorld(true)
   orden.forEach((j,b)=>{
    const e=m.multiplyMatrices(bones[j].matrixWorld,boneInverses[j]).multiply(cuerpo.bindMatrix).elements,a=(fila*POR_CUADRO+b)*12
    for(let r=0;r<3;r++)for(let n=0;n<4;n++)huesos[a+r*4+n]=e[n*4+r]
   })
   // La paleta: agarrada en la palma y vertical; en los demás gestos se encoge a un punto dentro del cuerpo.
   const a=(fila*POR_CUADRO+PALETA)*12
   if(g==='pare'||g==='siga'){
    const mano=new T.Vector3().setFromMatrixPosition(B('Hand_R').matrixWorld),brazo=new T.Vector3().setFromMatrixPosition(B('LowerArm_R').matrixWorld),u=mano.clone().sub(brazo).normalize()
    mano.addScaledVector(u,.07)
    const y=V(D*.08,1,.1+o).normalize(),x=V(g==='pare'?1:-1,0,0).addScaledVector(y,-(g==='pare'?1:-1)*y.x).normalize(),z=x.clone().cross(y)
    m.makeBasis(x,y,z).setPosition(mano)
    const e=m.elements;for(let r=0;r<3;r++)for(let n=0;n<4;n++)huesos[a+r*4+n]=e[n*4+r]
   }else{const e=B('Spine').matrixWorld.elements;for(let r=0;r<3;r++)huesos[a+r*4+3]=e[12+r]}
   fila++
  }
 }
 // La mano derecha va cerrada sobre el mango (los demás gestos la llevan entrecerrada, que es lo natural).
 const doblez=cuerpo.geometry.morphAttributes.position??[],cerrada=(p,i)=>{doblez.forEach((d,l)=>{const k=l===(reposo('Hand_R').x>0?0:1)&&q.ropa!=='bata'?1:.35;p.x+=d.getX(i)*k;p.y+=d.getY(i)*k;p.z+=d.getZ(i)*k});return p}
 // --- Malla reducida; en cara y manos se gasta más.
 const cara=orden[HUESOS.indexOf('Head')],manos=['Hand_L','Hand_R'].map(n=>orden[HUESOS.indexOf(n)])
 const importa=v=>{let r=1;for(let e=0;e<4;e++)if(at.skinWeight.getComponent(v,e)>.3){const j=at.skinIndex.getComponent(v,e);r=max(r,j===cara?8:manos.includes(j)?3:1)}return r}
 fotos.push(vestir(q,at,todo,orden,esc))
 const indice=simplificar(at.position.array,todo,TRIANGULOS,importa),nuevo=new Map(),base=malla.posicion.length/3,desde=malla.indice.length
 const lugar=new Map(orden.map((j,b)=>[j,b]))
 // En los dobladillos la normal mira hacia adentro: donde contradice a sus caras, valen las caras (el pelo no).
 const caras=new Map(),[A,E,C]=[0,1,2].map(()=>new T.Vector3())
 for(let t=0;t<indice.length;t+=3){
  A.fromBufferAttribute(at.position,indice[t]);E.fromBufferAttribute(at.position,indice[t+1]).sub(A);C.fromBufferAttribute(at.position,indice[t+2]).sub(A);E.cross(C)
  for(let e=0;e<3;e++){const i=indice[t+e];if(!caras.has(i))caras.set(i,new T.Vector3());caras.get(i).add(E)}
 }
 for(const [i,n] of caras){n.normalize();A.fromBufferAttribute(at.normal,i);if(importa(i)===8||A.dot(n)>.6)n.copy(A)}
 // La licra va pegada a la pierna: la bota del pantalón se recoge hacia el hueso.
 const rod=['L','R'].map(s=>[reposo('LowerLeg_'+s),reposo('Foot_'+s)])
 const recoger=p=>{
  if(q.ropa!=='guardian'||p.y>esc.rodilla+.02||p.y<esc.tobillo-.03)return
  const [a,b]=rod[abs(p.x-rod[0][0].x)<abs(p.x-rod[1][0].x)?0:1],t=(a.y-p.y)/(a.y-b.y),x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t-.012
  const r=hypot(p.x-x,p.z-z),tope=.062-.018*t,f=paso(esc.rodilla+.02,esc.rodilla-.05,p.y)
  if(r>tope){const e=1+((tope+(r-tope)*.18)/r-1)*f;p.x=x+(p.x-x)*e;p.z=z+(p.z-z)*e}
 }
 const vertice=(p,n,uv,hs,ws)=>{malla.posicion.push(p.x,p.y,p.z);malla.normal.push(...n.toArray().map(v=>round(v*127)),0);malla.uv.push(...uv.map(v=>round(max(0,min(1,v))*65535)));malla.hueso.push(...hs);malla.peso.push(...ws)}
 for(const i of indice){
  if(!nuevo.has(i)){
   nuevo.set(i,nuevo.size)
   const p=cerrada(new T.Vector3().fromBufferAttribute(at.position,i),i);recoger(p)
   const ws=[0,1,2,3].map(e=>round(at.skinWeight.getComponent(i,e)*255));ws[ws.indexOf(max(...ws))]+=255-ws[0]-ws[1]-ws[2]-ws[3]
   vertice(p,caras.get(i),[(k%COLUMNAS+at.uv.getX(i))*BALDOSA/ANCHO,(floor(k/COLUMNAS)+at.uv.getY(i))*BALDOSA/ALTO],[0,1,2,3].map(e=>ws[e]?lugar.get(at.skinIndex.getComponent(i,e)):0),ws)
  }
  malla.indice.push(nuevo.get(i))
 }
 let vertices=nuevo.size
 // --- Accesorios: triángulos sueltos con color plano, colgados de un hueso.
 const cab=HUESOS.indexOf('Head'),pecho=HUESOS.indexOf('Chest'),AB=V(),AC=V()
 const tri=(b,uv,ps,ns)=>{const n=ns??(()=>{const x=AB.copy(ps[1]).sub(ps[0]).cross(AC.copy(ps[2]).sub(ps[0])).normalize().clone();return [x,x,x]})();ps.forEach((p,i)=>{vertice(p,n[i],Array.isArray(uv[0])?uv[i]:uv,[b,0,0,0],[255,0,0,0]);malla.indice.push(vertices++)})}
 const cuad=(b,uv,a,e,c,d,ns)=>{tri(b,Array.isArray(uv[0])?[uv[0],uv[1],uv[2]]:uv,[a,e,c],ns&&[ns[0],ns[1],ns[2]]);tri(b,Array.isArray(uv[0])?[uv[0],uv[2],uv[3]]:uv,[a,c,d],ns&&[ns[0],ns[2],ns[3]])}
 const caja=(b,col,x,y,z,w,hh,p,red=0)=>{
  // Caja con las aristas de afuera recogidas (red): morral, radio.
  const P=(i,j,l)=>V(x+i*w/2*(l<0?1-red:1),y+j*hh/2*(l<0?1-red*.5:1),z+l*p/2),uv=uvColor(col)
  for(const [a,e,c,d] of [[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]])cuad(b,uv,P(...a),P(...e),P(...c),P(...d))
 }
 // Bulto de esquinas redondas (morral): esfera empujada hacia una caja.
 const bulto=(b,x,y,z,rx,ry,rz,colorEn,N=16,M=12)=>{
  const f=(j,i)=>{const e=-PI/2+j/M*PI,a=i/N*2*PI,s=v=>Math.sign(v)*abs(v)**.42,u=s(cos(e))*s(sin(a)),v=s(sin(e)),w=s(cos(e))*s(cos(a));return [u,v,w]}
  const P=(j,i)=>{const [u,v,w]=f(j,i);return V(x+u*rx,y+v*ry,z+w*rz)},Nn=(j,i)=>{const e=-PI/2+j/M*PI,a=i/N*2*PI,[u,v,w]=f(j,i);return V((cos(e)*sin(a)+u*abs(u)**5*2)/rx,(sin(e)+v*abs(v)**5*2)/ry,(cos(e)*cos(a)+w*abs(w)**5*2)/rz).normalize()}
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const c=f(j+.5,i+.5);cuad(b,uvColor(colorEn(...c)),P(j,i),P(j,i+1),P(j+1,i+1),P(j+1,i),[Nn(j,i),Nn(j,i+1),Nn(j+1,i+1),Nn(j+1,i)])}
 }
 // Cráneo: elipsoide medido en las sienes y la frente. Moña, copete o cachucha que se salgan se recogen debajo del casco.
 const alto=av.medidas.coronilla,ojos=av.medidas.ojos,craneo=[]
 for(const i of new Set(todo))if(importa(i)===8)craneo.push(new T.Vector3().fromBufferAttribute(at.position,i))
 let x0=9,x1=-9,frente=-9;for(const p of craneo){if(p.y>ojos+.04&&p.y<ojos+.09){x0=min(x0,p.x);x1=max(x1,p.x)}if(abs(p.x)<.02&&p.y>ojos+.005&&p.y<ojos+.025)frente=max(frente,p.z)}
 const rx=max(.074,min(.084,(x1-x0)/2)),rz=rx*1.25,ry=rx*1.3,cx=(x0+x1)/2,cy=ojos+.035,cz=frente-rz+.006
 const radio=d=>1/hypot(d.x/rx,d.y/ry,d.z/rz)
 const domo=(aire,borde,colorEn,N=20,M=7)=>{
  const dirs=[],Q=[]
  for(let j=0;j<=M;j++){dirs.push([]);Q.push([]);for(let i=0;i<N;i++){
   const a=i/N*2*PI,z=cos(a),baja=borde(z),e=baja+(PI/2-baja)*j/M,d=V(sin(a)*cos(e),sin(e),z*cos(e)),r=radio(d)+aire*(1+.35*sin(e))
   dirs[j].push(d);Q[j].push(V(cx+d.x*r,cy+d.y*r,cz+d.z*r))
  }}
  for(let i=base;i<base+nuevo.size;i++){
   if(![0,1,2,3].some(e=>malla.hueso[i*4+e]===cab&&malla.peso[i*4+e]>120))continue
   const p=AB.set(malla.posicion[i*3]-cx,malla.posicion[i*3+1]-cy,malla.posicion[i*3+2]-cz),l=p.length(),d=p.clone().divideScalar(l||1),e=Math.asin(d.y),z=d.z/(hypot(d.x,d.z)||1)
   if(e<borde(z)-.12)continue
   const tope=radio(d)+aire-.007;if(l>tope)for(let c=0;c<3;c++)malla.posicion[i*3+c]=[cx,cy,cz][c]+d.getComponent(c)*tope
  }
  const N3=Q.map((f,j)=>f.map((p,i)=>{const a=Q[j][(i+1)%N].clone().sub(Q[j][(i+N-1)%N]),b=Q[min(M,j+1)][i].clone().sub(Q[max(0,j-1)][i]);const n=a.cross(b);return n.lengthSq()<1e-12?V(0,1,0):n.normalize().multiplyScalar(n.dot(dirs[j][i])<0?-1:1)}))
  for(const n of N3[M])n.set(0,1,0)
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const i2=(i+1)%N;cuad(cab,uvColor(colorEn(i/N,(j+.5)/M)),Q[j][i],Q[j][i2],Q[j+1][i2],Q[j+1][i],[N3[j][i],N3[j][i2],N3[j+1][i2],N3[j+1][i]])}
  return {Q,N}
 }
 const visera=({Q,N},largo,cae,col,ancho=.2)=>{
  const f=[];for(let i=-3;i<=3;i++){const p=Q[0][(i+N)%N],t=i/3;f.push([p,V(p.x+(p.x-cx)*.12*(1-t*t),p.y-cae*(1-.3*t*t),p.z+largo*(1-t*t*.95))])}
  for(let i=0;i<6;i++){const [a,b]=f[i],[c,d]=f[i+1];cuad(cab,uvColor(col),a,b,d,c);cuad(cab,uvColor(col),c,d,b,a)}
 }
 if(q.casco){
  // Casco rojo y negro con ventilaciones en franjas y visera corta; correa bajo la mandíbula.
  const d=domo(.022,z=>z>0?.26:.26+.62*z,(u,v)=>v<.16?0x17181b:v<.86&&floor(u*20)%4===1?0x17181b:0xc9222b)
  visera(d,.045,.004,0x17181b)
 }
 if(q.gorra!==undefined){
  const d=domo(.011,z=>.13+.05*z,()=>q.gorra,18,6)
  if(q.gorra!==0xeeeeea)visera(d,.088,.022,q.gorra)
 }
 if(q.morral){
  // Morral rojo con banda reflectiva, detrás de los hombros, y el radio en el tirante.
  let atras=9;for(let i=0;i<at.position.count;i++){const y=at.position.getY(i);if(abs(at.position.getX(i))<.1&&y>esc.hombro.y-.32&&y<esc.hombro.y-.12)atras=min(atras,at.position.getZ(i))}
  const y=esc.hombro.y-.16;bulto(pecho,0,y,atras-.035,.125,.19,.075,(u,v,w)=>w>.05?0x17181b:abs(v+.2)<.09?0xb9bdbd:abs(v-.42)<.05||abs(u)>.93?0x17181b:0xb42025)
  let pecho0=-9;for(let i=0;i<at.position.count;i++){const v=at.position.getY(i);if(abs(at.position.getX(i)-.088)<.02&&abs(v-esc.hombro.y+.06)<.04)pecho0=max(pecho0,at.position.getZ(i))}
  caja(pecho,0x17181b,.088,esc.hombro.y-.06,pecho0+.014,.045,.075,.03)
 }
 if(q.ropa==='guardian'||q.ropa==='servidor'){
  // Paleta octogonal: SIGA por un lado y PARE por el otro, con mango.
  const O=.155,y=.30,pt=(i,z)=>V(O*1.082*cos(PI/8+i*PI/4),y+O*1.082*sin(PI/8+i*PI/4),z),uv=(p,l)=>[((l?1:0)*FRANJA+FRANJA*(.5+(l?1:-1)*p.x/(2*O)*.97))/ANCHO,(2*BALDOSA+FRANJA*(.5-(p.y-y)/(2*O)*.97))/ALTO]
  const f=V(0,0,1),t=V(0,0,-1)
  for(let i=1;i<7;i++){const a=[pt(0,.006),pt(i,.006),pt(i+1,.006)];tri(PALETA,a.map(p=>uv(p,1)),a,[f,f,f]);const b=[pt(0,-.006),pt(i+1,-.006),pt(i,-.006)];tri(PALETA,b.map(p=>uv(p,0)),b,[t,t,t])}
  for(let i=0;i<8;i++)cuad(PALETA,uvColor(0xd9d9d4),pt(i,.006),pt(i,-.006),pt(i+1,-.006),pt(i+1,.006))
  caja(PALETA,0xd9d9d4,0,.04,0,.026,.24,.018)
 }
 // De lejos: la misma persona con menos triángulos y los mismos accesorios.
 const cuerpoFin=indice.length,lejos=[...simplificar(Float32Array.from(malla.posicion.slice(base*3)),Uint16Array.from(malla.indice.slice(desde,desde+cuerpoFin)),LEJOS),...malla.indice.slice(desde+cuerpoFin)],fin=malla.indice.length
 malla.indice.push(...lejos)
 modelos.push({clave:q.clave,base,vertices,desde,indices:fin-desde,lejos:lejos.length,alto:+alto.toFixed(3)})
 console.log(q.clave,vertices,'vértices',(fin-desde)/3,'triángulos ·',lejos.length/3,'de lejos')
}
let lamina
try{
 const entradas=fotos.flatMap(f=>['-f','rawvideo','-pix_fmt','rgba','-s',L+'x'+L,'-i',f]),n=GENTE.length
 entradas.push('-f','rawvideo','-pix_fmt','rgba','-s',ANCHO+'x'+FRANJA,'-i',franja())
 const escala=GENTE.map((_,i)=>`[${i}:v]format=rgba,scale=${BALDOSA}:${BALDOSA}:flags=area[a${i}]`).join(';')
 const sitio=[...GENTE.map((_,i)=>(i%COLUMNAS)*BALDOSA+'_'+floor(i/COLUMNAS)*BALDOSA),'0_'+2*BALDOSA].join('|')
 execFileSync('ffmpeg',['-v','error',...entradas,'-filter_complex',`${escala};${GENTE.map((_,i)=>`[a${i}]`).join('')}[${n}:v]xstack=inputs=${n+1}:layout=${sitio}:fill=black@0`,'-frames:v','1','-y',join(tmp,'lamina.png')])
 if(process.env.LAMINA)copyFileSync(join(tmp,'lamina.png'),process.env.LAMINA)
 execFileSync('cwebp',['-quiet','-q','86','-alpha_q','60','-m','6',join(tmp,'lamina.png'),'-o',join(tmp,'lamina.webp')])
 lamina=readFileSync(join(tmp,'lamina.webp'))
}finally{rmSync(tmp,{recursive:true,force:true})}
const corto=a=>Float32Array.from(a,v=>round(v*8192)/8192)
const bloques={huesos:corto(huesos),posicion:corto(malla.posicion),normal:new Int8Array(malla.normal),uv:new Uint16Array(malla.uv),hueso:new Uint8Array(malla.hueso),peso:new Uint8Array(malla.peso),indice:new Uint16Array(malla.indice),lamina:new Uint8Array(lamina)}
let o=0;const sitios={},partes=[]
for(const [n,a] of Object.entries(bloques)){sitios[n]=[o,a.byteLength];const b=Buffer.alloc(Math.ceil(a.byteLength/4)*4);Buffer.from(a.buffer,a.byteOffset,a.byteLength).copy(b);partes.push(b);o+=b.length}
let cabeza=JSON.stringify({ciclo:+CICLO.toFixed(4),cuadros:CUADROS,gestos:GESTOS,filas:FILAS,porCuadro:POR_CUADRO,modelos,sitios});cabeza+=' '.repeat((4-Buffer.byteLength(cabeza)%4)%4)
const largo=Buffer.alloc(4);largo.writeUInt32LE(Buffer.byteLength(cabeza))
const crudo=Buffer.concat([largo,Buffer.from(cabeza),...partes]),final=gzipSync(crudo,{level:9})
writeFileSync(new URL('calle/cicloviaCalle.bin',dist),final)
console.log('cicloviaCalle.bin',(final.length/1024).toFixed(),'KB ·',(crudo.length/1024).toFixed(),'KB abierto · lámina',(lamina.length/1024).toFixed(),'KB')
