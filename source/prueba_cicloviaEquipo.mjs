// El equipo de la ciclovía: que cada pieza abra completa, con las medidas y los pesos acordados, y que las anclas caigan sobre la malla.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import * as T from '../dist/three.module.min.js'
import {abrirEquipo,giroEquipo} from './ciclovia/abrirEquipo.mjs'
const archivo=readFileSync(new URL('./ciclovia/equipo.bin',import.meta.url)),b=gunzipSync(archivo)
assert(archivo.length<400*1024,'Pesa '+archivo.length)
const {piezas}=abrirEquipo(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),T),{abs,hypot}=Math
const bicis=['ruta','urbana','mtb','nino','nina'],otras=['cascoRuta','cascoUrbano','cascoNino','sillaNino','patin','patineta','morral','caramanola','correa']
const lejosDe=(g,q)=>{const p=g.attributes.position;let m=9;for(let i=0;i<p.count;i++)m=Math.min(m,hypot(p.getX(i)-q[0],p.getY(i)-q[1],p.getZ(i)-q[2]));return m}
for(const k of [...bicis,...otras]){
 assert(piezas[k],'Falta '+k)
 for(const nivel of ['geometria','media','lejana']){
  const g=piezas[k][nivel],n=g.attributes.position.count
  for(const a of ['normal','color','acabado','giro'])assert.equal(g.attributes[a].count,n,k+' '+a)
  assert(n<65536&&g.index.array.every(i=>i<n),k+': índice por fuera')
  for(let i=0;i<n;i++)assert(abs(hypot(g.attributes.normal.getX(i),g.attributes.normal.getY(i),g.attributes.normal.getZ(i))-1)<.03,k+': normal sin largo')
 }
}
for(const k of bicis){
 const {geometria:g,lejana:l,anclas:a}=piezas[k],caja=new T.Box3().setFromBufferAttribute(g.attributes.position)
 assert(piezas[k].media.index.count/3<=2100,k+' media: '+piezas[k].media.index.count/3)
 assert(g.index.count/3<=3700&&l.index.count/3<=420,k+': '+g.index.count/3+' y '+l.index.count/3+' triángulos')
 assert(abs(caja.min.y)<.004,k+' no toca el piso: '+caja.min.y)
 assert(abs(a.ejeTras[0]-a.radioRueda)<.001&&a.sillin[1]>a.biela[0]+.25)
 // El sillín y los puños del ancla están sobre la malla; las manos caen en el eje del tubo.
 assert(lejosDe(g,a.sillin)<.05,k+': sillín en el aire');for(const s of [a.punoDer,a.punoIzq])assert(lejosDe(g,s)<.08,k+': puño en el aire')
 assert(abs(a.ciclo*a.relacion-Math.round(a.ciclo*a.relacion))<1e-6)
 const partes=new Set();for(let i=0;i<g.attributes.giro.count;i++)partes.add(g.attributes.giro.getW(i));assert.deepEqual([...partes].sort(),[0,1,2,3,4,5])
 // El pedal derecho está arriba en la fase cero y el eje queda a un largo de biela.
 let y=0,n=0;for(let i=0;i<g.attributes.giro.count;i++)if(g.attributes.giro.getW(i)===4){y+=g.attributes.position.getY(i);n++}
 assert(abs(y/n-a.biela[0]-a.largoBiela)<.012,k+': pedal corrido')
 const suma=['cuadro','rueda','bielas'].map(p=>piezas[k+'.'+p].geometria);assert(suma[1].boundingSphere.center.length()<.03,'La rueda suelta no está centrada')
}
assert(giroEquipo.includes('girarEquipo'))
console.log('Equipo de la ciclovía: '+bicis.length+' bicicletas y '+otras.length+' piezas, '+(archivo.length/1024).toFixed(0)+' KB')
