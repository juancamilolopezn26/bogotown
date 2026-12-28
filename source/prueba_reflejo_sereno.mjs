// node source/prueba_reflejo_sereno.mjs
// Las fachadas de lejos y en marcha no pueden cambiar de método de reflejo: ahí no
// se asigna ningún espejo, y el sombreador no consulta espejos, rayos ni cubo.
import assert from 'node:assert/strict'
import * as T from '../dist/three.module.min.js'
import {planos} from '../dist/planos.js'
import {vidrioGLSL,conectar,caminoReflejo,lecturaCielo} from '../dist/optica.js'
import {sereno} from '../dist/luzDelDia.js'
const [desde,hasta,marcha]=sereno.value
assert.ok(desde>=4&&hasta>desde&&hasta<=530&&marcha===1,'El reflejo sereno viene encendido')
const vidrio=new T.MeshBasicMaterial();vidrio.userData.espejo=true
const escena=new T.Scene(),cam=new T.PerspectiveCamera(71,1.7,.085,17000)
const paño=new T.Mesh(new T.PlaneGeometry(40,24),vidrio);escena.add(paño)
const peso=(distancia,rapidez,cuadros=80)=>{
 const s=planos(T,cam);cam.position.set(0,0,distancia);escena.updateMatrixWorld(true);cam.updateMatrixWorld(true)
 s.agregar(paño,new T.Box3().setFromObject(paño))
 let p;for(let i=0;i<cuadros;i++)p=s.elegir(1000+i*25,rapidez)
 return p?.peso??0
}
assert.ok(peso(5,0)>.9,'A pie y de cerca el espejo sigue')
assert.equal(peso(hasta+5,0),0,'De lejos no hay espejo')
assert.ok(peso(5,13)>.9,'En carro, por la calle, el espejo sigue')
assert.ok(peso(5,31)>.9,'A toda velocidad también: sin él los vidrios quedan planos')
assert.ok(peso((desde+hasta)/2,0)>.9,'Mientras se funde, el espejo sigue asignado: lo baja el sombreador')
// Al alejarse caminando la ventana pierde su espejo una sola vez, aunque detrás
// haya fachadas más grandes que ocupan más pantalla.
{
 const s=planos(T,cam),mundo=new T.Scene(),grandes=[]
 const chica=new T.Mesh(new T.PlaneGeometry(4,3),vidrio);mundo.add(chica)
 for(let k=0;k<5;k++){const g=new T.Mesh(new T.PlaneGeometry(30,40),vidrio);g.position.set(k%2?17+k:-17-k,12,-3-k*2.5);mundo.add(g);grandes.push(g)}
 mundo.updateMatrixWorld(true);for(const m of [chica,...grandes])s.agregar(m,new T.Box3().setFromObject(m))
 let cambios=0,antes=null,reloj=1000
 for(let i=0;i<2600;i++){
  cam.position.set(.3,0,1.5+i*.06);cam.updateMatrixWorld(true);s.elegir(reloj+=16.7,1.5)
  const p=[s.elegir(reloj+=.1,1.5),s.segundo(),s.tercero()].some(q=>q&&Math.abs(q.normal.z-1)<1e-6&&Math.abs(q.constante)<1e-6&&q.peso>.5)
  if(i>30&&antes!==null&&p!==antes)cambios++;if(i>=30)antes=p
 }
 assert.equal(antes,false);assert.equal(cambios,1,'La ventana cambia de nitidez una sola vez')
}
// El camino sereno sale antes de tocar un espejo o un rayo.
const cuerpo=vidrioGLSL.slice(vidrioGLSL.indexOf('vec3 reflejoSereno('),vidrioGLSL.indexOf('// El espejo de la fachada'))
for(const captura of ['calleViva','ojoCubo','cristalPlano','cristalLateral','cristalApoyo','reflejoRT','mallaCalle'])assert.ok(!cuerpo.includes(captura),'El reflejo sereno no lee '+captura)
const principal=vidrioGLSL.slice(vidrioGLSL.indexOf('vec3 reflejarCalle('))
assert.ok(principal.includes('if(serenoRef.x>1.e5)return moderar(reflejoVivo(')&&principal.includes('if(vivoSiempre>.5)return reflejoVivo('),'Una fachada sólo usa el vivo al pedirlo')
// Lo que se compila de verdad: la fachada sin rayos ni cubo, el vehículo sin el sereno y nadie con la pasada reducida.
{
 const compilado=texto=>{
  const def=new Set(),pila=[],sale=[]
  for(const l of texto.split('\n')){
   const [,k,n]=l.match(/^\s*#(define|ifdef|ifndef|else|endif)\b\s*(\w*)/)||[]
   if(k==='ifdef'||k==='ifndef')pila.push(def.has(n)===(k==='ifdef'))
   else if(k==='else')pila.push(!pila.pop())
   else if(k==='endif')pila.pop()
   else if(pila.every(Boolean)){if(k==='define')def.add(n);sale.push(l.replace(/\/\/.*/,''))}
  }
  assert.equal(pila.length,0,'Las condiciones del sombreador cierran');return sale.join('\n')
 }
 const armar=propio=>{const s={uniforms:{},fragmentShader:'void main(){\n gl_FragColor=vec4(reflejarCalle(vec3(0.),vec3(0.),vec3(1.)),1.);\n}'};conectar(s,{value:null},propio);return compilado(caminoReflejo(propio)+vidrioGLSL+s.fragmentShader)}
 const fachada=armar('postes'),carro=armar(true),entero=compilado(vidrioGLSL)
 for(const f of ['primerImpacto','luzImpacto','reflejoVivo','solImpacto','leerRT','acumularRT'])assert.ok(!fachada.includes(f)&&entero.includes(f),'Una fachada no compila '+f)
 for(const f of ['reflejoSereno','espejoCercano','leerRT','acumularRT'])assert.ok(!carro.includes(f)&&entero.includes(f),'Un vehículo no compila '+f)
 for(const t of [fachada,carro]){
  assert.equal(t.split('vec3 reflejarCalle(').length,2,'Un solo reflejarCalle')
  assert.equal(t.split('{').length,t.split('}').length)
  // Toda función propia que se llama está declarada.
  const hay=new Set([...t.matchAll(/^(?:float|vec[234]|void) (\w+)\(/gm)].map(m=>m[1])),todas=[...entero.matchAll(/^(?:float|vec[234]|void) (\w+)\(/gm)].map(m=>m[1])
  for(const f of todas)if(!hay.has(f))assert.ok(!new RegExp('\\b'+f+'\\(').test(t),'Falta '+f)
 }
 assert.ok(fachada.length<.6*entero.length)
}
// Carros y postes conservan siempre el vivo.
const sonda={value:null,imagen:{value:null},plano:{value:null},vista:{value:null},peso:{value:0},suelo:{value:0}}
for(const propio of [false,true]){const s={uniforms:{},fragmentShader:'void main(){}'};conectar(s,sonda,propio);assert.equal(s.uniforms.vivoSiempre.value,+propio);assert.equal(s.uniforms.serenoRef,sereno)}
// Con las mismas líneas del sombreador: a qué altura llega el rayo frente a la ventana.
// Por debajo de 2 m se ve edificio o calle; por encima de 13, cielo.
{
 const lineas=cuerpo.match(/^ (?:float )?alto=.*$/gm).map(l=>l.replace('float ','let ')).join('\n')
 const altura=new Function('p','r','d','largo','plano','cotaCalle',`
  const {min}=Math,mix=(a,b,t)=>a+(b-a)*t,smoothstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
  ${lineas}
  return alto`)
 const rayo=(ventana,pendiente,d)=>altura({y:ventana},{y:pendiente},d,22,1,0)
 for(const d of [30,90,150,300])for(const y of [6,20,40])assert.ok(rayo(y,-.3,d)<=2,`Desde el aire, a ${d} m, una ventana a ${y} m de alto refleja cielo`)
 assert.ok(rayo(30,.5,40)>13,'Desde la calle, un piso alto refleja el cielo')
 assert.equal(rayo(1.2,.02,20),1.2+.02*22,'Desde la calle nada cambia')
 assert.ok(Math.abs(rayo(20,-.004,40)-rayo(20,.004,40))<1,'Sin salto al cruzar el horizonte')
}
// En las PowerVR el cubo del cielo se lee con textureGrad, porque con textureLod en dos ramas su compilador se cae. Pide el
// mismo nivel que textureLod: el paso, medido en texeles de la cara mayor, es 2^nivel. Nadie más cambia de lectura.
{
 assert.equal(lecturaCielo(false),'#define leerCielo(d,nivel) textureLod(cieloCalle,d,nivel).rgb')
 assert.ok(vidrioGLSL.includes(lecturaCielo(false))&&vidrioGLSL.split('textureLod(cieloCalle').length===2,'Todas las lecturas del cielo pasan por leerCielo')
 const pvr=lecturaCielo(true);assert.ok(!pvr.includes('textureLod')&&pvr.includes('g=exp2(nivel)*2.*m/float(textureSize(cieloCalle,0).x)'))
 const N=256
 for(const d of [[1,.2,-.3],[-.4,.1,.9],[.3,-2,.5],[.1,.05,.7]])for(const nivel of [0,.7,3,5,6]){
  const a=d.map(Math.abs),m=Math.max(...a),g=2**nivel*2*m/N,k=a.indexOf(m)
  for(const paso of [a[0]<m?[g,0,0]:[0,g,0],a[2]<m?[0,0,g]:[0,g,0]]){
   assert.equal(paso[k],0,'El paso va sobre la cara')
   assert.ok(Math.abs(Math.log2(Math.hypot(...paso)/m*.5*N)-nivel)<1e-9)
  }
 }
}
console.log('Reflejo sereno: sin espejos de lejos ni en marcha')
