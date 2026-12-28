// node source/prueba_esperaGPU.mjs
// Al quitar la pantalla de carga en un Android, a los programas sin dibujar sólo se les pregunta si la GPU ya acabó. Si sigue ocupada,
// quedan en la cola hasta que avise: preguntarle antes la esperaría con el juego quieto.
import assert from 'node:assert/strict'
globalThis.HTMLElement??=class{}
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{userAgent:'Mozilla/5.0 (Linux; Android 14; SM-A057) Chrome/159 Mobile',maxTouchPoints:5}})
const pasos=[];globalThis.requestAnimationFrame=f=>f();globalThis.requestIdleCallback=f=>pasos.push(f)
const T=await import('../dist/three.module.min.js'),{prepararProgramas}=await import('../dist/prepararProgramas.js')
for(const alDia of [true,false]){
 let lista=alDia,consultas=0;pasos.length=0
 const gl={SYNC_GPU_COMMANDS_COMPLETE:1,SYNC_STATUS:2,SIGNALED:3,LINK_STATUS:4,fenceSync:()=>({}),deleteSync(){},flush(){},isContextLost:()=>false,getProgramParameter:()=>true,getSyncParameter:()=>lista?3:0}
 const programas=Array.from({length:3},()=>({program:{},isReady:()=>lista,getUniforms(){consultas++}}))
 const renderer={compile(){},extensions:{has:()=>false},properties:new WeakMap(),debug:{checkShaderErrors:true},info:{programs:programas},capabilities:{maxTextureSize:4096},getContext:()=>gl}
 const cola=prepararProgramas(T,new T.Scene(),new T.PerspectiveCamera(),renderer)
 const correr=()=>{for(let i=0;i<20&&pasos.length;i++)pasos.shift()({didTimeout:false,timeRemaining:()=>5})}
 cola.consultar(alDia);assert.equal(consultas,alDia?3:0)
 if(alDia){assert.equal(cola.pendientes(),0);continue}
 correr();assert.equal(consultas,0,'La GPU sigue ocupada');assert.equal(cola.pendientes(),3)
 lista=true;correr();assert.equal(consultas,3);assert.equal(cola.pendientes(),0)
}
console.log('Los programas esperan a que la GPU avise')
