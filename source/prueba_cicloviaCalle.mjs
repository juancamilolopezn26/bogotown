// node source/prueba_cicloviaCalle.mjs
// La calle en ciclovía sobre una red sintética: una avenida de doble calzada con separador (la que se cierra es |x|<3,6, al
// oriente hay separador hasta 6 m y luego otra calzada), con bocacalles al occidente y un cruce regulado de dos calzadas.
// Cada bocacalle queda cerrada, nada pisa la otra calzada, la cinta y la paleta cambian con el paso, y al irse no queda nada.
import assert from 'node:assert/strict'
import {mkdtemp,copyFile,writeFile,rm,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {gunzipSync} from 'node:zlib'
const base=new URL('../dist/',import.meta.url),tmp=await mkdtemp(join(tmpdir(),'cicloviaCalle-')),{abs,hypot,max,min}=Math
const stubs={
 'package.json':'{"type":"module"}',
 // Calles que cruzan: bocacalles de 7 m al occidente en z=-60 y -140; avenida doble en z=-230 y -246, a todo lo ancho.
 'espacio.js':`const {abs,max,min}=Math
export const calleCercana=(x,z)=>{let d=max(abs(x)-4,-4);d=min(d,abs(x-9.5)-3.5)
 for(const c of [-60,-140])if(x<0)d=min(d,abs(z-c)-3.5)
 for(const c of [-230,-246])d=min(d,abs(z-c)-4)
 return [d,'Avenida Prueba',0]}
export const bloqueo=(x,z,r)=>globalThis.__descargando?2:x-r<-14&&abs(z+60)>4&&abs(z+140)>4?1:0`,
 'letrasTrazo.js':'export const trazar=()=>({ancho:1,piezas:[]})',
 'viaductos.js':'export const offsetPuente=()=>0',
 'desniveles.js':'export const offsetPaso=()=>0,pasoDeRuta=()=>0'
}
// Lienzo de mentira: la lámina sólo se dibuja en el navegador.
const k=new Proxy({},{get:(_,n)=>n==='canvas'?{}:()=>{},set:()=>true})
globalThis.document={createElement:()=>({getContext:()=>k,width:0,height:0})}
try{
 await Promise.all([
  ...['cicloviaCalle','cicloviaFlujo','BufferGeometryUtils','three.module.min','three.core.min'].map(n=>copyFile(new URL(n+'.js',base),join(tmp,n+'.js'))),
  ...Object.entries(stubs).map(([n,s])=>writeFile(join(tmp,n),s))
 ])
 const cargar=n=>import(pathToFileURL(join(tmp,n+'.js'))),T=await cargar('three.module.min'),{calle,planear,abrirGente,TURNO}=await cargar('cicloviaCalle'),{RETIRO,regulados}=await cargar('cicloviaFlujo')
 const cruce=(z,ancho,principal,lados)=>({s:-z,x:0,z,a:0,ancho,nombre:'Calle '+-z,principal,lados})
 const linea={id:'TRM08x',tramo:{id:'TRM08'},p:new Float32Array([0,0,0,-600]),ancho:3.6,cruces:[cruce(-60,7,false,2),cruce(-140,7,false,2),cruce(-230,8,true,3),cruce(-246,8,true,3)]}
 assert.equal(Object.keys(TURNO).length,16,'los 16 tramos tienen su gente')

 // El archivo de la gente: huesos y vértices en orden, todos con peso completo.
 const crudo=gunzipSync(await readFile(new URL('calle/cicloviaCalle.bin',base))),gente=abrirGente(crudo.buffer.slice(crudo.byteOffset,crudo.byteOffset+crudo.length))
 assert.equal(gente.modelos.length,8)
 for(const m of gente.modelos){
  assert.ok(m.indices/3<3600&&m.lejos/3<2000,m.clave+' pesa demasiado')
  for(let i=m.desde;i<m.desde+m.indices+m.lejos;i++)assert.ok(gente.indice[i]<m.vertices)
  assert.ok(m.alto>1.5&&m.alto<1.95,m.clave+' mide '+m.alto)
 }
 for(let i=0;i<gente.peso.length;i+=4)assert.equal(gente.peso[i]+gente.peso[i+1]+gente.peso[i+2]+gente.peso[i+3],255)
 assert.ok(gente.huesos.every(Number.isFinite))

 // --- Lo que se planea, toda la línea de una vez.
 const altura=()=>10,plan=planear(linea,0,600.1)
 const puntas=plan.cerradas.filter(c=>c.nombre==='Punta'),bocas=plan.cerradas.filter(c=>c.nombre!=='Punta')
 assert.equal(bocas.length,2,'dos bocacalles cerradas');assert.equal(puntas.length,2,'las dos puntas, donde la calle sigue')
 assert.equal(planear(linea,0,600.1,[linea,{id:'otra',ancho:3.6,p:new Float32Array([-90,-605,90,-605])}]).cerradas.filter(c=>c.nombre==='Punta').length,1,'donde empalma con otra ciclovía no hay valla')
 for(const c of bocas){
  assert.ok(c.x<-4.5&&c.x>-13,'la valla va en la bocacalle, no en la calzada')
  assert.ok(c.ancho>6&&c.ancho<7.4,'cubre la calle de lado a lado: '+c.ancho)
 }
 const via=(x,z)=>abs(z+230)<12||abs(z+246)<12
 for(const c of plan.cosas){
  assert.ok([c.x,c.z,c.a].every(Number.isFinite))
  assert.ok(c.x<5.9,c.que+' se mete a la otra calzada')
  if(!c.que.startsWith('puesto'))continue
  assert.ok(c.x<-4||c.x>4,'los puestos no van en la calzada')
 }
 // En la zona del cruce sólo hay lo de la raya de espera.
 const [g]=regulados(linea);assert.equal(regulados(linea).length,1,'las dos calzadas son un solo cruce')
 for(const c of plan.cosas)if(abs(c.x)<4)assert.ok(c.z>-(g.desde-RETIRO)-.01||c.z<-(g.hasta+RETIRO)+.01,c.que+' estorba en el cruce')
 const cintas=plan.cosas.filter(c=>c.cruce);assert.equal(cintas.length,4,'doble cinta a cada lado');assert.ok(cintas.every(c=>c.cruce===g.c))
 assert.ok(plan.cosas.filter(c=>c.que==='cono').length>35,'conos por toda la línea')
 assert.ok(plan.gente.filter(q=>q.cruce).length>=2,'un guardián a cada lado del cruce')
 for(const s of plan.solidos)assert.ok(s.r>0&&Number.isFinite(s.x+s.z)&&(s.X===undefined||Number.isFinite(s.X+s.Z)))
 assert.deepEqual(planear(linea,0,600.1),plan,'siempre igual')
 globalThis.__descargando=true;assert.equal(planear(linea,0,48),null,'sin calle cargada no se arma');delete globalThis.__descargando

 // --- Montado: dos rondas del cruce, caminar, irse y soltar.
 const scene=new T.Scene();let pasan=true
 const c=calle({T,scene,altura,traer:()=>new Promise(()=>{})}),p={x:0,z:-200};c.paso=x=>{assert.equal(x,g.c,'se pregunta por el cruce que manda');return pasan}
 const correr=n=>{for(let i=0;i<n;i++)c.actualizar(1/60,p)}
 const lista=[linea],solidos=c.solidos;c.mostrar(lista,p);correr(160)
 assert.ok(c.listo);const lleno=c.cuenta.piezas;assert.ok(lleno>40)
 const puestas=()=>c.cosas.filter(q=>q.cruce).map(q=>q.puesta)
 assert.deepEqual(puestas(),[false,false,false,false]);pasan=false;correr(30);assert.deepEqual(puestas(),[true,true,true,true],'con carros, cinta')
 assert.ok(c.solidos===solidos&&solidos.length>4,'el arreglo de sólidos es el mismo')
 for(let i=0;i<20;i++){c.mostrar(lista,p);correr(1)}
 assert.equal(c.cuenta.piezas,lleno,'mostrar otra vez no duplica')
 const lote=scene.children[0].children.find(m=>m.isBatchedMesh);let tri=0
 for(const {vertexCount} of lote._geometryInfo)tri=max(tri,vertexCount/3)
 assert.ok(tri<9000,'la pieza más pesada tiene '+tri+' triángulos')
 p.z=-560;correr(400);c.mostrar([],p);correr(30);assert.equal(c.cuenta.piezas,0);assert.equal(solidos.length,0)
 assert.equal(lote.instanceCount,0,'las piezas se devuelven al lote')
 c.liberar();assert.equal(scene.children.length,0)
 // En lo angosto no hay nada en la mitad (salvo la valla3, que cierra la punta): ni valla con menos de 2,9 m de semiancho ni cono con menos de 2,4.
 for(const [w,que] of [[2,/^(valla[0-2]|cono)/],[2.6,/^valla[0-2]/]]){
  const fina={...linea,id:'fina'+w,ancho:w,anchos:new Float32Array([w,w]),cruces:[]}
  const mal=planear(fina,0,600.1).cosas.filter(q=>que.test(q.que)&&Math.abs(q.x-linea.p[0])<w*.5)
  assert.equal(mal.length,0,`semiancho ${w}: ${mal.length} ${mal[0]?.que} en la mitad`)
 }
 console.log('Calle en ciclovía:',lleno,'piezas alrededor del cruce,',plan.cosas.length,'en 600 m,',plan.cosas.filter(q=>q.que.startsWith('puesto')).length,'puestos,',tri,'triángulos la más pesada')
}finally{await rm(tmp,{recursive:true,force:true})}
