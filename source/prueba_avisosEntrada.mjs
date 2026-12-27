// node source/prueba_avisosEntrada.mjs
// Mientras carga, los avisos de una cuadra lejana no se piden y los de una cercana llegan en la lámina pequeña. Al entrar llegan las completas.
import assert from 'node:assert/strict'
import {preparar} from './prueba_carga.mjs'
const {cargar,construirSector,mats,limpiar}=await preparar(false)
try{
 const ventana=new EventTarget(),laminas=[]
 for(const k of ['addEventListener','dispatchEvent'])globalThis[k]=ventana[k].bind(ventana)
 globalThis.document.querySelector=q=>q==='#loading'?{}:null
 const fotos=await cargar('edificiosFoto'),{addMat}=await cargar('render'),leer=globalThis.fetch
 addMat('concretoFoto','concrete_wall_004');addMat('ladrilloFoto','red_bricks_04')
 globalThis.fetch=url=>{url=url.split('?')[0];if(url.endsWith('.webp')){laminas.push(url);return Promise.resolve(new Response(new Uint8Array(40)))}return leer(url)}
 globalThis.Image=class{}
 globalThis.createImageBitmap=async()=>({width:8,height:8,close(){}})
 const un=ms=>new Promise(r=>setTimeout(r,ms)),id='-5_-5'
 for(const [metros,antes] of [[300,[]],[40,['edificios/telefono/'+id+'.webp']]]){
  laminas.length=0
  assert.ok(await fotos.prepararFotos(id,()=>metros))
  const g=await construirSector(id,2,null,null,null,fotos);await un(20)
  assert.deepEqual(laminas,antes,'a '+metros+' m, cargando')
  if(!antes.length){g.userData.liberarLetrerosFoto();continue}
  dispatchEvent(new Event('juego-listo'));await un(30)
  assert.deepEqual(laminas,[...antes,'edificios/'+id+'.webp'],'al entrar')
  assert.ok(mats['letreros_'+id].map.image)
 }
 console.log('Avisos: los lejanos esperan a entrar y los cercanos entran con la lámina pequeña')
}finally{await limpiar()}
