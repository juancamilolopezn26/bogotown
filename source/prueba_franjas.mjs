// node source/prueba_franjas.mjs
// Las imágenes grandes suben por franjas: cada fila una sola vez, un tope por turno y nada a medias.
import assert from 'node:assert/strict'
import * as T from '../dist/three.module.min.js'
globalThis.ImageBitmap=class{constructor(w,h){this.width=w;this.height=h}close(){this.width=this.height=0;this.cerrada=true}}
const {franjas}=await import('../dist/franjas.js')
const {plan}=await import('../dist/planificador.js')
// Un WebGL que sólo anota. `perder` bota las texturas, como al perder los gráficos.
function falso(){
 const reg=[],est={}
 const gl={TEXTURE_2D:1,RGBA:2,UNSIGNED_BYTE:3,NONE:0,UNPACK_FLIP_Y_WEBGL:10,UNPACK_PREMULTIPLY_ALPHA_WEBGL:11,UNPACK_ALIGNMENT:12,UNPACK_COLORSPACE_CONVERSION_WEBGL:13,UNPACK_SKIP_ROWS:14,
  perdido:false,isContextLost(){return this.perdido},texStorage2D(){},pixelStorei(k,v){est[k]=v},
  texSubImage2D(...a){reg.push({fila:a[3],ancho:a[4],filas:a[5],salta:est[14]??0,en:enlazada})}}
 Object.setPrototypeOf(gl,{generateMipmap(){reg.push({mipmaps:true,en:enlazada})}})
 let enlazada=null,props=new Map()
 const renderer={reservas:0,capabilities:{maxTextureSize:8192},getContext:()=>gl,
  state:{activeTexture(){},bindTexture(_,t){enlazada=t},unbindTexture(){enlazada=null}},
  get properties(){return {get:t=>props.get(t)??props.set(t,{}).get(t)}},
  // Como Three: reserva, manda la imagen si está lista, calcula los mipmaps y avisa.
  initTexture(t){const p=this.properties.get(t);if(p.version===t.version)return;p.version=t.version;p.__webglTexture??={de:t};this.reservas++
   if(t.source.dataReady)reg.push({entera:true});gl.generateMipmap(1);t.onUpdate?.(t)}}
 return {gl,renderer,reg,est,perder(){gl.perdido=true;props=new Map()}}
}
const lamina=(w,h)=>{const t=new T.Texture(new ImageBitmap(w,h));t.flipY=false;return t}
const recorrer=(f,max=200)=>{let n=0;while(f.pendientes&&n<max){plan.empezar(performance.now());f.avanzar();plan.terminar();n++}return n}
function completa(reg,ancho,alto){
 const filas=reg.filter(x=>x.filas);let y=0
 for(const x of filas){assert.equal(x.fila,y,'Franjas seguidas');assert.equal(x.salta,y,'Lee la misma fila que escribe');assert.equal(x.ancho,ancho);assert.ok(x.filas*ancho*4<=2*1024*1024,'Tope por turno');y+=x.filas}
 assert.equal(y,alto,'La imagen completa')
}
{
 const {renderer,reg,est,gl}=falso(),f=franjas(T,renderer),t=lamina(1750,3350);let avisos=0,sueltas=0
 t.onUpdate=()=>sueltas++
 assert.ok(f.subir(t,bien=>{avisos++;assert.equal(bien,true);assert.equal(reg.at(-1).mipmaps,true,'Avisa después de los mipmaps')}))
 const turnos=recorrer(f)
 completa(reg,1750,3350)
 assert.equal(avisos,1);assert.equal(sueltas,0,'Reservar no cierra la imagen')
 assert.equal(reg.filter(x=>x.mipmaps).length,1,'Los mipmaps se calculan una vez, con la imagen puesta')
 assert.ok(!reg.some(x=>x.entera));assert.equal(est[14],0,'Deja el desempaque como estaba')
 assert.equal(renderer.properties.get(t).version,t.version,'Three no la vuelve a subir')
 assert.ok(!Object.hasOwn(gl,'generateMipmap'));assert.ok(turnos<16)
}
{
 // Se pierden los gráficos a la mitad: nada mientras no vuelven, y después empieza de nuevo con la misma imagen.
 const {renderer,reg,gl,perder}=falso(),f=franjas(T,renderer),t=lamina(1750,3350);let bien=null
 f.subir(t,b=>{bien=b});recorrer(f,6);assert.ok(reg.length>2)
 perder();const antes=reg.length;recorrer(f,5);assert.equal(reg.length,antes);assert.equal(bien,null)
 gl.perdido=false;reg.length=0;recorrer(f)
 completa(reg,1750,3350);assert.equal(bien,true);assert.equal(renderer.reservas,2)
}
{
 // Soltarla a la mitad la saca de la cola sin avisar, y sigue la que esperaba.
 const {renderer,reg}=falso(),f=franjas(T,renderer),a=lamina(2048,1968),b=lamina(2048,900),avisos=[]
 f.subir(a,()=>avisos.push('a'));f.subir(b,()=>avisos.push('b'));recorrer(f,3);a.dispose();reg.length=0;recorrer(f)
 completa(reg,2048,900);assert.deepEqual(avisos,['b'])
}
{
 // Las chicas, las volteadas y las que no están abiertas suben como siempre.
 const {renderer}=falso(),f=franjas(T,renderer),volteada=lamina(2048,2048);volteada.flipY=true
 assert.equal(f.subir(lamina(512,246),()=>{}),false);assert.equal(f.subir(volteada,()=>{}),false)
 assert.equal(f.subir(new T.Texture({width:2048,height:2048}),()=>{}),false);assert.equal(f.pendientes,0)
 // Si la cola se apaga, la que faltaba queda para subir entera.
 const t=lamina(2048,2048);let bien=null;f.subir(t,b=>{bien=b});const v=t.version;f.cerrar();assert.equal(bien,false);assert.ok(t.version>v);assert.equal(f.pendientes,0)
}
// Un arreglo de capas sube por tandas; si lo dibujan a la mitad, el resto sube de una vez. Nunca falta ni se repite una capa.
for(const dibujado of [false,true]){
 const props=new Map(),subidas=[],renderer={capabilities:{maxTextureSize:8192},getContext:()=>({isContextLost:()=>false}),properties:{get:t=>props.get(t)??props.set(t,{}).get(t)},
  // Como WebGLTextures en Three r178.
  initTexture(t){const p=this.properties.get(t);if(p.__version===t.version)return;subidas.push({capas:t.layerUpdates.size?[...t.layerUpdates]:Array.from({length:t.image.depth},(_,k)=>k),mips:t.generateMipmaps});t.clearLayerUpdates();p.__version=t.version;t.onUpdate?.(t)}}
 const f=franjas(T,renderer),t=new T.DataArrayTexture(new Uint8Array(256*256*4*25),256,256,25);let sueltas=0
 t.generateMipmaps=true;t.needsUpdate=true;t.onUpdate=()=>{sueltas++;t.onUpdate=null;t.image.data=null}
 assert.ok(f.capas(t));assert.equal(f.capas(new T.DataArrayTexture(new Uint8Array(4),1,1,1)),false)
 if(dibujado){recorrer(f,2);renderer.initTexture(t)}
 recorrer(f);assert.equal(f.pendientes,0)
 assert.deepEqual(subidas.flatMap(x=>x.capas),Array.from({length:25},(_,k)=>k));assert.ok(dibujado||subidas.every(x=>x.capas.length<=4))
 assert.equal(sueltas,1,'La copia se suelta una vez, al final');assert.equal(subidas.at(-1).mips,true);assert.equal(t.generateMipmaps,true);assert.equal(t.layerUpdates.size,0)
 assert.equal(props.get(t).__version,t.version,'Three no lo vuelve a subir')
}
// En la carga cabe entero en un turno: sube de una sola vez, sin repartirlo.
{
 const veces=[],props=new Map(),r={capabilities:{maxTextureSize:8192},getContext:()=>({isContextLost:()=>false}),properties:{get:t=>props.get(t)??props.set(t,{}).get(t)},
  initTexture(t){veces.push(t.layerUpdates.size);this.properties.get(t).__version=t.version}}
 const f=franjas(T,r),t=new T.DataArrayTexture(new Uint8Array(256*256*4*25),256,256,25);t.needsUpdate=true;f.capas(t)
 const antes=performance.now;performance.now=()=>antes.call(performance)+1e6
 try{f.avanzar()}finally{performance.now=antes}
 assert.deepEqual(veces,[0]);assert.equal(f.pendientes,0)
}
// Con el Three del juego de verdad: todas las capas quedan en la misma textura, que se reserva una sola vez, y los mipmaps se calculan
// una vez, con todas puestas. Si se pierden los gráficos a la mitad, el arreglo sigue entero y sube de nuevo completo.
{
 globalThis.WebGL2RenderingContext??=class{}
 const {tarjeta}=await import('./tarjeta_simulada.mjs'),ARREGLO=35866,aviso=console.warn
 for(const caso of ['seguido','dibujado','perdido']){
  const g=tarjeta(),r=new T.WebGLRenderer({canvas:g.lienzo,context:g.gl}),reg=[];let enlazada=null
  const espiar=(k,f)=>{const de=g.gl[k];g.gl[k]=(...a)=>{f(...a);return de(...a)}}
  espiar('bindTexture',(t,x)=>{if(t===ARREGLO)enlazada=x})
  espiar('texStorage3D',()=>reg.push({reserva:enlazada}))
  espiar('texSubImage3D',(...a)=>reg.push({en:enlazada,desde:a[4],cuantas:a[7]}))
  espiar('generateMipmap',t=>{if(t===ARREGLO)reg.push({mipmaps:enlazada})})
  const f=franjas(T,r),datos=new Uint8Array(256*256*4*25),t=new T.DataArrayTexture(datos,256,256,25);let sueltas=0
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true;t.onUpdate=()=>{sueltas++;t.onUpdate=null;t.image.data=null}
  assert.ok(f.capas(t));recorrer(f,2);assert.ok(reg.some(x=>x.en)&&f.pendientes===1,'va por la mitad');assert.equal(sueltas,0)
  if(caso==='dibujado')r.initTexture(t)
  if(caso==='perdido'){
   console.warn=()=>{};const log=console.log;console.log=()=>{};g.perder();recorrer(f,3);assert.equal(f.pendientes,0);assert.equal(t.image.data,datos,'no se suelta lo que falta por subir')
   g.volver();console.log=log;console.warn=aviso;reg.length=0;r.initTexture(t)
  }
  recorrer(f);assert.equal(f.pendientes,0)
  const una=reg.filter(x=>x.reserva);assert.equal(una.length,1,caso+': se reserva una sola vez')
  assert.ok(reg.every(x=>(x.en??x.reserva??x.mipmaps)===una[0].reserva),caso+': todas las capas en la misma textura')
  assert.deepEqual(reg.flatMap(x=>x.en?Array.from({length:x.cuantas},(_,k)=>x.desde+k):[]),Array.from({length:25},(_,k)=>k),caso)
  assert.deepEqual([reg.filter(x=>x.mipmaps).length,!!reg.at(-1).mipmaps,sueltas,t.image.data],[1,true,1,null],caso)
 }
}
console.log('Imágenes grandes por franjas: completas, con tope por turno, y con pérdida de gráficos')
