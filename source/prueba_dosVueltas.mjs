// node source/prueba_dosVueltas.mjs
// Las mallas transparentes de dos caras se siguen dibujando en dos vueltas, con el mismo estado y las mismas
// normales que Three, pero con un solo programa y sin rehacer la clave del material en cada dibujo (dosVueltas.js).
import assert from 'node:assert/strict'
import * as T from '../dist/three.module.min.js'
import {dosVueltas} from '../dist/dosVueltas.js'

// Una tarjeta gráfica de mentira: anota cada dibujo con lo que tenía puesto.
function tarjeta(){
 const G=globalThis.WebGL2RenderingContext??class{},nombres={VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,FRONT_AND_BACK:1032,BACK:1029,FRONT:1028,CW:2304,CCW:2305,CULL_FACE:2884,ACTIVE_UNIFORMS:35718,ACTIVE_ATTRIBUTES:35721,
  FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC3:35665,LINK_STATUS:35714,COMPILE_STATUS:35713,VERSION:7938,SHADING_LANGUAGE_VERSION:35724,SCISSOR_BOX:3088,VIEWPORT:2978,MAX_TEXTURE_IMAGE_UNITS:34930,TRIANGLES:4}
 const puesto={frente:'CCW',corte:false,programa:null,normal:null},dibujos=[],programas=[]
 const uniformes=[['normalMatrix',35675],['modelViewMatrix',35676],['projectionMatrix',35676]]
 const propio={
  canvas:{width:4,height:4,addEventListener(){},removeEventListener(){},style:{},getContext:()=>gl},
  getContextAttributes:()=>({alpha:true}),isContextLost:()=>false,getExtension:()=>null,getSupportedExtensions:()=>[],
  getShaderPrecisionFormat:()=>({precision:23,rangeMin:127,rangeMax:127}),
  getParameter:p=>p===7938?'WebGL 2.0':p===35724?'WebGL GLSL ES 3.00':p===3088||p===2978?[0,0,4,4]:16,
  createShader:tipo=>({tipo}),shaderSource(s,t){s.texto=t},attachShader(p,s){p[s.tipo===35633?'v':'f']=s.texto},
  createProgram(){const p={id:programas.length};programas.push(p);return p},
  getProgramParameter:(p,q)=>q===35718?uniformes.length:q===35721?1:true,getShaderParameter:()=>true,
  getProgramInfoLog:()=>'',getShaderInfoLog:()=>'',
  getActiveUniform:(p,i)=>({name:uniformes[i][0],type:uniformes[i][1],size:1}),getUniformLocation:(p,n)=>({p,n}),
  getActiveAttrib:()=>({name:'position',type:35665,size:1}),getAttribLocation:()=>0,
  useProgram(p){puesto.programa=p},frontFace(f){puesto.frente=f===2304?'CW':'CCW'},
  enable(c){if(c===2884)puesto.corte=true},disable(c){if(c===2884)puesto.corte=false},
  uniformMatrix3fv(u,t,d){u.p.normal=[...d]},
  drawArrays(){dibuja()},drawElements(){dibuja()}
 }
 function dibuja(){
  const p=puesto.programa,voltea=/#define FLIP_SIDED/.test(p.v)
  dibujos.push({frente:puesto.frente,corte:puesto.corte,dos:/#define DOUBLE_SIDED/.test(p.f),programa:p.id,
   // Lo que el vértice obtiene al multiplicar por la matriz y, si toca, cambiar el signo.
   normal:p.normal.map(x=>voltea?-x:x).map(x=>x+0)})
 }
 const gl=new Proxy(propio,{get:(o,k)=>k in o?o[k]:k in nombres?nombres[k]:/^[A-Z0-9_]+$/.test(String(k))?String(k):String(k).startsWith('create')?()=>({}):()=>undefined})
 return {gl,dibujos,programas}
}
globalThis.WebGL2RenderingContext??=class{}
function escena(){
 const sala=new T.Scene(),geo=new T.BoxGeometry(1,2,3),m=new T.MeshLambertMaterial({transparent:true,side:T.DoubleSide,opacity:.5})
 const a=new T.Mesh(geo,m),b=new T.Mesh(geo,m),c=new T.Mesh(geo,m.clone())
 a.position.set(0,0,-9);a.rotation.y=.4;b.position.set(1,0,-12);b.rotation.x=.7
 // Una malla espejada invierte qué cara mira al frente.
 b.scale.x=-1;c.position.set(-2,0,-15);c.rotation.z=1.1
 const solida=new T.Mesh(geo,new T.MeshLambertMaterial()),fuera=new T.Mesh(geo,new T.MeshLambertMaterial({transparent:true,side:T.BackSide,flatShading:true}))
 const una=new T.Mesh(geo,new T.MeshLambertMaterial({transparent:true,side:T.DoubleSide,forceSinglePass:true}))
 solida.position.z=-7;fuera.position.z=-20;una.position.z=-25
 sala.add(a,b,c,solida,fuera,una,new T.HemisphereLight())
 return {sala,m,c}
}
function correr(nuestro,{adelantar=false}={}){
 const t=tarjeta(),r=new T.WebGLRenderer({canvas:t.gl.canvas,context:t.gl}),{sala,m,c}=escena(),cam=new T.PerspectiveCamera(60,1,.1,100)
 r.debug.checkShaderErrors=false
 if(nuestro)dosVueltas(r,T)
 if(adelantar)r.compile(sala,cam)
 const cuadros=[],versiones=[]
 for(let i=0;i<4;i++){t.dibujos.length=0;const v=m.version;r.render(sala,cam);cuadros.push(t.dibujos.map(d=>({...d})));versiones.push(m.version-v)}
 assert.equal(m.side,T.DoubleSide,'el material conserva sus dos caras');assert.equal(c.material.side,T.DoubleSide)
 return {cuadros,versiones,programas:t.programas.length}
}
const sinPrograma=cs=>cs.map(c=>c.map(({programa,...d})=>d))
const antes=correr(false)
assert.equal(antes.cuadros[0].length,9,'tres mallas en dos vueltas y tres en una')
assert.ok(antes.versiones.every(v=>v>=2),'Three marca el material como nuevo en cada cuadro')
for(const adelantar of [false,true]){
 const ahora=correr(true,{adelantar})
 assert.deepEqual(sinPrograma(ahora.cuadros),sinPrograma(antes.cuadros),'mismos dibujos, mismo orden, mismas caras y mismas normales')
 assert.deepEqual(ahora.versiones.slice(1),[0,0,0],'el material ya no se marca como nuevo')
 const usados=c=>new Set(c.map(d=>d.programa)).size
 assert.equal(usados(ahora.cuadros[3]),usados(antes.cuadros[3])-1,'un programa menos por cuadro')
 if(adelantar)assert.equal(ahora.programas,antes.programas-1,'ni siquiera se compila')
}
// Una copia hecha después de marcar sigue con sus dos vueltas.
{
 const t=tarjeta(),r=new T.WebGLRenderer({canvas:t.gl.canvas,context:t.gl});r.debug.checkShaderErrors=false;dosVueltas(r,T)
 const {sala,m}=escena(),cam=new T.PerspectiveCamera(60,1,.1,100);r.render(sala,cam)
 const copia=new T.Mesh(new T.BoxGeometry(),m.clone()),otra=new T.Scene();copia.position.z=-5;otra.add(copia,new T.HemisphereLight())
 t.dibujos.length=0;r.render(otra,cam)
 assert.deepEqual(t.dibujos.map(d=>d.frente),['CW','CCW'])
 // Si un dibujo se aplaza con una excepción, nada queda volteado.
 const lado=copia.material.side,dibujar=t.gl.drawElements
 Object.defineProperty(r,'state',{value:r.state})
 const normal=copia.normalMatrix.toArray()
 copia.geometry=new Proxy(copia.geometry,{get(g,k){if(k==='index')throw Error('aplazada');const v=g[k];return typeof v==='function'?v.bind(g):v}})
 assert.throws(()=>r.render(otra,cam),/aplazada/)
 assert.equal(copia.material.side,lado);assert.deepEqual(copia.normalMatrix.toArray(),normal)
}
console.log('Dos vueltas: mismos dibujos, caras y normales que Three, con un programa y sin rehacer el material.')
