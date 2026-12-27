// El carro golpea a policías y matones: no los atraviesa ni se quedan adentro.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {test} from 'node:test'

const leer=async n=>(await readFile(new URL('../dist/'+n,import.meta.url),'utf8'))
 .replace(/^import .*$/gm,'').replace(/^export /gm,'')
const fuenteEnemigos=await leer('enemigos.js'),fuenteChoques=await leer('choques.js')
const {sin,cos,abs}=Math,dt=1/60

function escena({muro=()=>false,vida=95}={}){
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{},set:()=>true})})}
 class V{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}set(x,y,z){Object.assign(this,{x,y,z})}}
 class Cosa{constructor(){this.position=new V();this.scale=new V();this.material={map:{dispose(){}},dispose(){}}}}
 const T={LineBasicMaterial:Cosa,Vector3:V,Sprite:Cosa,SpriteMaterial:Cosa,CanvasTexture:Cosa}
 const carro={x:0,z:0,a:0,nivel:0,obj:{scale:{x:1,z:1}}}
 const p={x:0,z:0,a:0,v:0,nivel:0,seat:carro}
 const tocaAuto=(q,x,z,r)=>{
  const dx=x-q.x,dz=z-q.z,u=cos(q.a),v=sin(q.a)
  return abs(dx*u+dz*v)<.98+r&&abs(dx*v-dz*u)<2.24+r
 }
 const blocked=(x,z,r,menos,carros)=>muro(x,z,r)||!!carros&&menos!==carro&&tocaAuto(carro,x,z,r)?1:0
 const golpes=[]
 const deps={entradaCilindro:()=>2,protagonista:()=>({raiz:{position:new V(),rotation:{}},actualizar(){}}),PERSONA:'',ARMAS:[0,1,2].map(id=>({id,cadencia:1})),
  tr:t=>t,blocked,tocaAuto,sueloDePie:()=>0,personajes:[]}
 const crear=new Function(...Object.keys(deps),fuenteEnemigos+';return enemigos')(...Object.values(deps))
 const malos=crear({T,scene:{add(){},remove(){}},p,altura:()=>0,salud:{muerto:false,dañar(){}},alGolpear:(e,muerto)=>golpes.push(muerto)})
 const e=malos.crear({nombre:'Policía',persona:'policia01',x:0,z:-8,vida})
 e.policia=true;e.dispara=()=>false;malos.activar(e,true)
 p.movilidad={armados:malos.lista,peatones:[],registrarCaida(){throw Error('no es peatón de la calle')}}
 const ubicarAuto=(q,x,z,a)=>Object.assign(q,{x,z,a})
 const {conducir}=new Function('cars','traffic','ubicarAuto','bloqueo','chocaPilar','const cierre={},chocaCuerpo=()=>false;'+fuenteChoques+';return {conducir}')([carro],[],ubicarAuto,()=>0,()=>false)
 function andar(n,v){
  if(v!==undefined)p.v=v
  for(let i=0;i<n;i++){
   const x=p.x+sin(p.a)*p.v*dt,z=p.z-cos(p.a)*p.v*dt
   if(p.v&&!conducir(p,x,z,p.a,null,dt)){p.x=x;p.z=z;ubicarAuto(carro,x,z,p.a)}
   malos.actualizar(dt)
  }
 }
 return {p,e,carro,malos,golpes,andar,adentro:()=>tocaAuto(carro,e.x,e.z,0)}
}

test('a velocidad de calle cae, pierde vida, se levanta y sigue',()=>{
 const {p,e,golpes,andar,malos}=escena()
 const z=e.z
 andar(60,7)
 assert.ok(e.tumbo,'cae');assert.ok(e.vida>0&&e.vida<95)
 assert.deepEqual(golpes,[false],'un solo golpe')
 assert.ok(e.z<z-.5,'el carro lo lanza hacia adelante')
 assert.equal(p.golpeUrbano.armado,true);assert.ok(p.impacto>2.3,'suena')
 p.v=0;p.x=30;p.seat.x=30
 andar(260)
 assert.equal(e.tumbo,null,'se levanta');assert.ok(malos.vivo(e))
})
test('a toda velocidad queda fuera de combate una sola vez',()=>{
 const {e,golpes,andar}=escena()
 andar(60,16)
 assert.equal(e.vida,0);assert.deepEqual(golpes,[true]);assert.ok(e.tumbo)
 andar(300,0)
 assert.ok(e.tumbo,'no se levanta')
})
test('despacio lo aparta sin herirlo ni atravesarlo',()=>{
 const {e,golpes,andar,adentro}=escena()
 for(let i=0;i<420;i++){andar(1,1.5);assert.ok(!adentro(),'cuadro '+i)}
 assert.equal(e.vida,95);assert.deepEqual(golpes,[]);assert.equal(e.tumbo,null)
})
test('quien aparece dentro del carro sale por un lado libre',()=>{
 const {e,andar,adentro}=escena({muro:x=>x>1.2})
 e.x=.5;e.z=.3
 andar(2)
 assert.ok(!adentro());assert.ok(e.x<0,'el otro lado tiene muro')
})
test('sin contacto no pasa nada',()=>{
 const {e,golpes,andar}=escena()
 e.x=1.45
 andar(90,12)
 assert.deepEqual(golpes,[]);assert.equal(e.tumbo,null)
})
