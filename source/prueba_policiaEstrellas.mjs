// node source/prueba_policiaEstrellas.mjs
// Cómo se gana cada estrella, quién llega con ella y cuánto cuesta perderla: testigos, requisitos, dificultad,
// francotirador con láser, tanqueta que dispara, retén atravesado y moto que se cae a tiros.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../dist/three.module.min.js'
import {rutaPolicial} from '../dist/persecucion.js'
import {entradaCilindro} from '../dist/impactos.js'
// Siempre la misma suerte.
let azar=7
Math.random=()=>{azar=(azar+0x6d2b79f5)|0;let t=Math.imul(azar^azar>>>15,1|azar);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
const crudo=f=>readFileSync(new URL('../dist/'+f+'.js',import.meta.url),'utf8')
const leer=f=>crudo(f).replace(/^import .*$/gm,'').replace(/^export /gm,'')
const cargar=(codigo,deps,api)=>new Function(...Object.keys(deps),codigo+'\nreturn {'+api+'}')(...Object.values(deps))
const lapiz=new Proxy({},{get:()=>()=>({}),set:()=>true})
const document={createElement:()=>({classList:{toggle(){}},getContext:()=>lapiz}),head:{appendChild(){}}}
const {cajaBlanco}=cargar(crudo('desgaste').match(/^export const cajaBlanco[\s\S]*?\]\]\]$/m)[0].replace('export ',''),{},'cajaBlanco')

// La tanqueta de verdad: apoyada en el piso, cerrada y dentro del contorno con el que choca.
const blindado=cargar(leer('tanqueta'),{cajaBlanco,document},'tanqueta,CONTORNO_TANQUETA,VOLUMEN_TANQUETA,BOCA')
{
 const g=blindado.tanqueta(T,new T.Scene()),caja=new T.Box3().setFromObject(g),c=blindado.CONTORNO_TANQUETA
 assert.ok(Math.abs(caja.min.y)<.01&&caja.max.y>2.5&&caja.max.y<3.2,'alto '+caja.min.y+' '+caja.max.y)
 assert.ok(caja.max.x<=c.ancho+.12&&caja.min.x>=-c.ancho-.12,'ancho '+caja.max.x)
 assert.ok(caja.min.z>=-c.largo-.3&&caja.max.z<=c.largo+.3,'largo '+caja.min.z+' '+caja.max.z)
 // Las caras del casco miran hacia afuera: así el volumen con signo sale positivo.
 const P=g.getObjectByName('chapa').geometry.attributes.position,a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3()
 // Se mide desde el centro y cara por cara: una sola al revés deja un hueco a la vista.
 let volumen=0
 for(let i=0;i<P.count;i+=3){
  const [u,v,w]=[a,b,d].map((q,j)=>q.fromBufferAttribute(P,i+j).add(new T.Vector3(0,-1.5,-.3)))
  const parte=u.dot(v.cross(w))/6
  assert.ok(parte>-.02,'cara al revés '+i/3+': '+parte);volumen+=parte
 }
 assert.ok(volumen>15&&volumen<30,'volumen '+volumen)
}

function mundo({dificultad='normal',testigo=()=>true}={}){
 const scene=new T.Scene(),p={x:0,z:0,a:0,v:0,nivel:0},patrullas=[],m={linea:true,daño:0,tiros:0,dichos:[],miedo:[],p,patrullas,scene}
 const nueva=()=>{const g=new T.Group();scene.add(g);return g}
 const base=modelo=>({id:0,real:modelo||'duster1',contorno:{ancho:1,largo:2.4,centro:0,eje:1.4},detalles:[]})
 const {enemigos}=cargar(leer('enemigos'),{document,tr:(s,v)=>s,protagonista:()=>({raiz:nueva(),actualizar(){}}),PERSONA:'x',entradaCilindro,blocked:()=>false,tocaAuto:()=>false,
  sueloDePie:()=>0,lista:[],personajes:[],ARMAS:[{id:'glock17',clase:1,cadencia:.26,daño:30},{id:'r700',clase:2,cadencia:1.3,daño:150},{id:'beretta92',clase:1,cadencia:.28,daño:32},{id:'galil',clase:2,cadencia:.1,daño:40,auto:true}]},'enemigos')
 const {policia,DIFICULTAD}=cargar(leer('policia'),{tr:s=>s,rutaPolicial,arsenal:{plata:0,sumar(){}},pesos:String,basePatrulla:base,distintivosPatrulla:()=>null,document,patrullas,
  calleCercana:()=>[-5,'Prueba',0],bloqueo:()=>0,cabeAuto:()=>0,cajaBlanco,...blindado,posarMoto:q=>q.obj.position.set(q.x,0,q.z),
  motoPolicia:()=>{const obj=nueva();obj.userData={roja:{},azul:{}};return {ride:true,tipo:'moto',obj}}},'policia,DIFICULTAD')
 const salud={muerto:false,dañar(n){m.daño+=n}}
 m.malos=enemigos({T,scene,p,altura:()=>0,salud,despejado:()=>m.linea,alDisparar:()=>m.tiros++})
 m.ley=policia({T,scene,p,altura:()=>0,say:s=>m.dichos.push(s),hud:{appendChild(){}},salud,enemigos:m.malos,ruidos:{sirena:()=>({mover(){},parar(){}}),disparo(){m.tiros++}},
  despejado:()=>m.linea,accesible:()=>false,dificultad:()=>m.dificultad,testigo,asustar:(r,n)=>m.miedo.push([r,n])})
 m.dificultad=dificultad;m.D=DIFICULTAD
 m.crimen=(...t)=>t.forEach(q=>m.ley.crimen(q))
 m.correr=(t,cada)=>{for(let i=0;i<t/.02;i++){
  if(p.seat){p.x+=Math.sin(p.a)*p.v*.02;p.z-=Math.cos(p.a)*p.v*.02}
  cada?.();m.malos.actualizar(.02);m.ley.actualizar(.02,false)
 }}
 m.clases=()=>[...new Set(patrullas.map(q=>q.clase))].sort()
 return m
}

// Lo que nadie vio no da estrella; un robo y un tiro sí, y con estrellas ya encima todo cuenta.
{
 let hay=false
 const m=mundo({testigo:()=>hay})
 m.crimen('peaton','bajaPeaton');assert.equal(m.ley.estrellas,0)
 hay=true;m.crimen('peaton');assert.equal(m.ley.estrellas,1)
 m.ley.limpiar();hay=false;m.crimen('robo');assert.equal(m.ley.estrellas,1);m.crimen('bajaPeaton');assert.equal(m.ley.estrellas,2)
}
// Desde la tercera no basta con acumular delitos menores.
{
 const m=mundo()
 for(let i=0;i<60;i++)m.crimen('disparo','peaton');assert.equal(m.ley.estrellas,2)
 m.crimen('policia');assert.equal(m.ley.estrellas,3)
 m.crimen('bajaPolicia');assert.equal(m.ley.estrellas,3)
 m.crimen('bajaPolicia');assert.equal(m.ley.estrellas,4)
 m.crimen('bajaPolicia','bajaPolicia','bajaPolicia');assert.equal(m.ley.estrellas,4,'la quinta pide aguantar')
 m.correr(20);assert.equal(m.ley.estrellas,4)
 m.correr(8);assert.equal(m.ley.estrellas,5)
 assert.equal(m.dichos.filter(s=>s.startsWith('¡5')).length,1)
 m.ley.limpiar();m.crimen('bajaPolicia');assert.equal(m.ley.estrellas,3,'lo hecho se olvida al terminar la búsqueda')
}
// Cada estrella trae su unidad y asusta más lejos.
{
 const m=mundo()
 m.crimen('robo');m.correr(12);assert.deepEqual(m.clases(),['patrulla']);assert.equal(m.miedo.length,0)
 m.crimen('peaton');m.correr(12);assert.ok(m.clases().includes('moto'));assert.ok(m.miedo.every(([r])=>r===10)&&m.miedo.length>5)
 m.crimen('policia','bajaPolicia');m.correr(14);assert.ok(m.clases().includes('camioneta'))
 m.crimen('bajaPolicia','bajaPolicia','bajaPolicia','bajaPolicia','bajaPolicia');m.correr(70)
 assert.equal(m.ley.estrellas,5);assert.equal(m.patrullas.filter(q=>q.clase==='tanqueta').length,1)
 assert.equal(m.miedo.at(-1)[0],28)
 assert.ok(m.patrullas.length<=m.D.normal.cupo[5]+1);assert.ok(m.malos.lista.length<=16,m.malos.lista.length+' figuras')
 // La tanqueta gira la torreta y le pega sola al jugador.
 for(const e of m.malos.lista)e.dispara=()=>false
 const blindada=m.patrullas.find(q=>q.clase==='tanqueta')
 Object.assign(m.p,{x:blindada.x+20,z:blindada.z})
 m.daño=0;m.correr(12);assert.ok(m.daño>0,'la torreta no dispara')
 m.linea=false;m.correr(1);m.daño=0;m.correr(6);assert.equal(m.daño,0,'dispara a través de una pared')
 m.ley.limpiar();assert.equal(m.malos.lista.length,0);assert.equal(m.patrullas.length,0)
}
// El francotirador avisa con el láser antes de tirar y vuelve a empezar si lo pierden de vista.
{
 const m=mundo();m.crimen('bajaPolicia','bajaPolicia');assert.equal(m.ley.estrellas,4)
 let e
 for(let i=0;i<60&&!e;i++){m.correr(.5);e=m.malos.lista.find(q=>q.franco)}
 assert.ok(e,'no llega el francotirador')
 const d=Math.hypot(e.x,e.z);assert.ok(d>40&&d<70)
 for(const q of m.malos.lista)if(q!==e)q.dispara=()=>false
 m.malos.activar(e,true);m.tiros=0
 for(let i=0;i<70;i++)m.malos.actualizar(.02)
 assert.equal(m.tiros,0);assert.ok(e.mira>1&&e.laser)
 m.linea=false;for(let i=0;i<30;i++)m.malos.actualizar(.02)
 assert.equal(e.mira,0);assert.equal(e.laser.visible,false)
 m.linea=true;for(let i=0;i<110;i++)m.malos.actualizar(.02)
 assert.equal(m.tiros,1)
 const laser=e.laser;m.ley.limpiar();assert.equal(laser.parent,null)
}
// En carro y con tres estrellas aparece un retén adelante, atravesado, y no detrás.
{
 const m=mundo(),{p}=m;Object.assign(p,{seat:{},v:16});m.crimen('policia','bajaPolicia')
 let q;m.correr(40,()=>{const r=m.patrullas.find(o=>o.reten);if(r&&!q){q=r;assert.ok(p.z-r.z>70&&p.z-r.z<130);assert.ok(Math.abs(Math.sin(r.a))>.8);assert.equal(r.agentes.filter(e=>e.activo).length,2)}})
 assert.ok(q,'nunca hubo retén')
 assert.ok(!m.patrullas.includes(q)||Math.hypot(q.x-p.x,q.z-p.z)<171)
 assert.ok(m.patrullas.filter(o=>o.reten).length<=1)
}
// Una moto averiada a tiros bota a su agente; la moto vacía se guarda y se vuelve a usar.
{
 const m=mundo(),{p}=m;Object.assign(p,{seat:{},v:13});m.crimen('robo','peaton')
 m.correr(14);const q=m.patrullas.find(o=>o.clase==='moto');assert.ok(q&&!q.bajaron&&q.tomado)
 q.salud=0;m.correr(.1);assert.ok(q.bajaron&&!q.tomado&&q.agentes[0].tumbo&&q.agentes[0].activo)
 const obj=q.obj;m.ley.limpiar();assert.equal(obj.visible,false)
 m.crimen('robo','peaton');m.correr(14);assert.ok(m.patrullas.some(o=>o.obj===obj))
}
// Escaparse: más estrellas y más dificultad cuestan más, y salir de la zona de rastreo ayuda.
{
 const tiempo=(dificultad,delitos,lejos,chisme=false)=>{
  let hay=true;const m=mundo({dificultad,testigo:()=>hay});m.crimen(...delitos)
  m.ley.actualizar(.02,false);m.correr(9);m.linea=false;m.correr(1)
  hay=chisme
  if(lejos)m.p.x+=400
  let t=0;while(m.ley.estrellas&&t<400){m.malos.actualizar(.02);m.ley.actualizar(.02,false);t+=.02}
  assert.ok(t<400,'búsqueda eterna');return t
 }
 const una=['robo'],tres=['policia','bajaPolicia']
 const f=tiempo('tranquila',una,true),n=tiempo('normal',una,true),n3=tiempo('normal',tres,true),b3=tiempo('brava',tres,true),dentro=tiempo('normal',una,false)
 assert.ok(f<n&&n<n3&&n3<b3&&dentro>n*1.4,[f,n,n3,b3,dentro].join())
 // Aunque siempre haya un vecino mirando, la búsqueda se acaba.
 for(let i=0;i<4;i++)tiempo('brava',tres,true,true)
 console.log('Segundos para perderlos:',{tranquila1:f.toFixed(0),normal1:n.toFixed(0),normal3:n3.toFixed(0),brava3:b3.toFixed(0),normal1SinAlejarse:dentro.toFixed(0)})
}
console.log('Testigos, requisitos, unidades, francotirador, tanqueta, retén, motos y fuga verificados')
