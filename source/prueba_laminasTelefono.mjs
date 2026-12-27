// node source/prueba_laminasTelefono.mjs
// Cada imagen de casas y de fachadas tiene la suya para celular, con la misma forma, y al subir una imagen no se pierde lo que otro necesita leer.
// Que estén al día con la original lo mira prueba_al_dia.mjs.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {soltarImagen,soltarLienzos} from '../dist/soltar.js'
import * as T from '../dist/three.module.min.js'
const D=new URL('../dist/',import.meta.url),hojas=c=>readdirSync(new URL(c,D)).filter(n=>n.endsWith('.webp')).sort()
function medidas(f){
 const b=readFileSync(new URL(f,D)),tipo=b.toString('latin1',12,16)
 if(tipo==='VP8X')return {tipo,w:1+b.readUIntLE(24,3),h:1+b.readUIntLE(27,3)}
 assert.equal(tipo,'VP8 ',f);return {tipo,w:b.readUInt16LE(26)&16383,h:b.readUInt16LE(28)&16383}
}
for(const c of ['casas/','edificios/']){
 assert.deepEqual(hojas(c+'telefono/'),hojas(c),'corre node source/al_dia.mjs')
 for(const n of hojas(c)){
  const a=medidas(c+n),b=medidas(c+'telefono/'+n),k=c==='casas/'?.5:Math.min(1,1024/Math.max(a.w,a.h))
  assert.equal(b.tipo,a.tipo,n+' perdió la transparencia')
  assert.ok(Math.abs(b.w-a.w*k)<=1&&Math.abs(b.h-a.h*k)<=1,n+' '+b.w+'x'+b.h)
  // casasPopulares.js cuenta las pieles por el alto: casillas exactas.
  if(n.startsWith('pieles'))assert.ok(b.w===512&&b.h%256===0,n)
 }
}
// Al terminar de subir se cierra la imagen y quedan sus medidas; Three no la vuelve a pedir.
globalThis.ImageBitmap=class{constructor(){this.width=8;this.height=4;this.cerradas=0}close(){this.cerradas++}}
soltarLienzos(T)
{
 const i=new ImageBitmap(),t=new T.Texture(i),otra=new T.Texture(new ImageBitmap())
 t.onUpdate=soltarImagen;assert.equal(otra.onUpdate,null,'sólo la que lo pide')
 t.onUpdate(t);t.onUpdate(t)
 assert.equal(i.cerradas,1);assert.deepEqual(t.image,{width:8,height:4,soltada:true})
}
// Quien lee los colores de una persona recibe una imagen abierta aunque la suya ya se haya soltado.
{
 const fuente=readFileSync(new URL('modelosPersonas.js',D),'utf8'),trozo=fuente.slice(fuente.indexOf('export function modeloPersona'),fuente.indexOf('// Persona realista de una clase')).replace('export ','')
 let abiertas=0
 const cargar=async()=>{abiertas++;const map=new T.Texture(new ImageBitmap());map.onUpdate=soltarImagen;return {scene:{getObjectByProperty:()=>({material:{map}})}}}
 const modeloPersona=Function('pendientes','mapaDe','archivos','vestir','cargar',trozo+'return modeloPersona')(new Map(),m=>m.scene.getObjectByProperty().material.map,[],null,cargar)
 const m=await modeloPersona('hombre20'),map=m.scene.getObjectByProperty().material.map
 assert.equal(await m.lamina(),map.image);assert.equal(abiertas,1,'sin soltar no se baja otra vez')
 map.onUpdate(map)
 const i=await m.lamina();assert.ok(i instanceof ImageBitmap&&!i.cerradas);assert.equal(abiertas,2)
 assert.equal(await modeloPersona('hombre20'),m,'la persona es la misma')
}
console.log('Imágenes para celular: completas, con su forma, y se sueltan sin dejar a nadie sin leerlas.')
