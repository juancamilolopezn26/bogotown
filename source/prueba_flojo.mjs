import test from 'node:test'
import assert from 'node:assert/strict'
import {flojo,ligero} from '../dist/nivelGrafico.js'
import {relojCubo} from '../dist/reflejos.js'

test('las tarjetas que pierden los gráficos van a la gama ligera',()=>{
 for(const t of ['Adreno (TM) 610','Adreno (TM) 612','Adreno (TM) 506','Adreno (TM) 308','Adreno (TM) 405'])assert.equal(flojo(t,8),true,t)
 assert.equal(flojo('PowerVR Rogue GE8320',4),true)
 assert.equal(flojo('PowerVR Rogue GE8320',2),true)
 for(const t of ['PowerVR Rogue GE8320','PowerVR SGX 540','Mali-T860','Mali-T720','Mali-G31'])assert.equal(flojo(t),true,t)
 assert.equal(flojo('PowerVR B-Series BXM-8-256',4),true)
})
test('las demás quedan como estaban',()=>{
 for(const t of ['Adreno (TM) 740','Adreno (TM) 650','Adreno (TM) 618','Adreno (TM) 540','Mali-G78 MP14','Mali-G310','Mali-G52 MC2','Mali-G57','Apple GPU','Xclipse 940','ANGLE (Apple, ANGLE Metal Renderer: Apple M1 Max, Unspecified Version)',''])assert.equal(flojo(t,4),false,t)
 assert.equal(flojo('PowerVR B-Series BXM-8-256',8),false)
 assert.equal(flojo('PowerVR D-Series DXT-48-1536'),false)
})
test('fuera del navegador no hay gama ligera',()=>assert.equal(ligero,false))
test('el cubo pausado espera 250 ms o 3 m, y el normal no cambia',()=>{
 const p={x:0,y:0,z:0},lento=relojCubo(true),normal=relojCubo()
 assert.equal(lento(p,12,0),true)
 assert.equal(lento(p,12,100),false)
 assert.equal(lento(p,12,200),false)
 assert.equal(lento(p,12,260),true)
 assert.equal(lento({x:3.1,y:0,z:0},12,300),true)
 assert.equal(lento({x:3.1,y:0,z:0},13,310),true)
 assert.equal(normal(p,12,0),true)
 assert.equal(normal(p,12,10),false)
 assert.equal(normal(p,12,20),true)
})
