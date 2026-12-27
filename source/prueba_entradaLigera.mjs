// node source/prueba_entradaLigera.mjs
// Se entra con las láminas de casas pequeñas y sin los avisos lejanos; al quitar la pantalla de carga llegan las completas y relevan a las
// otras sin dejar nada sin imagen. Si la red falla, se insiste.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as T from '../dist/three.module.min.js'
const dist=new URL('../dist/',import.meta.url),tmp=await mkdtemp(join(tmpdir(),'entrada-'))
const lienzo=new EventTarget(),ventana=new EventTarget(),mats={},pedidos=[],capas=[]
let hayRed=true
globalThis.document={getElementById:()=>lienzo,querySelector:q=>q==='#loading'?{}:null}
for(const k of ['addEventListener','dispatchEvent'])globalThis[k]=ventana[k].bind(ventana)
globalThis.requestAnimationFrame=f=>setTimeout(f,0)
// El tamaño de verdad, que es lo que distingue la pequeña de la completa.
globalThis.createImageBitmap=async b=>{const v=new DataView(await b.arrayBuffer()),x=String.fromCharCode(v.getUint8(15))==='X';return {
 width:(x?1+(v.getUint32(24,true)&0xffffff):v.getUint16(26,true)&16383)/32,height:(x?1+(v.getUint32(27,true)&0xffffff):v.getUint16(28,true)&16383)/32,close(){this.width=this.height=0}}}
globalThis.OffscreenCanvas=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
globalThis.fetch=async u=>{pedidos.push(u.split('?')[0]);if(!hayRed)throw Error('sin red');return new Response(await readFile(new URL(u.split('?')[0],dist)))}
globalThis.agregar=(k,_,o)=>mats[k]=new T.MeshPhongMaterial(o)
globalThis.grafico={scene:{userData:{subirImagen:(t,listo)=>{setTimeout(()=>listo(true),0);return true}}},
 renderer:{initTexture:t=>{capas.push(...t.layerUpdates);t.clearLayerUpdates()}}}
const un=ms=>new Promise(r=>setTimeout(r,ms)),hasta=async f=>{for(let i=0;i<300&&!f();i++)await un(10);assert.ok(f(),String(f))}
const {warn}=console
try{
 const fuente=(await readFile(new URL('casasPopulares.js',dist),'utf8')).replace("({addMat}=await import('./render.js'));({calle}=await import('./casasCalle.js'))",'addMat=globalThis.agregar').replace("await import('./render.js')",'globalThis.grafico').replace('5000*3**intento','20')
 const archivo=join(tmp,'casas.mjs');await writeFile(archivo,fuente.replaceAll("'./","'"+dist))
 const casas=await import(pathToFileURL(archivo)),id='-25_57'
 await casas.prepararCelda(id);casas.materialesFamilia(T,mats)
 const imagenes=()=>pedidos.filter(u=>u.startsWith('casas/'))
 assert.ok(imagenes().length>=3&&imagenes().every(u=>u.startsWith('casas/telefono/')),'antes de entrar, sólo pequeñas: '+imagenes())
 const s={uniforms:{},fragmentShader:''};mats.pielPopular.onBeforeCompile(s,{})
 const chica=mats.carpinteria.map,pielChica=s.uniforms.pieles.value,antes=imagenes().length
 chica.onUpdate(chica);pielChica.onUpdate(pielChica)
 await un(60);assert.equal(imagenes().length,antes,'mientras carga no se piden las completas')
 // Entrar sin red: se queda lo que hay y se vuelve a pedir.
 hayRed=false;console.warn=()=>{}
 dispatchEvent(new Event('juego-listo'));await hasta(()=>imagenes().length>antes)
 assert.equal(mats.carpinteria.map,chica);assert.equal(s.uniforms.pieles.value,pielChica)
 hayRed=true
 await hasta(()=>mats.carpinteria.map!==chica&&s.uniforms.pieles.value!==pielChica&&imagenes().includes('casas/carpinteria-calle.webp'))
 console.warn=warn
 assert.equal(s.uniforms.pieles.value.image.width,pielChica.image.width*2,'las pieles completas')
 assert.deepEqual([...new Set(capas)].sort((a,b)=>a-b).slice(0,3),[0,1,2]);assert.ok(new Set(capas).size>=s.uniforms.pieles.value.image.depth,'todas las capas subieron')
 // Si después se pierden los gráficos, vuelven las completas.
 await un(60);pedidos.length=0;lienzo.dispatchEvent(new Event('webglcontextrestored'));await un(80)
 assert.ok(imagenes().length>=3&&imagenes().every(u=>!u.includes('telefono')),'se reponen las completas: '+imagenes())
 assert.ok(mats.carpinteria.map.image.width>0&&s.uniforms.pieles.value.image.data.length>0)
 console.log('Entrada ligera: láminas pequeñas para entrar, completas después, también si falla la red')
}finally{console.warn=warn;await rm(tmp,{recursive:true,force:true})}
