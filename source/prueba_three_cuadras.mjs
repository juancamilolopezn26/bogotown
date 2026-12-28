// node source/prueba_three_cuadras.mjs
// Cuadras de verdad, con los materiales, vidrios, sombras y recortes del juego, dibujadas con el Three del paquete y con el del juego
// (source/parchar_three.mjs) sobre la tarjeta simulada: cada dibujo tiene que leer lo mismo, en celular y en computador.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {preparar} from './prueba_carga.mjs'
import {tarjeta} from './tarjeta_simulada.mjs'
import {original,destino} from './parchar_three.mjs'
globalThis.WebGL2RenderingContext??=class{}
globalThis.location??={search:''}
// Con documento, como en el navegador: de él depende cuántos espejos declaran los vidrios.
globalThis.document??={createElement:()=>({getContext:()=>null,style:{}}),addEventListener(){}}
globalThis.createImageBitmap??=async()=>({width:4,height:4,close(){}})
// render.js arma los materiales con estos módulos; el arnés de carga sólo trae su texto.
for(const m of ['patina','optica','muroCortina','brillo','atmosfera','penumbra','contacto','luzDelDia','suelos','nivelGrafico'])for(const [k,v] of Object.entries(await import('../dist/'+m+'.js')))if(!(k in globalThis))globalThis[k]=v
const {sombras}=await import('../dist/sombras.js'),{encuadre}=await import('../dist/encuadre.js')
globalThis.levels={value:.3}
// Un uniform que en el juego pone otro módulo que aquí no se carga: un valor fijo, igual para los dos.
globalThis.faltaUniform=(u,n)=>{const k={35664:2,35665:3,35666:4,35674:4,35675:9,35676:16}[u.type],v=u.type>=35678?null:k?Array(k*(u.size??1)).fill(.5):u.size?Array(u.size).fill(.5):.5;return n[u.id]={value:v}}
const buscar='o=n[a.id];!1!==o.needsUpdate',avisar=console.log,quejas=[console.warn,console.error]
async function jugar(archivo,movil,unidades){
 let s=11;const azar=Math.random;Math.random=()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296
 const texto=readFileSync(archivo,'utf8');assert.equal(texto.split(buscar).length,2)
 globalThis.solMovil={instalar(){}}
 const P=await preparar(movil,null,{'three.module.min':texto.replace(buscar,'o=n[a.id]??faltaUniform(a,n);!1!==o.needsUpdate')}),{T,scene,mats}=P
 try{
  const t=tarjeta({unidades}),r=new T.WebGLRenderer({canvas:t.lienzo,context:t.gl}),cam=new T.PerspectiveCamera(71,1.9,.085,26000),salida=[],grupos=[]
  r.debug.checkShaderErrors=false;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.setSize(64,64,false)
  Object.assign(mats.sonda,{suelo:{value:0},ojo:{value:new T.Vector4(0,0,0,-1)},espejos:datosEspejos(T),trazado:{value:new T.Vector4()},triangulos:{value:null},cielo:{value:mats.env},sol:{value:new T.Vector3(0,1,0)}})
  const sun=new T.DirectionalLight(0xffffff,2);sun.castShadow=true;sun.position.set(60,137,40);sun.shadow.mapSize.set(256,256);Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:2,far:238})
  scene.add(sun,sun.target,new T.HemisphereLight(0xffffff,0x777777,1));globalThis.solMovil=sombras(T,r,cam,sun,movil,movil)
  for(const q of ['0_0','-1_0','1_4','0_1']){const g=await P.construirSector(q,2);g.userData.calleFija=true;scene.add(g);grupos.push(g)}
  const corte=encuadre(T,scene,cam,movil,!movil,{value:0}),cubo=new T.WebGLCubeRenderTarget(32),seis=new T.CubeCamera(.2,900,cubo),espejo=new T.WebGLRenderTarget(64,64,{samples:2}),sala=new T.Scene()
  for(const g of grupos)for(const m of g.children.slice(0,20))if(m.isMesh)sala.add(new T.Mesh(m.geometry,m.material))
  sala.add(new T.HemisphereLight(0xffffff,0x888888,1))
  let recortes=0
  for(let c=0;c<14;c++){
   cam.position.set(Math.sin(c)*120,3+c,-60+c*25);cam.rotation.set(-.1,c*.9,0,'YXZ');cam.updateMatrixWorld();scene.updateMatrixWorld()
   t.dibujos.length=0
   if(c%2)seis.update(r,sala)
   r.setRenderTarget(espejo);r.render(sala,cam);r.setRenderTarget(null)
   corte.adelantar(1e4);const antes=grupos.flatMap(g=>g.children.map(m=>m.geometry));corte.excluir(false);recortes+=grupos.flatMap(g=>g.children.map(m=>m.geometry)).filter((g,i)=>g!==antes[i]).length
   r.render(scene,cam);corte.restaurar();if(c%4===2)r.render(scene,cam)
   // Una cuadra se va y se pierden los gráficos.
   if(c===6){scene.remove(grupos[1]);for(const m of grupos[1].children)m.geometry?.dispose()}
   if(c===9){t.perder();t.volver()}
   salida.push(t.dibujos.slice())
  }
  return {salida,recortes,cuenta:t.cuenta,programas:r.info.programs.length}
 }finally{await P.limpiar();Math.random=azar}
}
for(const [nombre,movil,unidades] of [['celular',true,48],['computador',false,32]]){
 console.log=console.warn=console.error=()=>{}
 let a,b;try{a=await jugar(original,movil,unidades);b=await jugar(destino,movil,unidades)}finally{console.log=avisar;[console.warn,console.error]=quejas}
 let n=0
 for(let i=0;i<a.salida.length;i++){assert.equal(b.salida[i].length,a.salida[i].length,`${nombre}, cuadro ${i}: otra cantidad de dibujos`);for(let j=0;j<a.salida[i].length;j++,n++)assert.equal(b.salida[i][j],a.salida[i][j],`${nombre}, cuadro ${i}, dibujo ${j}: lee otra cosa`)}
 assert.ok(n>1500&&a.recortes>40&&a.programas>40,JSON.stringify([n,a.recortes,a.programas]))
 const suma=c=>Object.values(c).reduce((x,y)=>x+y,0)
 console.log(`${nombre}: ${n} dibujos iguales, ${a.programas} programas, ${a.recortes} mallas recortadas; bindTexture ${a.cuenta.bindTexture} → ${b.cuenta.bindTexture}, llamadas ${suma(a.cuenta)} → ${suma(b.cuenta)}`)
}
process.exit(0)
