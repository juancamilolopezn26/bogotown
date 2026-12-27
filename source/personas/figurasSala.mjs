// Figuras de los jugadores que no alcanzan personaje completo (dist/figurasSala.js): un solo archivo con las mismas
// personas de dist/calle, listas para dibujarse por instancias. Las poses salen del personaje completo
// (dist/protagonista.js), cuadro por cuadro, para que pasar del uno a la otra no se note.
//   node source/personas/figurasSala.mjs        escribe dist/calle/sala.bin (necesita ffmpeg y cwebp)
// Formato, comprimido con gzip: largo del encabezado (uint32), encabezado JSON y bloques alineados a 4 bytes.
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gunzipSync,gzipSync} from 'node:zlib'
import * as T from '../../dist/three.module.min.js'
import {protagonista} from '../../dist/protagonista.js'
import {HUESOS} from '../../dist/figurasTM.js'
import {simplificar} from './lejos.mjs'

const dist=new URL('../../dist/',import.meta.url)
const personas=JSON.parse(readFileSync(new URL('enemigos.js',dist),'utf8').match(/const CIVILES=(\[.*?\])/)[1].replaceAll("'",'"'))
const TRIANGULOS=2600,BALDOSA=512,COLUMNAS=4
// Quieto (los 12 cuadros repiten su vaivén en CICLO segundos), caminando y corriendo a las velocidades del juego.
const CICLO=2*Math.PI/1.6,GESTOS=[{n:12,v:0},{n:24,v:1.7},{n:24,v:5.25}],FILAS=GESTOS.reduce((s,g)=>s+g.n,0)

globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024})
const fetchReal=globalThis.fetch
globalThis.fetch=async u=>u.protocol==='file:'?new Response(await readFile(u)):fetchReal(u)

function foto(clave){
 let d=readFileSync(new URL('calle/'+clave+'.bin',dist));if(d[0]===31)d=gunzipSync(d)
 const n=d.readUInt32LE(12),j=JSON.parse(d.subarray(20,20+n)),v=j.bufferViews[j.images[0].bufferView],o=28+n+(v.byteOffset||0)
 return d.subarray(o,o+v.byteLength)
}
// La malla reducida corta por fuera de las piezas de ropa de la foto, donde el fondo es negro: el fondo toma el color de la
// tela más cercana.
const tmp=mkdtempSync(join(tmpdir(),'sala-')),fotos=[],L=1024
function rellenar(clave,uv,indice){
 const entra=join(tmp,clave+'.webp'),sale=join(tmp,clave+'.rgba');writeFileSync(entra,foto(clave))
 execFileSync('ffmpeg',['-v','error','-y','-i',entra,'-vf',`scale=${L}:${L},format=rgba`,'-f','rawvideo',sale])
 const d=readFileSync(sale),tela=new Uint8Array(L*L)
 for(let t=0;t<indice.length;t+=3){
  const [a,b,c]=[0,1,2].map(k=>[uv.getX(indice[t+k])*L-.5,uv.getY(indice[t+k])*L-.5]),area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  if(!area)continue
  const lado=(p,q,x,y)=>((q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]))/area
  for(let y=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));y<=Math.min(L-1,Math.max(a[1],b[1],c[1]));y++)
   for(let x=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])));x<=Math.min(L-1,Math.max(a[0],b[0],c[0]));x++)
    if(lado(a,b,x,y)>=0&&lado(b,c,x,y)>=0&&lado(c,a,x,y)>=0)tela[y*L+x]=1
 }
 let borde=[];for(let i=0;i<L*L;i++)if(tela[i])borde.push(i)
 while(borde.length){
  const nuevo=[]
  for(const i of borde)for(const j of [i%L?i-1:-1,i%L<L-1?i+1:-1,i-L,i+L])if(j>=0&&j<L*L&&!tela[j]){tela[j]=1;d.copyWithin(j*4,i*4,i*4+3);d[j*4+3]=255;nuevo.push(j)}
  borde=nuevo
 }
 writeFileSync(sale,d);return sale
}
const huesos=new Float32Array(personas.length*FILAS*HUESOS.length*12),modelos=[],malla={posicion:[],normal:[],uv:[],hueso:[],peso:[],indice:[]}
for(const [k,clave] of personas.entries()){
 const scene=new T.Scene(),av=protagonista(T,scene,{persona:clave,sinEquipo:true});await av.listo
 const cuerpo=scene.getObjectByProperty('isSkinnedMesh',true)??av.raiz.getObjectByProperty('isSkinnedMesh',true)
 const {bones,boneInverses}=cuerpo.skeleton,orden=HUESOS.map(n=>bones.findIndex(b=>b.name===n)),m=new T.Matrix4()
 const paso=(dt,velocidad)=>av.actualizar(dt,{x:0,y:0,z:0,a:Math.PI,velocidad})
 let fila=k*FILAS
 const guardar=()=>{
  scene.updateMatrixWorld(true)
  orden.forEach((j,h)=>{
   const e=m.multiplyMatrices(bones[j].matrixWorld,boneInverses[j]).multiply(cuerpo.bindMatrix).elements,o=(fila*HUESOS.length+h)*12
   for(let r=0;r<3;r++)for(let c=0;c<4;c++)huesos[o+r*4+c]=e[c*4+r]
  })
  fila++
 }
 const zancada=[]
 for(const {n,v} of GESTOS){
  for(let i=0;i<240;i++)paso(1/60,v)
  if(!v){for(let i=0;i<n;i++){guardar();for(let s=0;s<8;s++)paso(CICLO/n/8,0)}continue}
  // Metros por vuelta a velocidad constante, y desde ahí muestras exactas cada 1/n de vuelta.
  const a=paso(.01,v),b=paso(.01,v),largo=v*.01/((b-a+1)%1)
  paso((1-b)*largo/v,v)
  for(let i=0;i<n;i++){guardar();paso(largo/n/v,v)}
  zancada.push(+largo.toFixed(4))
 }
 // Malla: sólo los vértices que usa el índice reducido.
 const at=cuerpo.geometry.attributes,todo=cuerpo.geometry.index.array
 // Se miran de cerca la cara y las manos: ahí se gasta más en no perder forma.
 const cara=orden[HUESOS.indexOf('Head')],manos=['Hand_L','Hand_R'].map(n=>orden[HUESOS.indexOf(n)])
 const importa=v=>{let r=1;for(let c=0;c<4;c++)if(at.skinWeight.getComponent(v,c)>.3){const h=at.skinIndex.getComponent(v,c);r=Math.max(r,h===cara?8:manos.includes(h)?3:1)}return r}
 fotos.push(rellenar(clave,at.uv,todo))
 const indice=simplificar(at.position.array,todo,TRIANGULOS,importa),nuevo=new Map(),base=malla.posicion.length/3,desde=malla.indice.length
 const lugar=new Map(orden.map((j,h)=>[j,h]))
 // En los dobladillos la normal mira hacia adentro. En la malla completa cubre un hilo; en la reducida, media falda se
 // vería negra. Donde contradice a sus caras, valen las caras. El pelo no: sus láminas miran todas hacia afuera a propósito.
 const caras=new Map(),[A,B,C]=[0,1,2].map(()=>new T.Vector3())
 for(let t=0;t<indice.length;t+=3){
  A.fromBufferAttribute(at.position,indice[t]);B.fromBufferAttribute(at.position,indice[t+1]).sub(A);C.fromBufferAttribute(at.position,indice[t+2]).sub(A);B.cross(C)
  for(let c=0;c<3;c++){const i=indice[t+c];if(!caras.has(i))caras.set(i,new T.Vector3());caras.get(i).add(B)}
 }
 let torcidas=0
 for(const [i,n] of caras){n.normalize();A.fromBufferAttribute(at.normal,i);if(importa(i)===8||A.dot(n)>.6)n.copy(A);else torcidas++}
 for(const i of indice){
  if(!nuevo.has(i)){
   nuevo.set(i,nuevo.size)
   malla.posicion.push(at.position.getX(i),at.position.getY(i),at.position.getZ(i))
   malla.normal.push(...caras.get(i).toArray().map(v=>Math.round(v*127)),0)
   malla.uv.push(...[(k%COLUMNAS+at.uv.getX(i))/COLUMNAS,(Math.floor(k/COLUMNAS)+at.uv.getY(i))/Math.ceil(personas.length/COLUMNAS)].map(v=>Math.round(v*65535)))
   const w=[0,1,2,3].map(c=>Math.round(at.skinWeight.getComponent(i,c)*255));w[w.indexOf(Math.max(...w))]+=255-w[0]-w[1]-w[2]-w[3]
   malla.peso.push(...w);malla.hueso.push(...[0,1,2,3].map(c=>w[c]?lugar.get(at.skinIndex.getComponent(i,c)):0))
  }
  malla.indice.push(nuevo.get(i))
 }
 modelos.push({clave,base,vertices:nuevo.size,desde,indices:indice.length,zancada,alto:+av.medidas.coronilla.toFixed(3)})
 console.log(clave,nuevo.size,'vértices',indice.length/3,'triángulos ·',torcidas,'normales corregidas · zancada',zancada.join(' y '))
}
// Las ocho fotos en una sola lámina, a la mitad de su tamaño.
let lamina
try{
 const entradas=fotos.flatMap(f=>['-f','rawvideo','-pix_fmt','rgba','-s',L+'x'+L,'-i',f]),n=personas.length
 const escala=personas.map((_,i)=>`[${i}:v]format=rgba,scale=${BALDOSA}:${BALDOSA}:flags=area[a${i}]`).join(';')
 const sitio=personas.map((_,i)=>(i%COLUMNAS)*BALDOSA+'_'+Math.floor(i/COLUMNAS)*BALDOSA).join('|')
 execFileSync('ffmpeg',['-v','error',...entradas,'-filter_complex',`${escala};${personas.map((_,i)=>`[a${i}]`).join('')}xstack=inputs=${n}:layout=${sitio}:fill=black@0`,'-frames:v','1',join(tmp,'lamina.png')])
 if(process.env.LAMINA)copyFileSync(join(tmp,'lamina.png'),process.env.LAMINA)
 execFileSync('cwebp',['-quiet','-q','84','-alpha_q','60','-m','6',join(tmp,'lamina.png'),'-o',join(tmp,'lamina.webp')])
 lamina=readFileSync(join(tmp,'lamina.webp'))
}finally{rmSync(tmp,{recursive:true,force:true})}
// A la décima de milímetro: así el archivo comprime.
const corto=a=>Float32Array.from(a,v=>Math.round(v*8192)/8192)
const bloques={huesos:corto(huesos),posicion:corto(malla.posicion),normal:new Int8Array(malla.normal),uv:new Uint16Array(malla.uv),hueso:new Uint8Array(malla.hueso),peso:new Uint8Array(malla.peso),indice:new Uint16Array(malla.indice),lamina:new Uint8Array(lamina)}
let o=0;const sitios={},partes=[]
for(const [n,a] of Object.entries(bloques)){sitios[n]=[o,a.byteLength];const b=Buffer.alloc(Math.ceil(a.byteLength/4)*4);Buffer.from(a.buffer,a.byteOffset,a.byteLength).copy(b);partes.push(b);o+=b.length}
let cabeza=JSON.stringify({ciclo:+CICLO.toFixed(4),gestos:GESTOS.map(g=>g.n),filas:FILAS,porCuadro:HUESOS.length,modelos,sitios});cabeza+=' '.repeat((4-Buffer.byteLength(cabeza)%4)%4)
const largo=Buffer.alloc(4);largo.writeUInt32LE(Buffer.byteLength(cabeza))
const crudo=Buffer.concat([largo,Buffer.from(cabeza),...partes]),final=gzipSync(crudo,{level:9})
writeFileSync(new URL('calle/sala.bin',dist),final)
console.log('sala.bin',(final.length/1024).toFixed(),'KB ·',(crudo.length/1024).toFixed(),'KB abierto · lámina',(lamina.length/1024).toFixed(),'KB')
