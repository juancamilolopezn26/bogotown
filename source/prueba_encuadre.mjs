// node source/prueba_encuadre.mjs
// Prueba independiente en coordenadas homogéneas de WebGL. Un triángulo
// omitido debe tener los tres vértices fuera del mismo plano de recorte.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from '../dist/three.module.min.js'
import {encuadre,desglosar,desglosarTramos} from '../dist/encuadre.js'
import {montarThree,descomprimir} from '../dist/chico.js'
import {construir} from '../dist/geometria.js'

const [f,m,c]=await Promise.all(['-1_-2','balcony93-m','balcony93-c'].map(async nombre=>
 descomprimir(await readFile(new URL('../dist/calle/'+nombre+'.bin',import.meta.url)))))
const h=new T.Vector4()
function mascara(p,i,modelo,vista,proyeccion){
 h.set(p.getX(i),p.getY(i),p.getZ(i),1).applyMatrix4(modelo).applyMatrix4(vista).applyMatrix4(proyeccion)
 const {x,y,z,w}=h
 return (x < -w) | (x > w)<<1 | (y < -w)<<2 | (y > w)<<3 | (z < -w)<<4 | (z > w)<<5
}
// Tramos alternados, un último bloque incompleto y una cara que atraviesa la
// pantalla aunque ninguna de sus esquinas esté dentro del campo visual.
function calle(Tipo){
 const pts=[],idx=[]
 for(let j=0;j<19*72+7;j++){
  const base=pts.length/3,b=Math.floor(j/72),t=(j%72)/12
  const x=(b*7%19-9)*5,y=t,z=b%5-12
  if(j===144)pts.push(-60,-1,-10,60,-1,-10,0,70,-10)
  else pts.push(x,y,z,x+.8,y,z,x,y+.8,z)
  idx.push(base,base+1,base+2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 g.setIndex(new T.BufferAttribute(new Tipo(idx),1))
 g.computeBoundingSphere()
 return new T.Mesh(g,new T.MeshBasicMaterial())
}
for(const [movil,escritorio] of [[false,false],[true,false],[false,true]]){
 const trabajos=[]
 if(escritorio)globalThis.requestIdleCallback=f=>trabajos.push(f)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(83,.46,.085,17000)
 const fijo=calle(Uint16Array)
 fijo.userData.calleFija=true
 fijo.castShadow=true
 scene.add(fijo)
 const corte=encuadre(T,scene,cam,movil,escritorio)
 const grupo=new T.Group(),cartel=calle(Uint32Array)
 grupo.position.set(-9,1,-7)
 grupo.rotation.y=.7
 cartel.scale.set(.83,1,1.23)
 cartel.position.set(5,.8,-6)
 grupo.add(cartel)
 grupo.userData.calleFija=true
 scene.add(grupo)
 const quitar=montarThree(T,scene,null)(f[0],2,construir(f[0],m,c))
 scene.updateMatrixWorld(true)
 const objetos=[fijo,cartel,...scene.children.at(-1).children]
 const originales=objetos.map(o=>({o,g:o.geometry,i:o.geometry.index.array.slice(),r:{...o.geometry.drawRange}}))
 const parciales=new Set(),subidas=new Map()
 let vistas=0,antes=0,omitidos=0,sombras=0
 function evaluar(sol,luz=null){
  cam.updateMatrixWorld()
  const previas=objetos.map(o=>o.visible)
  vistas++
  try{
   corte.excluir(sol,luz)
   for(const {o,g,i} of originales){
    const actual=o.geometry
    if(sol&&o.castShadow){if(!luz)assert.ok(o.visible&&actual===g);sombras++}
    const indices=actual.index.array,cuenta=o.visible?Math.min(actual.drawRange.count,indices.length):0
    assert.equal(actual.drawRange.start,0)
    assert.equal(cuenta%3,0)
    if(g!==actual){
     assert.ok((movil||escritorio)&&cuenta>0&&cuenta<i.length)
     assert.equal(actual.attributes,g.attributes)
     assert.equal(indices.constructor,i.constructor)
     for(const {start,count} of actual.index.updateRanges){
      assert.equal((start*indices.BYTES_PER_ELEMENT)%4,0)
      assert.equal((count*indices.BYTES_PER_ELEMENT)%4,0)
      assert.ok(start+count<=indices.length)
     }
     parciales.add(actual)
     // Simular la carga parcial que hace WebGL, omitiendo uno de cada
     // tres envíos para dejar un rango pendiente durante el siguiente giro.
     if(vistas%3){
      const atributo=actual.index
      let gpu=subidas.get(atributo)
      if(!gpu){gpu=indices.slice();subidas.set(atributo,gpu)}
      else for(const {start,count} of atributo.updateRanges)
       gpu.set(indices.subarray(start,start+count),start)
      atributo.clearUpdateRanges()
      assert.deepEqual(gpu.subarray(0,cuenta),indices.subarray(0,cuenta))
     }
    }
    antes+=i.length/3
    if(cuenta===i.length){assert.equal(g,actual);continue}
    const p=g.attributes.position,fuera=new Uint8Array(p.count)
    for(let k=0;k<p.count;k++)fuera[k]=mascara(p,k,o.matrixWorld,cam.matrixWorldInverse,cam.projectionMatrix)
    let cursor=0
    for(let j=0;j<i.length;j+=3){
     if(cursor<cuenta&&i[j]===indices[cursor]&&i[j+1]===indices[cursor+1]&&i[j+2]===indices[cursor+2]){
      cursor+=3;continue
     }
     if(luz&&o.castShadow){
      const a=mascara(p,i[j],o.matrixWorld,luz.matrixWorldInverse,luz.projectionMatrix)
      const b=mascara(p,i[j+1],o.matrixWorld,luz.matrixWorldInverse,luz.projectionMatrix)
      const c=mascara(p,i[j+2],o.matrixWorld,luz.matrixWorldInverse,luz.projectionMatrix)
      assert.ok(a&b&c,'Se perdió un triángulo visible desde el sol')
     }
     omitidos++
     if(!(fuera[i[j]]&fuera[i[j+1]]&fuera[i[j+2]]))assert.fail('Triángulo potencialmente visible '+j/3+' en la toma '+vistas)
    }
    assert.equal(cursor,cuenta,'No se conservó el orden de los índices')
   }
  }finally{corte.restaurar()}
  // Los reflejos del cuadro siguiente deben encontrar la malla completa.
  for(const {o,g,r} of originales){assert.equal(o.geometry,g);assert.deepEqual(g.drawRange,r)}
  assert.deepEqual(objetos.map(o=>o.visible),previas)
 }
 for(let j=0;j<24;j++){
  cam.position.set(-5+j%5,1.75,j<12?-143+j:0)
  cam.rotation.set(.1*Math.sin(j),j*Math.PI/6,0,'YXZ')
  cam.aspect=j%2?956/440:440/956
  cam.fov=j%2?71:83
  cam.updateProjectionMatrix()
  evaluar(false)
  if(escritorio){
   while(trabajos.length)trabajos.shift()({timeRemaining:()=>3})
   evaluar(false)
  }
  const versiones=[...parciales].map(g=>g.index.version)
  evaluar(false)
  assert.deepEqual([...parciales].map(g=>g.index.version),versiones)
  evaluar(true)
  if(movil){
   const luz=new T.OrthographicCamera(-30,30,30,-30,2,238)
   luz.position.copy(cam.position).add(j%2?new T.Vector3(15,56,-102):new T.Vector3(-56,83,42))
   luz.lookAt(cam.position);luz.updateMatrixWorld()
   evaluar(true,luz)
  }
  evaluar(false)
 }
 assert.ok(omitidos>0&&omitidos<antes&&sombras>0)
 assert.equal(parciales.size>0,movil||escritorio)
 if(escritorio)delete globalThis.requestIdleCallback
 for(const {g,i} of originales)assert.deepEqual(g.index.array,i)
 let liberadas=0
 for(const g of parciales)g.addEventListener('dispose',()=>liberadas++)
 quitar();scene.remove(grupo,fijo);fijo.geometry.dispose();cartel.geometry.dispose()
 assert.equal(liberadas,parciales.size)
 console.log({movil,escritorio,vistas,antes,omitidos,sombras,liberadas})
 // Cambiar de orientación con el grupo oculto y mostrarlo con cámara fija.
 const caja=new T.Mesh(new T.BoxGeometry(2,2,2)),edificio=new T.Group()
 edificio.userData.calleFija=true
 caja.position.z=24;edificio.add(caja);scene.add(edificio);scene.updateMatrixWorld(true)
 cam.position.set(0,0,0);cam.rotation.set(0,0,0);cam.updateMatrixWorld()
 corte.excluir(false);assert.equal(caja.visible,false);corte.restaurar()
 edificio.visible=false
 cam.rotation.y=Math.PI;cam.updateMatrixWorld()
 corte.excluir(false);corte.restaurar();assert.equal(edificio.visible,false)
 edificio.visible=true
 corte.excluir(false);assert.equal(caja.visible,true,'El grupo reaparece en el nuevo encuadre');corte.restaurar()
}

// La distancia se aplica a toda la copa y se conserva la visibilidad de
// edificios a la misma distancia. Un giro de cámara no cambia el radio.
for(const movil of [true,false]){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.1,17000)
 const radio=movil?366:476
 const g=new T.Group()
 g.userData.calleFija=true
 const arbol=new T.Mesh(new T.BoxGeometry(12,15,10),new T.MeshBasicMaterial())
 arbol.geometry.translate(0,0,-radio-10)
 arbol.material.userData.radioArbol=radio
 const edificio=new T.Mesh(arbol.geometry,new T.MeshBasicMaterial())
 g.add(arbol,edificio);scene.add(g);scene.updateMatrixWorld()
 const corte=encuadre(T,scene,cam,movil,!movil)
 for(const [z,visible] of [[0,false],[-7,true],[-65,true],[0,false]]){
  cam.position.z=z;cam.updateMatrixWorld()
  corte.excluir(false)
  assert.equal(arbol.visible,visible)
  assert.ok(edificio.visible)
  corte.restaurar()
  assert.ok(arbol.visible)
 }
}

// En celular el índice recortado nace del tamaño de lo visible y crece: mismos triángulos y orden que el entero, también en lo que
// la GPU recibe por tramos, y siempre en la misma geometría.
{
 let azar=7;const r=()=>(azar=Math.imul(azar,48271)%2147483647,Math.abs(azar)/2147483647)
 const idx=[],pts=[]
 for(let j=0;j<400*72+13;j++){const b=Math.floor(j/72),x=(b%20-10)*9+r(),z=(Math.floor(b/20)-10)*9+r(),k=pts.length/3;pts.push(x,r()*5,z,x+1,r()*5,z,x,r()*5,z+1);idx.push(k,k+1,k+2)}
 const crear=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(new T.BufferAttribute(new Uint32Array(idx),1));return g}
 const hacer=justo=>{const pasos=desglosar(T,crear(),64,justo);let p;do p=pasos.next();while(!p.done);return p.value}
 const entero=hacer(false),justo=hacer(true),cam=new T.PerspectiveCamera(40,2,.1,300),f=new T.Frustum(),m=new T.Matrix4()
 const gpu=new Map(),subir=g=>{const i=g.index;let b=gpu.get(i);if(!b)gpu.set(i,b=i.array.slice());else for(const {start,count} of i.updateRanges)b.set(i.array.subarray(start,start+count),start);i.clearUpdateRanges();return b}
 const vistas=new Set();let indices=0,menor=1
 for(let k=0;k<600;k++){
  cam.fov=k%50<25?18:70;cam.updateProjectionMatrix();cam.position.set((r()-.5)*150,3,(r()-.5)*150);cam.rotation.y=r()*6.3;cam.updateMatrixWorld()
  f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const a=entero(f),b=justo(f)
  assert.equal(!a,!b);if(!a||a.index.count===idx.length&&a.drawRange.count===Infinity)continue
  assert.equal(a.drawRange.count,b.drawRange.count)
  // A veces pasan varias vistas antes de que Three suba el índice.
  if(k%3===0)continue
  const n=a.drawRange.count,A=subir(a),B=subir(b);for(let i=0;i<n;i++)if(A[i]!==B[i])assert.fail('vista '+k+' índice '+i)
  if(!vistas.has(b.index)){vistas.add(b.index);indices++}
  menor=Math.min(menor,b.index.array.length/a.index.array.length);assert.equal(b,justo(f))
 }
 assert.ok(indices>2&&menor<.5,'crece: '+indices+' índices, el menor '+menor)
}

// En celular se dibujan tramos del índice original en vez de armar otro. Quitando lo que queda fuera de la vista y del sol tienen que
// salir los mismos triángulos y en el mismo orden que con el índice recortado, y lo que sobra no puede tocar ninguno de los dos.
for(const Tipo of [Uint16Array,Uint32Array]){
 let azar=7;const r=()=>(azar=Math.imul(azar,48271)%2147483647,Math.abs(azar)/2147483647)
 const idx=[],pts=[],bloques=Tipo===Uint16Array?290:900
 for(let j=0;j<bloques*72+13;j++){const b=Math.floor(j/72),x=(b%20-10)*9+r(),z=(Math.floor(b/20)-10)*9+r(),k=pts.length/3;pts.push(x,r()*5,z,x+1,r()*5,z,x,r()*5,z+1);idx.push(k%65536,(k+1)%65536,(k+2)%65536)}
 const crear=()=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(new T.BufferAttribute(new Tipo(idx),1));return g}
 const hacer=(f,g)=>{const pasos=f(T,g);let p;do p=pasos.next();while(!p.done);return p.value}
 const g=crear(),h=crear(),entero=hacer(desglosar,h),tramos=hacer(desglosarTramos,g),cam=new T.PerspectiveCamera(40,2,.1,300),luz=new T.OrthographicCamera(-20,20,20,-20,1,90)
 const f=new T.Frustum(),s=new T.Frustum(),m=new T.Matrix4(),v=[new T.Vector3(),new T.Vector3(),new T.Vector3()],original=g.index.array.slice()
 g.index.array=new Tipo(0) // ya en la tarjeta, el arreglo se suelta
 const fuera=(k,vista)=>{for(let e=0;e<3;e++)v[e].fromArray(pts,3*original[k+e]);return vista.planes.some(p=>v.every(q=>p.distanceToPoint(q)<0))}
 let vistas=0,sobran=0,mas=0,enteras=0,nulas=0
 for(let k=0;k<500;k++){
  cam.fov=k%50<25?18:70;cam.updateProjectionMatrix();cam.position.set((r()-.5)*150,3,(r()-.5)*150);cam.rotation.y=r()*6.3;cam.updateMatrixWorld()
  f.setFromProjectionMatrix(m.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  let sol=null;if(k%3===0){luz.position.set(cam.position.x+20,40,cam.position.z);luz.lookAt(cam.position);luz.updateMatrixWorld();sol=s.setFromProjectionMatrix(m.multiplyMatrices(luz.projectionMatrix,luz.matrixWorldInverse))}
  const a=entero(f,sol),b=tramos(f,sol)
  assert.equal(!a,!b);if(!a){nulas++;continue}
  assert.equal(a===h,b===g);if(b===g){enteras++;continue}
  vistas++
  const esperado=a.index.array,total=a.drawRange.count;let j=0,anterior=-1
  for(let i=0;i<b.n;i++){
   const inicio=b.inicios[i]/Tipo.BYTES_PER_ELEMENT;assert.ok(Number.isInteger(inicio/216)&&inicio>anterior&&b.cuentas[i]>0&&inicio+b.cuentas[i]<=original.length);anterior=inicio+b.cuentas[i];mas=Math.max(mas,b.n)
   for(let k=inicio;k<anterior;k+=216){
    const fin=Math.min(k+216,anterior);let igual=j<total;for(let e=k;e<fin&&igual;e++)igual=esperado[j+e-k]===original[e]
    if(igual){j+=fin-k;continue}
    sobran++;for(let e=k;e<fin;e+=3)assert.ok(fuera(e,f)&&(!sol||fuera(e,sol)),'un bloque de más se alcanza a ver')
   }
  }
  assert.equal(j,total,'faltan triángulos')
 }
 assert.ok(vistas>200&&sobran>100&&mas>5&&nulas+enteras>0,JSON.stringify({vistas,sobran,mas,nulas,enteras}))
}
// Dentro de la vista cada malla lleva sus tramos, y al terminar ninguna los conserva.
{
 const escena=new T.Scene(),grupo=new T.Group(),camara=new T.PerspectiveCamera(60,1,.1,60),geo=new T.PlaneGeometry(200,200,60,60).rotateX(-Math.PI/2);grupo.userData.calleFija=true
 const a=new T.Mesh(geo,new T.MeshBasicMaterial()),b=new T.Mesh(geo,a.material);b.position.set(70,0,40);for(const o of [a,b])grupo.add(o);escena.add(grupo);escena.updateMatrixWorld();camara.position.y=2;camara.updateMatrixWorld()
 const corte=encuadre(T,escena,camara,true,false,{value:0},true);corte.excluir(false)
 // Dos mallas con la misma geometría ven pedazos distintos.
 assert.ok(a.tramosVista.n&&b.tramosVista.n&&a.tramosVista!==b.tramosVista&&a.geometry===geo&&b.geometry===geo)
 assert.notDeepEqual([...a.tramosVista.inicios.slice(0,a.tramosVista.n)],[...b.tramosVista.inicios.slice(0,b.tramosVista.n)])
 corte.restaurar();assert.equal(a.tramosVista,null);assert.equal(b.tramosVista,null)
}
