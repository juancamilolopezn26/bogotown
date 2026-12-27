// node source/prueba_charcos.mjs
// Calle mojada: en seco no se dibuja nada de más, con lluvia el espejo de la calle queda en el piso, y el sombreador entra completo.
import assert from 'node:assert/strict'
import * as T from '../dist/three.module.min.js'
import {clima} from '../dist/clima.js'
import {R} from '../dist/nivelGrafico.js'
import {luzDelDia,nublar} from '../dist/luzDelDia.js'
import {charcos,mojar,mojarSuelos,espejoDeCalle} from '../dist/charcos.js'

// --- La luz con lluvia ---
for(const tarde of [0,.5,1]){
 const luz=luzDelDia(tarde,.6)
 assert.equal(nublar(luz,0),luz,'En seco la luz es la misma')
 let antes=luz
 for(const n of [.42,1]){
  const gris=nublar(luz,n),color=c=>Math.max(...c)-Math.min(...c)
  assert.ok(gris.sol<antes.sol||!luz.sol,'Con más lluvia, menos sol')
  assert.ok(gris.cielo>=antes.cielo&&gris.densidad>antes.densidad)
  assert.ok(color(gris.colorCielo)<color(luz.colorCielo),'El cielo pierde color')
  antes=gris
 }
}

// --- El sombreador ---
const trozos=['emissivemap_fragment','aomap_fragment','opaque_fragment'].map(n=>`#include <${n}>`)
const armado=()=>({uniforms:{},vertexShader:'',fragmentShader:'void main(){\n'+trozos.join('\n')+'\n}'})
const sonda={value:null,ojo:{value:new T.Vector4()}}
const llaves=s=>[...s].reduce((n,c)=>n+(c==='{')-(c==='}'),0)
for(const clave of ['road','puente','paving','losa93a']){
 const s=armado();mojar(s,clave,sonda)
 for(const t of trozos)assert.equal(s.fragmentShader.split(t).length,2,t+' debe seguir una sola vez')
 assert.equal(llaves(s.fragmentShader),0,'Llaves sin cerrar en '+clave)
 assert.ok(!/undefined|NaN/.test(s.fragmentShader))
 assert.ok(s.fragmentShader.includes('if(aguaPiso>0.)'),'En seco se salta todo')
 assert.equal(s.uniforms.aguaPiso,clima)
 assert.equal(s.uniforms.calleViva,sonda)
}
// Los suelos de setup() se envuelven una vez; los que nacen después se mojan con lo que devuelve. Sin reflejos, en lo económico.
const mats={sonda,road:{onBeforeCompile(){}}}
const despues=mojarSuelos(mats,true)
assert.equal(despues('brick'),null,'Una pared no se moja')
for(const correr of [s=>mats.road.onBeforeCompile(s),despues('losa93a')]){
 const s=armado();correr(s)
 assert.ok(s.uniforms.cieloAgua&&!s.uniforms.calleViva,'Lo económico no lee espejos')
 assert.ok(!/textureLod\((calleViva|espejoAgua)/.test(s.fragmentShader))
}

// --- El espejo acostado ---
R.espejos=26
const camara=new T.PerspectiveCamera(60,16/9,.1,1000);camara.position.set(30,12,-8)
const renderer={domElement:{width:1600,height:900}}
const falda=(x,z)=>10+.03*x-.02*z,pintadas=[]
const pintar=(normal,constante,destino,matriz,tipo)=>pintadas.push({normal:normal.clone(),constante,destino,tipo})
const espejo=espejoDeCalle(T,camara,renderer,T.HalfFloatType,falda)
clima.value=0
assert.equal(espejo.actualizar(pintar),false)
assert.equal(pintadas.length,0,'En seco no se pinta')
clima.value=1
camara.position.y=falda(30,-8)+2
assert.equal(espejo.actualizar(pintar),true)
{
 const {normal,constante,destino,tipo}=pintadas[0],p=camara.position
 const distancia=(x,y,z)=>normal.x*x+normal.y*y+normal.z*z+constante
 for(const [x,z] of [[30,-8],[42,-8],[30,10]])assert.ok(Math.abs(distancia(x,falda(x,z),z))<1e-6,'El plano sigue la pendiente de la cuadra')
 assert.ok(distancia(p.x,p.y,p.z)>1.9)
 assert.equal(tipo,'piso','El suelo no sale en su propio espejo')
 assert.ok(destino.width<=800&&destino.height<=450,'Medio lienzo como mucho')
 assert.equal(destino.width/destino.height,16/9)
}
// Sobre un puente el plano sube con el tablero y queda horizontal.
charcos.piso=6;camara.position.y+=6
assert.equal(espejo.actualizar(pintar),true)
assert.equal(pintadas[1].normal.y,1)
assert.ok(Math.abs(-pintadas[1].constante-falda(30,-8)-6)<1e-6)
assert.equal(pintadas[1].destino,pintadas[0].destino,'El mismo destino en cada cuadro')
charcos.piso=0
// Desde el aire basta el cubo, y con menos calidad también.
camara.position.y=falda(30,-8)+60
assert.equal(espejo.actualizar(pintar),false)
camara.position.y=falda(30,-8)+2
R.espejos=4
assert.equal(espejo.actualizar(pintar),false)
R.espejos=26
// Al escampar se devuelve la memoria.
let libre=0;pintadas[0].destino.addEventListener('dispose',()=>libre++)
clima.value=0
espejo.actualizar(pintar)
assert.equal(libre,1)
assert.equal(pintadas.length,2)
console.log('Calle mojada: luz, sombreador y espejo correctos')
