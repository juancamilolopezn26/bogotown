// node source/prueba_interiorChico.mjs
// El apartamento del Chicó por dentro: malla, colisiones, usos a los que se llega
// a pie, clóset y salida.
import assert from 'node:assert/strict'
import {preparar} from './prueba_carga.mjs'
import {interiorCasa} from '../dist/casaInterior.js'

const {T,mats,scene,limpiar}=await preparar()
try{
 const p={},piso={alojar(r){this.alojado=r},instalar(){this.alojar(null)}}
 let retrato=null
 const camera=new T.PerspectiveCamera(),jugador={reiniciar(){},retratar(f){retrato=f}}
 const casa=interiorCasa({T,mats,piso,p,jugador,scene,camera,altura:()=>8}),c=await casa.cargar('chico'),{plano}=c
 let triangulos=0
 for(const m of c.g.children){triangulos+=m.geometry.index.count/3;for(const a of Object.values(m.geometry.attributes))assert.ok(a.array.every(Number.isFinite))}
 assert.ok(triangulos<32000,`${triangulos} triángulos`)
 casa.entrar(c)
 const {x,z}=c.g.position,choca=(u,v)=>piso.alojado.choca(x+u,z+v,.3)
 for(const [u,v] of [[6.35,2],[9,3.85],[3.3,2.2],[9.3,1],[7.7,8],[4,7],[7.7,6.2],[3,.3],[10.9,6]])assert.ok(choca(u,v),`atraviesa ${u},${v}`)
 // La cámara no pasa por el tabique ni por encima del dintel de la alcoba.
 assert.ok(piso.alojado.choca(x+7,z+3.85,.1,piso.alojado.y+2.4));assert.equal(piso.alojado.choca(x+7,z+3.85,.1,piso.alojado.y+1.6),false)
 const paso=.1,vistos=new Set(),cola=[[plano.entrada.u,plano.entrada.v].map(n=>Math.round(n/paso))]
 while(cola.length){const [i,j]=cola.pop();if(vistos.has(i+'_'+j)||choca(i*paso,j*paso))continue;vistos.add(i+'_'+j);cola.push([i+1,j],[i-1,j],[i,j+1],[i,j-1])}
 for(const q of [...plano.usos,{...plano.retrato,id:'closet'}]){
  assert.ok(vistos.has(Math.round(q.u/paso)+'_'+Math.round(q.v/paso)),'sin paso: '+q.id)
  Object.assign(p,{x:x+q.u,z:z+q.v});assert.equal(casa.cercano().id,q.id)
 }
 assert.deepEqual(plano.usos.map(q=>q.id).sort(),['cama','closet','llaves','puerta'])
 casa.retrato(true);retrato(camera);for(let i=0;i<30;i++)casa.actualizar(.1)
 assert.equal(c.hojas.length,2);assert.ok(c.hojas.every(h=>Math.abs(h.o.rotation.y)>1.5))
 casa.salir(5,6,0);assert.equal(piso.alojado,null);assert.equal(retrato,null);assert.equal(c.g.visible,false)
 console.log(`Apartamento del Chicó: ${Math.round(triangulos)} triángulos; recorrido, clóset y salida correctos.`)
}finally{await limpiar()}
