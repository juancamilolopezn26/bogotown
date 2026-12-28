// node source/prueba_entradaLigera.mjs
// Se entra con las láminas de casas pequeñas y sin los avisos lejanos; al quitar la pantalla de carga llegan las completas y relevan a las
// otras sin dejar nada sin imagen. Si la red falla, se insiste. Una descarga trabada no detiene a las demás y un archivo que no está se pide una vez.
import assert from 'node:assert/strict'
import {access,readFile,writeFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as T from '../dist/three.module.min.js'
const dist=new URL('../dist/',import.meta.url),tmp=await mkdtemp(join(tmpdir(),'entrada-'))
const lienzo=new EventTarget(),ventana=new EventTarget(),mats={},pedidos=[],capas=[]
let hayRed=true,mipmaps=0,responder=null,perder=false
const gl={generateMipmap(){mipmaps++}},generar=gl.generateMipmap
globalThis.document={getElementById:()=>lienzo,querySelector:q=>q==='#loading'?{}:null}
for(const k of ['addEventListener','dispatchEvent'])globalThis[k]=ventana[k].bind(ventana)
globalThis.requestAnimationFrame=f=>setTimeout(f,0)
// El tamaño de verdad, que es lo que distingue la pequeña de la completa.
globalThis.createImageBitmap=async b=>{const v=new DataView(await b.arrayBuffer()),x=String.fromCharCode(v.getUint8(15))==='X';return {
 width:(x?1+(v.getUint32(24,true)&0xffffff):v.getUint16(26,true)&16383)/32,height:(x?1+(v.getUint32(27,true)&0xffffff):v.getUint16(28,true)&16383)/32,close(){this.width=this.height=0}}}
globalThis.OffscreenCanvas=class{getContext(){return {drawImage(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})}}}
globalThis.fetch=async(u,o)=>{pedidos.push(u.split('?')[0]);if(!hayRed)throw Error('sin red');const propia=responder?.(u.split('?')[0],o);if(propia)return propia;return new Response(await readFile(new URL(u.split('?')[0],dist)))}
globalThis.agregar=(k,_,o)=>mats[k]=new T.MeshPhongMaterial(o)
globalThis.grafico={scene:{userData:{subirImagen:(t,listo)=>{setTimeout(()=>listo(true),0);return true}}},
 renderer:{getContext:()=>gl,initTexture:t=>{capas.push(...t.layerUpdates);t.clearLayerUpdates();gl.generateMipmap();if(perder){perder=false;lienzo.dispatchEvent(new Event('webglcontextrestored'))}}}}
const un=ms=>new Promise(r=>setTimeout(r,ms)),hasta=async f=>{for(let i=0;i<300&&!f();i++)await un(10);assert.ok(f(),String(f))}
const {warn}=console
try{
 const fuente=(await readFile(new URL('casasPopulares.js',dist),'utf8')).replace("({addMat,scene:escena}=await import('./render.js'));({calle}=await import('./casasCalle.js'))",'addMat=globalThis.agregar').replace("await import('./render.js')",'globalThis.grafico').replace('5000*3**intento','20')
 // Cada copia estrena su propio aviso de entrada.
 const copia=async n=>{const archivo=join(tmp,n+'.mjs');await writeFile(archivo,fuente.replace('./entrada.js','./entrada.js?'+n).replace('60000*(intento+1)','60*(intento+1)').replaceAll("'./","'"+dist));return import(pathToFileURL(archivo))}
 const casas=await copia('casas'),id='-25_57'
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
 // Los mipmaps se calculan una sola vez por familia de pieles, con todas las capas puestas.
 const familias=new Set(imagenes().filter(u=>u.startsWith('casas/pieles'))).size
 await hasta(()=>mipmaps>=familias);await un(60)
 assert.equal(mipmaps,familias,'mipmaps una vez por familia');assert.equal(gl.generateMipmap,generar)
 // Si después se pierden los gráficos, vuelven las completas.
 await un(60);pedidos.length=0;lienzo.dispatchEvent(new Event('webglcontextrestored'))
 await hasta(()=>imagenes().length>=3&&imagenes().every(u=>!u.includes('telefono'))&&(mats.carpinteria.map.image?.width||0)>0&&(s.uniforms.pieles.value.image.data?.length||0)>0)
 assert.ok(imagenes().length>=3&&imagenes().every(u=>!u.includes('telefono')),'se reponen las completas: '+imagenes())
 assert.ok(mats.carpinteria.map.image.width>0&&s.uniforms.pieles.value.image.data.length>0)
 // Una descarga que se queda trabada suelta la fila, y una lámina que ya no está se pide una vez y se queda la pequeña.
 console.warn=()=>{};pedidos.length=0;for(const k in mats)delete mats[k]
 const otra=await copia('trabada');let trabada=true
 responder=(u,o)=>u==='casas/pieles.webp'?new Response('',{status:404}):u==='casas/carpinteria.webp'&&trabada?new Promise((_,no)=>o?.signal?.addEventListener('abort',()=>no(o.signal.reason))):null
 await otra.prepararCelda(id);otra.materialesFamilia(T,mats)
 const primera=mats.carpinteria.map,segunda=mats['carpinteria-calle'].map
 dispatchEvent(new Event('juego-listo'))
 await hasta(()=>mats['carpinteria-calle'].map!==segunda);assert.equal(mats.carpinteria.map,primera)
 trabada=false;await hasta(()=>mats.carpinteria.map!==primera);await un(150)
 assert.equal(pedidos.filter(u=>u==='casas/pieles.webp').length,1,'lo que no está no se vuelve a pedir')
 responder=null;console.warn=warn
 // Si los gráficos se pierden a mitad del cambio, vuelve la pequeña y el cambio empieza otra vez.
 console.warn=()=>{};for(const k in mats)delete mats[k]
 const cortada=await copia('cortada');await cortada.prepararCelda(id);cortada.materialesFamilia(T,mats)
 const u={uniforms:{},fragmentShader:''};mats.pielPopular.onBeforeCompile(u,{})
 const medio=u.uniforms.pieles.value;capas.length=0;perder=true
 dispatchEvent(new Event('juego-listo'));await hasta(()=>u.uniforms.pieles.value!==medio)
 const entera=u.uniforms.pieles.value;assert.equal(perder,false)
 assert.equal(medio.image.data,null,'la pequeña se suelta')
 assert.equal(entera.image.width,2*medio.image.width);assert.ok(capas.length>=entera.image.depth+4&&new Set(capas).size===entera.image.depth)
 console.warn=warn
 // El módulo puede llegar cuando ya se entró: el aviso no se repite, y al viajar la pantalla de carga vuelve a salir.
 const pantalla=(...clases)=>{globalThis.document.querySelector=q=>q==='#loading'?{hidden:false,classList:{contains:k=>clases.includes(k)}}:null}
 pantalla('visto');const tarde=await import(dist+'entrada.js?tarde')
 assert.equal(tarde.yaEntro(),true,'llega después de entrar');assert.equal(await Promise.race([tarde.alEntrar().then(()=>'sigue'),un(50)]),'sigue')
 pantalla();const temprano=await import(dist+'entrada.js?temprano');assert.equal(temprano.yaEntro(),false)
 dispatchEvent(new Event('juego-listo'));await temprano.alEntrar();assert.equal(temprano.yaEntro(),true)
 // La sombra lejana suelta el recorte de la lámina vieja aunque el material ya tenga la nueva.
 const lejana=await readFile(new URL('sombraLejana.js',dist),'utf8'),desde=lejana.indexOf(' function material(m){'),hastaAqui=lejana.indexOf('\n }\n',desde)
 assert.ok(desde>0&&hastaAqui>desde)
 const recortados=new Map(),material=Function('macizo','recortados',lejana.slice(desde,hastaAqui+3)+';return material')(new T.MeshDepthMaterial(),recortados)
 const vieja=new T.Texture(),nueva=new T.Texture(),hoja={alphaTest:.45,map:vieja};let sueltos=0
 material(hoja).addEventListener('dispose',()=>sueltos++);hoja.map=nueva;material(hoja);vieja.dispose()
 assert.deepEqual([[...recortados.keys()],sueltos],[[nueva],1])
 // Lo que las portadas adelantan existe y es lo que pide render.js. ao.png se queda: lo piden las pestañas de versiones anteriores.
 for(const p of ['index.html','en.html']){
  const adelantos=[...(await readFile(new URL(p,dist),'utf8')).matchAll(/<link rel="preload" href="\.\/([^"?]+)[^>]*as="image"/g)].map(m=>m[1])
  assert.ok(adelantos.includes('ao.webp')&&!adelantos.includes('ao.png'),p);for(const u of [...adelantos,'ao.png'])await access(new URL(u,dist))
 }
 console.log('Entrada ligera: láminas pequeñas para entrar, completas después, también si falla la red')
}finally{console.warn=warn;await rm(tmp,{recursive:true,force:true})}
