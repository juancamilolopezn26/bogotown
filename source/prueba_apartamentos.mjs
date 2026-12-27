// node source/prueba_apartamentos.mjs
// El Chicó y Los Lagartos por dentro: malla, colisiones, usos a los que se llega
// a pie, clóset, telescopio y salida.
import assert from 'node:assert/strict'
import {preparar} from './prueba_carga.mjs'
import {interiorCasa} from '../dist/casaInterior.js'

const {T,mats,scene,limpiar}=await preparar()
// tapa: puntos que no se atraviesan. vano: puerta de la alcoba, por donde pasa la cámara pero no su dintel.
const casos={
 chico:{tapa:[[6.35,2],[9,3.85],[3.3,2.2],[9.3,1],[7.7,8],[4,7],[7.7,6.2],[3,.3],[10.9,6]],vano:[7,3.85],usos:['cama','closet','llaves','puerta']},
 lagartos:{tapa:[[4.05,2],[4.05,7],[.1,4],[1.5,1.5],[7.2,.3],[7.2,3.3],[6.2,8],[11.5,7.4],[11.5,2.3],[9,7],[6,5.55],[13.9,4.6]],vano:[8.35,5.55],usos:['cama','closet','llaves','puerta','telescopio']}
}
try{
 const p={},piso={alojar(r){this.alojado=r},instalar(){this.alojar(null)}}
 let retrato=null
 const camera=new T.PerspectiveCamera(),jugador={reiniciar(){},retratar(f){retrato=f}}
 const casa=interiorCasa({T,mats,piso,p,jugador,scene,camera,altura:()=>8})
 for(const [id,{tapa,vano,usos}] of Object.entries(casos)){
  const c=await casa.cargar(id),{plano}=c
  let triangulos=0
  for(const m of c.g.children){triangulos+=m.geometry.index.count/3;for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite))}
  assert.ok(triangulos<32000,`${id}: ${triangulos} triángulos`)
  casa.entrar(c)
  const {x,z}=c.g.position,choca=(u,v)=>piso.alojado.choca(x+u,z+v,.3)
  for(const [u,v] of tapa)assert.ok(choca(u,v),`${id}: atraviesa ${u},${v}`)
  const y0=piso.alojado.y,ojo=y=>piso.alojado.choca(x+vano[0],z+vano[1],.1,y0+y)
  assert.ok(ojo(2.4));assert.equal(ojo(1.6),false)
  const paso=.1,vistos=new Set(),cola=[[plano.entrada.u,plano.entrada.v].map(n=>Math.round(n/paso))]
  while(cola.length){const [i,j]=cola.pop();if(vistos.has(i+'_'+j)||choca(i*paso,j*paso))continue;vistos.add(i+'_'+j);cola.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])}
  for(const q of [...plano.usos,{...plano.retrato,id:'closet'}]){
   assert.ok(vistos.has(Math.round(q.u/paso)+'_'+Math.round(q.v/paso)),`${id}: sin paso a ${q.id}`)
   Object.assign(p,{x:x+q.u,z:z+q.v});assert.equal(casa.cercano().id,q.id)
  }
  assert.deepEqual(plano.usos.map(q=>q.id).sort(),usos)
  casa.retrato(true);retrato(camera);for(let i=0;i<30;i++)casa.actualizar(.1)
  assert.equal(c.hojas.length,2);assert.ok(c.hojas.every(h=>Math.abs(h.o.rotation.y)>1.5))
  casa.retrato(false)
  // El telescopio aumenta, queda fuera de la baranda y sigue el giro del jugador.
  casa.mirar(true)
  if(plano.telescopio){
   assert.ok(retrato.zoom>2);p.a=-1;p.pitch=-.2;retrato(camera)
   assert.ok(Math.abs(camera.rotation.y-1)<1e-9&&Math.abs(camera.rotation.x+.2)<1e-9);assert.ok(camera.position.x-x<.1)
   casa.mirar(false)
  }
  assert.equal(retrato,null)
  casa.salir(5,6,0);assert.equal(piso.alojado,null);assert.equal(c.g.visible,false)
  console.log(`${plano.nombre}: ${Math.round(triangulos)} triángulos; recorrido, usos y salida correctos.`)
 }
}finally{await limpiar()}
