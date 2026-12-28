// node source/prueba_entregar.mjs
// En celular, mientras se carga, una malla sube derecho a sus búferes y sus arreglos se devuelven ahí mismo (subidas.js). Lo que Three
// pide después, la esfera con que se descarta fuera de la vista, tiene que salir de los datos y no del arreglo ya vacío.
import assert from 'node:assert/strict'
globalThis.HTMLElement??=class{};globalThis.WebGL2RenderingContext??=class{}
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'Mozilla/5.0 (Linux; Android 14; SM-S901) Chrome/159 Mobile',maxTouchPoints:5}})
const {tarjeta}=await import('./tarjeta_simulada.mjs'),T=await import('../dist/three.module.min.js'),{repartirSubidas}=await import('../dist/subidas.js')
const {soltarMalla,soltarAlSubir}=await import('../dist/soltar.js'),{plan}=await import('../dist/planificador.js')
const t=tarjeta(),r=new T.WebGLRenderer({canvas:t.lienzo,context:t.gl}),scene=new T.Scene(),quejas=[],error=console.error
r.debug.checkShaderErrors=false;repartirSubidas(T,scene,r);console.error=(...a)=>quejas.push(a[0])
const nueva=()=>{const g=new T.BufferGeometry(),n=6000;g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3).map((_,i)=>i%17),3));g.setIndex(new T.BufferAttribute(new Uint16Array(n),1));return g}
while(plan.enJuego)await new Promise(r=>setTimeout(r,20))
const igual=nueva();igual.computeBoundingSphere()
for(const soltar of [g=>soltarAlSubir(T,g),g=>soltarMalla(T,new T.Mesh(g,new T.MeshBasicMaterial()),true,true)]){
 const g=nueva();soltar(g);assert.equal(scene.userData.entregarGeometria(g),true)
 assert.equal(g.attributes.position.array.length,0,'la posición se devuelve al subir')
 assert.equal(g.boundingSphere.radius,igual.boundingSphere.radius);assert.deepEqual(g.boundingSphere.center,igual.boundingSphere.center)
 // La que ya trae la suya se respeta.
 const h=nueva(),e=h.boundingSphere=new T.Sphere(new T.Vector3(1,2,3),4);soltar(h);scene.userData.entregarGeometria(h);assert.equal(h.boundingSphere,e)
}
console.error=error;assert.deepEqual(quejas,[])
console.log('Mallas entregadas en la carga: arreglos devueltos y esferas bien medidas.')
process.exit(0)
