// node source/prueba_three_parchado.mjs
// El Three del juego (source/parchar_three.mjs) y el del paquete dibujan la misma escena sobre una tarjeta simulada. Cada dibujo
// tiene que leer exactamente lo mismo: programa, uniforms, texturas, vértices, índices y estados. Sólo cambia cuántas llamadas hacen.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {tarjeta} from './tarjeta_simulada.mjs'
import {parchar,original,destino} from './parchar_three.mjs'
import {sinOpcionesRepetidas} from '../dist/opcionesTextura.js'
assert.equal(readFileSync(destino,'utf8'),parchar(readFileSync(original,'utf8')),'dist/three.module.min.js no salió de parchar_three.mjs')
globalThis.WebGL2RenderingContext??=class{}
const avisos=console.warn;console.warn=()=>{}
const azarDe=s=>()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296
function jugar(T,semilla,cuadros,{perder=true,detalle=false,unidades=96}={}){
 const az=azarDe(semilla),t=tarjeta({detalle,unidades}),detalles=[],r=new T.WebGLRenderer({canvas:t.lienzo,context:t.gl}),salida=[]
 if(T===nuestro)sinOpcionesRepetidas(t.gl,t.lienzo)
 r.debug.checkShaderErrors=false;r.shadowMap.enabled=true;r.setSize(64,64,false)
 const sala=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.1,300),espejo=new T.PerspectiveCamera(50,1,.1,300)
 sala.fog=new T.FogExp2(0x889999,.01)
 const sol=new T.DirectionalLight(0xffffff,2);sol.castShadow=true;sol.position.set(9,20,7);sol.shadow.mapSize.set(64,64)
 sala.add(sol,sol.target,new T.HemisphereLight(0xaaccff,0x554433,1),new T.AmbientLight(0x222222))
 const foto=(n=4,f=T.RGBAFormat)=>{const x=new T.DataTexture(new Uint8Array(n*n*4).map(()=>az()*255),n,n,f);x.needsUpdate=true;return x}
 const comunes={hora:{value:0},viento:{value:new T.Vector2()},giros:{value:[new T.Matrix4(),new T.Matrix4()]},planos:{value:[new T.Vector4(),new T.Vector4(0,1,0,2),new T.Vector4()]},pesos:{value:[.1,.7,1]},puntos:{value:[new T.Vector3(),new T.Vector3(1,2,3)]},ruido:{value:foto(8)},vacia:{value:null}}
 const mats=[]
 for(let i=0;i<14;i++){
  const M=[T.MeshLambertMaterial,T.MeshStandardMaterial,T.MeshPhongMaterial,T.MeshBasicMaterial][i%4],m=new M({color:az()*0xffffff,side:[T.FrontSide,T.DoubleSide,T.BackSide][i%3],transparent:i%5===4,opacity:i%5===4?.5:1,map:i%2?foto():null,vertexColors:i%3===0})
  if(i%3===1){m.onBeforeCompile=s=>{Object.assign(s.uniforms,comunes);s.uniforms.propio={value:i}
   s.fragmentShader='uniform float hora,propio;uniform vec2 viento;uniform mat4 giros[2];uniform vec4 planos[3];uniform float pesos[3];uniform vec3 puntos[2];uniform sampler2D ruido,vacia;\n'+s.fragmentShader};m.customProgramCacheKey=()=>'con'+(i%6)}
  if(i%4===2){m.polygonOffset=true;m.polygonOffsetFactor=-i}
  mats.push(m)
 }
 const geo=(n,intercalada)=>{
  const g=new T.BufferGeometry(),p=new Float32Array(n*9).map(()=>az()*4-2)
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*6).map(()=>az()),2))
  if(intercalada)g.setAttribute('color',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Uint16Array(n*12).map(()=>az()*65535),4),3,0,true))
  else g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*9).map(()=>az()),3))
  g.setIndex(new T.BufferAttribute(new Uint16Array(n*3).map((_,i)=>i),1));g.computeVertexNormals();return g
 }
 const poner=(o,padre=sala)=>{o.position.set(az()*30-15,az()*8-4,-az()*40);o.castShadow=az()<.6;o.receiveShadow=az()<.6;padre.add(o);return o}
 const geos=Array.from({length:12},(_,i)=>geo(3+(az()*12|0),i%2===0)),mallas=[]
 for(let i=0;i<46;i++)mallas.push(poner(new T.Mesh(geos[az()*geos.length|0],mats[az()*mats.length|0])))
 // Un recorte comparte los atributos con su malla y cambia el índice, como encuadre.js.
 const parcial=new T.BufferGeometry();parcial.attributes=geos[0].attributes;parcial.boundingSphere=null;parcial.setIndex(new T.BufferAttribute(new Uint16Array(geos[0].index.count),1).setUsage(T.DynamicDrawUsage))
 const muchas=poner(new T.InstancedMesh(geos[1],mats[1],9));for(let i=0;i<9;i++)muchas.setMatrixAt(i,new T.Matrix4().makeTranslation(i,0,0));muchas.setColorAt(0,new T.Color(1,0,0));muchas.frustumCulled=false
 const solas=poner(new T.InstancedMesh(geos[1],mats[4],3));solas.frustumCulled=false;for(let i=0;i<3;i++)solas.setMatrixAt(i,new T.Matrix4().makeTranslation(0,i,0))
 const lote=new T.BatchedMesh(8,400,400,mats[0]);for(const g of [geo(5,false),geo(7,false),geo(9,false)]){const k=lote.addGeometry(g);lote.setMatrixAt(lote.addInstance(k),new T.Matrix4().makeTranslation(az()*5,0,-5))}poner(lote);lote.frustumCulled=false
 const gente=[];for(let i=0;i<4;i++){
  const g=geo(8,false),n=g.attributes.position.count;g.setAttribute('skinIndex',new T.BufferAttribute(new Uint16Array(n*4).map(()=>az()*3),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Float32Array(n*4).fill(.25),4))
  const huesos=[new T.Bone(),new T.Bone(),new T.Bone()];huesos[0].add(huesos[1]);huesos[1].add(huesos[2]);const s=new T.SkinnedMesh(g,mats[i<3?8:9]);s.add(huesos[0]);s.bind(new T.Skeleton(huesos));s.frustumCulled=false;gente.push(poner(s))}
 const forma=geo(6,false);forma.morphAttributes.position=[new T.BufferAttribute(new Float32Array(forma.attributes.position.count*3).fill(.3),3)];const cara=poner(new T.Mesh(forma,mats[3]));cara.morphTargetInfluences=[.2]
 const cubo=new T.WebGLCubeRenderTarget(16),seis=new T.CubeCamera(.1,100,cubo),destino=new T.WebGLRenderTarget(32,32,{samples:2}),reflejo=new T.Mesh(geos[3],new T.MeshBasicMaterial({map:destino.texture}));poner(reflejo)
 const brillante=poner(new T.Mesh(geos[4],new T.MeshLambertMaterial({envMap:cubo.texture})))
 for(let c=0;c<cuadros;c++){
  comunes.hora.value=c/7;if(c%3===0)comunes.viento.value.set(Math.sin(c),0);if(c%4===0){comunes.giros.value[c%2].makeRotationY(c);comunes.planos.value[c%3].x=c;comunes.pesos.value[1]=c;comunes.puntos.value[0].z=c}
  if(c===9)comunes.vacia.value=foto(2);if(c===20)comunes.vacia.value=null
  cam.position.set(Math.sin(c/9)*6,1,8);cam.rotation.y=Math.sin(c/5)*.6;cam.updateMatrixWorld();espejo.position.set(4,2,c%7);espejo.rotation.y=2;espejo.updateMatrixWorld()
  for(const s of gente)s.skeleton.bones[1].rotation.x=Math.sin(c/3)
  cara.morphTargetInfluences[0]=c%5/5
  // Un atributo que cambia, otro que se reemplaza, otro que aparece y otro que se va.
  const g=geos[c%geos.length];if(c%2){g.attributes.position.array[c%9]+=.1;g.attributes.position.needsUpdate=true}
  if(c%6===5){const q=g.attributes.uv;g.setAttribute('uv',new T.BufferAttribute(new Float32Array(q.array.length).map(()=>az()),2))}
  if(c%8===3&&g.attributes.color?.isInterleavedBufferAttribute){g.attributes.color.data.array[0]^=77;g.attributes.color.data.needsUpdate=true}
  if(c%8===6&&g.attributes.color?.isInterleavedBufferAttribute)g.attributes.color.data=new T.InterleavedBuffer(new Uint16Array(g.attributes.color.data.array.length).map(()=>az()*65535),4)
  if(c%10===4)g.deleteAttribute('color');if(c%10===8&&!g.attributes.color)g.setAttribute('color',new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(.4),3))
  // Otro índice para los mismos vértices.
  if(c%9===7){const i=g.index.array;g.setIndex(new T.BufferAttribute(Uint16Array.from(i,(_,j)=>i[(j+3)%i.length]),1))}
  if(c%5===2){const m=mallas[az()*mallas.length|0];m.material=mats[az()*mats.length|0]}
  if(c%7===6){const m=mallas[az()*mallas.length|0];m.visible=!m.visible}
  // El recorte entra y sale con otro índice cada vez.
  const m0=mallas.find(m=>m.geometry===geos[0]);if(m0&&c%3){const i=parcial.index,k=3*(1+c%3);for(let j=0;j<k;j++)i.array[j]=geos[0].index.array[(j+3*c)%geos[0].index.count];i.clearUpdateRanges();i.addUpdateRange(0,k);i.needsUpdate=true;parcial.setDrawRange(0,k);parcial.boundingSphere=geos[0].boundingSphere;m0.geometry=parcial}
  // Una geometría se borra y otra ocupa su lugar; sus atributos pueden seguir vivos en otra.
  if(c%11===10){const k=5+(az()*6|0),vieja=geos[k],nueva=geo(4+(az()*9|0),az()<.5);if(az()<.5)nueva.setAttribute('uv2',vieja.attributes.position);for(const m of mallas)if(m.geometry===vieja)m.geometry=nueva;vieja.dispose();geos[k]=nueva}
  if(c%13===12){const k=az()*mats.length|0;mats[k].needsUpdate=true;if(az()<.4)mats[k].dispose()}
  if(c%17===16&&mats[1].map){mats[1].map.dispose();mats[1].map=foto()}
  muchas.setMatrixAt(c%9,new T.Matrix4().makeTranslation(c%9,Math.sin(c),0));muchas.instanceMatrix.needsUpdate=true
  if(perder&&c===Math.floor(cuadros*.6)){t.perder();continue}
  if(perder&&c===Math.floor(cuadros*.6)+2)t.volver()
  if(perder&&c>Math.floor(cuadros*.6)&&c<Math.floor(cuadros*.6)+2)continue
  t.dibujos.length=t.detalles.length=0
  reflejo.visible=brillante.visible=false
  seis.position.copy(cam.position);if(c%2===0)seis.update(r,sala)
  r.setRenderTarget(destino);r.render(sala,espejo);r.setRenderTarget(null)
  reflejo.visible=brillante.visible=true
  r.render(sala,cam);if(c%4===1)r.render(sala,cam)
  if(m0)m0.geometry=geos[0]
  salida.push(t.dibujos.slice());detalles.push(t.detalles.slice())
 }
 return {salida,detalles,cuenta:t.cuenta}
}
const [de,nuestro]=await Promise.all([import(original),import(destino)])
// Dónde está la diferencia: repetir guardando cada dato de cada dibujo.
function contar(semilla,i,k,unidades){
 const [a,b]=[de,nuestro].map(T=>jugar(T,semilla,90,{detalle:true,unidades}).detalles[i][k]),otros=Object.keys({...a,...b}).filter(n=>a[n]!==b[n]).map(n=>`${n}: ${a[n]} → ${b[n]}`)
 assert.fail(`semilla ${semilla}, cuadro ${i}, dibujo ${k}: ${otros.join(' · ').slice(0,900)}`)
}
let dibujos=0,antes=0,ahora=0;const quita={}
// Con unidades de sobra, con las de un Galaxy S22, con las que garantiza WebGL2 y con tan pocas que se reparten como siempre.
for(const [semilla,unidades] of [[3,96],[11,48],[29,32],[7,28]]){
 const a=jugar(de,semilla,90,{unidades}),b=jugar(nuestro,semilla,90,{unidades})
 for(let i=0;i<a.salida.length;i++){assert.equal(b.salida[i].length,a.salida[i].length,`semilla ${semilla}, cuadro ${i}: otra cantidad de dibujos`);const k=a.salida[i].findIndex((h,j)=>h!==b.salida[i][j]);if(k>=0)contar(semilla,i,k,unidades);dibujos+=a.salida[i].length}
 for(const k of new Set([...Object.keys(a.cuenta),...Object.keys(b.cuenta)])){const x=a.cuenta[k]??0,y=b.cuenta[k]??0;antes+=x;ahora+=y;if(x!==y)quita[k]=(quita[k]??0)+x-y}
}
// Si una versión olvidara subir o enlazar algo, la tarjeta lo tiene que notar.
{
 const t=tarjeta(),r=new de.WebGLRenderer({canvas:t.lienzo,context:t.gl});r.debug.checkShaderErrors=false
 const m=new de.Mesh(new de.BoxGeometry(),new de.MeshBasicMaterial()),s=new de.Scene(),c=new de.PerspectiveCamera();s.add(m);m.position.z=-5;r.render(s,c);const h=t.dibujos.at(-1)
 m.geometry.attributes.position.array[0]+=1;r.render(s,c);assert.equal(t.dibujos.at(-1),h);m.geometry.attributes.position.needsUpdate=true;r.render(s,c);assert.notEqual(t.dibujos.at(-1),h)
 const h2=t.dibujos.at(-1);m.material.color.set(0x123456);r.render(s,c);assert.notEqual(t.dibujos.at(-1),h2)
}
// Sin perder los gráficos, también se borra lo mismo: nada queda ocupando memoria de la tarjeta.
{
 const [a,b]=[de,nuestro].map(T=>jugar(T,5,140,{perder:false}));assert.deepEqual(b.salida,a.salida)
 for(const k of ['createBuffer','deleteBuffer','createTexture','deleteTexture','createVertexArray','deleteVertexArray','createProgram','deleteProgram','texStorage2D','bufferData','bufferSubData','texSubImage2D'])assert.equal(b.cuenta[k],a.cuenta[k],k)
}
// Tras perder y recuperar los gráficos, el renderizador de antes sigue oyendo cuándo se suelta cada cosa. Lo del nuevo se borra igual
// que en el paquete, y una textura que cambia de tamaño estrena memoria: con la vieja, más chica, la imagen no cabe.
{
 const tras=T=>{
  const t=tarjeta(),r=new T.WebGLRenderer({canvas:t.lienzo,context:t.gl}),s=new T.Scene(),c=new T.PerspectiveCamera(),foto=n=>({data:new Uint8Array(n*n*4),width:n,height:n}),mapa=new T.DataTexture(foto(4).data,4,4),destino=new T.WebGLRenderTarget(8,8,{samples:2})
  const m=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({map:mapa})),borrados=[],reservas=[];r.debug.checkShaderErrors=false;s.add(m);m.position.z=-5;mapa.needsUpdate=true
  const pintar=()=>{r.setRenderTarget(destino);r.render(s,c);r.setRenderTarget(null);r.render(s,c)}
  pintar();t.perder();t.volver();pintar()
  const nuevo=t.gl.createBuffer().gen;for(const k of ['Texture','Buffer','VertexArray']){const de=t.gl['delete'+k];t.gl['delete'+k]=o=>{if(o?.gen===nuevo)borrados.push(k);return de(o)}}
  const guardar=t.gl.texStorage2D;t.gl.texStorage2D=(...a)=>{reservas.push(a.slice(3));return guardar(...a)}
  mapa.dispose();mapa.image=foto(9);mapa.needsUpdate=true;r.render(s,c);assert.deepEqual(borrados,['Texture'],'la textura chica se borra');assert.deepEqual(reservas,[[9,9]],'la grande reserva lo suyo')
  destino.dispose();mapa.dispose();m.geometry.dispose();m.material.dispose()
  return {borrados:borrados.sort(),reservas,memoria:{...r.info.memory}}
 }
 const a=tras(de);assert.ok(a.borrados.length>5);assert.deepEqual(tras(nuestro),a)
}
// Una malla con `tramosVista` (encuadre.js) dibuja sólo esos pedazos de su índice, en una llamada; sin él, entera.
{
 const T=nuestro,t=tarjeta(),r=new T.WebGLRenderer({canvas:t.lienzo,context:t.gl}),s=new T.Scene(),c=new T.PerspectiveCamera(),m=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());r.debug.checkShaderErrors=false;s.add(m);m.position.z=-5
 r.render(s,c);assert.equal(t.cuenta.drawElements,1);assert.equal(t.cuenta.multiDraw,undefined)
 m.tramosVista={inicios:Int32Array.of(0,24,0),cuentas:Int32Array.of(6,9,99),n:2};r.render(s,c);assert.equal(t.cuenta.drawElements,1);assert.equal(t.cuenta.multiDraw,1);assert.equal(r.info.render.triangles,5)
 m.tramosVista=null;r.render(s,c);assert.equal(t.cuenta.drawElements,2);assert.equal(t.cuenta.multiDraw,1)
}
// Un programa ya consultado no retiene sus sombreadores. Desprender uno ya borrado es un error en el navegador: va antes.
{
 const T=nuestro,t=tarjeta(),r=new T.WebGLRenderer({canvas:t.lienzo,context:t.gl}),s=new T.Scene(),c=new T.PerspectiveCamera(),m=new T.Mesh(new T.BoxGeometry(),new T.MeshPhongMaterial()),orden=[];r.debug.checkShaderErrors=false;s.add(m);m.position.z=-5
 for(const k of ['detachShader','deleteShader'])t.gl[k]=(...a)=>orden.push([k,a.at(-1)])
 r.compile(s,c);const [p]=r.info.programs,dos=[p.vertexShader,p.fragmentShader];assert.ok(dos[0]&&dos[1]);assert.equal(orden.length,0)
 p.getUniforms();assert.deepEqual(orden.map(x=>x[0]),['detachShader','detachShader','deleteShader','deleteShader']);for(const i of [0,1,2,3])assert.equal(orden[i][1],dos[i%2])
 assert.equal(p.vertexShader,null);assert.equal(p.fragmentShader,null)
 r.render(s,c);assert.equal(orden.length,4);assert.equal(t.cuenta.drawElements,1)
}
console.warn=avisos
assert.ok(quita.pixelStorei>0)
console.log(`Three parchado: ${dibujos} dibujos iguales; ${antes} llamadas → ${ahora}`,quita)
