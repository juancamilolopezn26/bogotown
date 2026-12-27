// node source/prueba_lente.mjs
// El lente de la cámara exterior: cuál toca, que no salte ni oscile contra una pared, que el
// suavizado de bordes siga vivo mientras se abre, y que la cámara llegue después del carro.
import assert from 'node:assert/strict'
import * as T from '../dist/three.module.min.js'
import {LENTE,lentePara,acercarLente,rezago,brazo} from '../dist/lente.js'
import {seguimiento} from '../dist/seguimiento.js'
import {secuenciaTemporal} from '../dist/temporal.js'
const {abs,sin,cos}=Math,dt=1/60
assert.equal(lentePara({tercera:true}),LENTE.pie)
for(const q of [{},{tercera:true,interior:true},{sentado:true,cabina:true},{sentado:true,vuela:true}])assert.equal(lentePara(q),LENTE.amplio)
assert.equal(lentePara({sentado:true}),LENTE.carro);assert.equal(lentePara({sentado:true,velocidad:-40}),LENTE.rapido)
let l=LENTE.amplio;for(let i=0;i<240;i++){const n=acercarLente(l,LENTE.carro,dt);assert.ok(n<=l&&l-n<1.2);l=n}assert.equal(l,LENTE.carro)
// Pared a varias distancias por detrás: el lente se asienta y no vuelve a moverse.
for(const muro of [2,2.6,3.2,3.8,9]){
 const camera=new T.PerspectiveCamera(LENTE.pie,16/9,.085,900),p={x:0,z:0,a:0,pitch:0},seg=seguimiento(T,camera,(x,z,r)=>z+r>muro,()=>0)
 let ultimo=0,menor=99,mayor=0
 for(let i=0;i<600;i++){
  seg.colocar(dt,p,{velocidad:0,suelo:0,salto:0,vertical:0,apuntar:false})
  camera.fov=acercarLente(camera.fov,lentePara({tercera:true,holgura:seg.holgura}),dt);camera.updateProjectionMatrix()
  if(i>400){menor=Math.min(menor,camera.fov);mayor=Math.max(mayor,camera.fov)}
  ultimo=camera.fov
 }
 assert.ok(mayor-menor<.05,`oscila con el muro a ${muro} m: ${menor} a ${mayor}`)
 assert.ok(muro>4.5?ultimo===LENTE.pie:ultimo>LENTE.pie+.5,muro+' m: '+ultimo)
}
// El historial del suavizado sobrevive a un lente que se abre de a poco, y a nada más.
{
 const camera=new T.PerspectiveCamera(50,16/9,.085,900),s=secuenciaTemporal();let t=0
 const sigue=()=>{camera.updateProjectionMatrix();camera.updateMatrixWorld();return s.preparar(camera,1600,900,16,t+=16).valido}
 assert.ok(!sigue());assert.ok(sigue());camera.fov=50.4;assert.ok(sigue(),'el lente que se abre borra el historial')
 camera.fov=60;assert.ok(!sigue());assert.ok(sigue());camera.near=.8;assert.ok(!sigue());assert.ok(sigue());camera.aspect=1.5;assert.ok(!sigue())
}
// En curva la cámara va detrás del rumbo y al enderezar lo alcanza. Subirse o viajar la acomoda de una vez.
{
 const r=rezago(),p={x:0,z:0,a:0,seat:{}};let a=r.rumbo(p,dt)
 for(let i=0;i<120;i++){p.a+=.6*dt;a=r.rumbo(p,dt)}
 assert.ok(p.a-a>.08&&p.a-a<.2,'atraso '+(p.a-a));assert.ok(r.ladeo>0&&r.ladeo<=.014)
 for(let i=0;i<180;i++)a=r.rumbo(p,dt);assert.ok(abs(p.a-a)<.001)
 p.a+=2;p.x+=300;assert.equal(r.rumbo(p,dt),p.a)
 p.a=Math.PI-.01;r.reiniciar();r.rumbo(p,dt);p.a=-Math.PI+.01;a=r.rumbo(p,dt);assert.ok(cos(a-p.a)>.999,'da la vuelta larga')
}
// Algo detrás del carro. Antes la distancia se recortaba de golpe, en pasos de 41 cm.
{
 const D=7.6,anda=(estorba,n=240,b=brazo())=>{const L=[];for(let i=0;i<n;i++)L.push(b.medir(D,(r,g)=>estorba(r*sin(g),r*cos(g),i),dt));return L}
 const salto=L=>Math.max(...L.slice(1).map((q,i)=>abs(q-L[i])))
 // Un poste de 12 cm que cruza por detrás no la mueve.
 assert.equal(salto(anda((x,z,i)=>Math.hypot(x-(i-120)*.03,z-5)<.24)),0,'el poste movió la cámara')
 // Una pared que se acerca en reversa: la recoge sin saltos y nunca queda más de medio metro adentro.
 const pared=i=>Math.max(3,12-i*.09),L=anda((x,z,i)=>z>pared(i))
 assert.ok(salto(L)<.2,'salto de '+salto(L));assert.ok(L.every((q,i)=>q<pared(i)+.5),'atravesó la pared');assert.ok(abs(L.at(-1)-3)<.15)
 // Una pared que aparece de repente, y al irse se estira despacio.
 const b=brazo(),M=anda((x,z,i)=>i>=20&&z>3,120,b);assert.ok(M[45]<3.6&&salto(M)<1.3)
 const F=anda(()=>false,300,b);assert.ok(salto(F)<.17&&F.at(-1)>D-.1)
 // Con un carro pegado atrás la cámara sube, y no baja mientras el otro vaya y venga.
 const c=brazo();let alza=0,menor=1
 for(let i=0;i<400;i++){alza=c.alzar(r=>r>5&&sin(i/8)>-.5,D,dt);if(i>90)menor=Math.min(menor,alza)}
 assert.ok(menor>.95,'subió y bajó: '+menor);for(let i=0;i<300;i++)alza=c.alzar(()=>false,D,dt);assert.ok(alza<.02)
}
console.log('Lente: cuatro casos, cinco paredes sin oscilar, suavizado y rezago correctos')
