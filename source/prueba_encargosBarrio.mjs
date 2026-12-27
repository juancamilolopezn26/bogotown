// node source/prueba_encargosBarrio.mjs
// Los encargos por los barrios, de principio a fin con las reglas de verdad, y sus sitios contra el mapa.
import assert from 'node:assert/strict'
import {mkdtemp,writeFile,copyFile,rm} from 'node:fs/promises'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as T from '../dist/three.module.min.js'
const raiz=new URL('../dist/',import.meta.url),tmp=await mkdtemp(join(tmpdir(),'bogota-barrio-'))
class Elemento extends EventTarget{
 children=[];style={};classList={toggle(){},add(){},remove(){}};partes=new Map()
 appendChild(q){this.children.push(q)}
 querySelector(k){if(!this.partes.has(k))this.partes.set(k,new Elemento());return this.partes.get(k)}
}
globalThis.document={createElement:()=>new Elemento(),head:new Elemento(),body:new Elemento()}
globalThis.localStorage={getItem:()=>null,setItem(){}}
const {hypot,abs}=Math
try{
 await writeFile(join(tmp,'package.json'),'{"type":"module"}')
 for(const f of ['misiones','encargos','encargosBarrio','cupos','idioma','arsenal','leyendas'])await copyFile(new URL(f+'.js',raiz),join(tmp,f+'.js'))
 await writeFile(join(tmp,'cars.js'),'export const traffic=[]')
 await writeFile(join(tmp,'telefono.js'),'export const telefono=false')
 await writeFile(join(tmp,'personajes.js'),'export const puntoMini=()=>{}')
 const [{misiones},{BODEGAS,LARGO,KENNEDY,BOSA,encargosBarrio},{cupo,registrarLote},{arsenal}]=await Promise.all(['misiones','encargosBarrio','cupos','arsenal'].map(n=>import(join(tmp,n+'.js'))))
 const p={x:0,z:0,seat:null,v:0,a:0},hud=new Elemento(),avisos=[],lista=[],horas=[]
 let hora=16
 const gente={lista,abrir(){},soltar(){},crear(d){const q={...d,g:{visible:false},d:Infinity};lista.push(q);return q}}
 const m=misiones({T,scene:new T.Scene(),p,altura:()=>0,say:t=>avisos.push(t),hud,gente,entorno:{hora:()=>hora,ponerHora:h=>{hora=h;horas.push(h)}}})
 const panel=hud.children.find(h=>h.id==='mision'),charla=hud.children.find(h=>h.id==='charla')
 // El camión marcado es el NPR más cercano que siga en su muelle.
 const cerca=cupo(-7960,10190,1.18,{modelo:'nhr'}),lejos=cupo(-7990,10236,4.32,{modelo:'nhr'}),deCola=cupo(-7950,10187,-.36,{modelo:'nhr'}),furgon=cupo(-7940,10200,0,{modelo:'kangoo'})
 registrarLote({id:'prueba',cupos:[lejos,deCola,cerca,furgon]})
 let t=0
 const pasar=(s,dt=.1)=>{for(let i=0;i<s/dt-1e-6;i++)m.actualizar(dt,t+=dt*1000)}
 const ir=(q,v=0)=>{p.x=q.x;p.z=q.z;p.v=v;if(p.seat){p.seat.x=q.x;p.seat.z=q.z}}
 const camion=()=>({real:'nhr',salud:100,x:cerca.x,z:cerca.z})
 const dada=lista.find(q=>q.m?.id==='corabastos')
 const aceptar=()=>{p.seat=null;ir(dada);dada.alHablar();charla.querySelector('.si').onclick({stopPropagation(){}});pasar(.1)}
 const subir=()=>{p.seat=camion();pasar(.1)}
 const cargarTodo=()=>{for(const b of BODEGAS){ir(b);pasar(3.2)}}
 const meta=()=>m.puntos().map(q=>q.nombre)

 // De principio a fin, sin un golpe.
 aceptar();assert.equal(hora,5.5,'empieza de madrugada');assert.deepEqual([m.puntos()[0].x,m.puntos()[0].z],[cerca.x,cerca.z])
 cerca.vacio=true;pasar(.1);assert.equal(m.puntos()[0].x,lejos.x,'si se llevan ese camión, marca otro');cerca.vacio=false
 p.seat={real:'twingo',salud:100};pasar(.1);assert.match(panel.innerHTML,/Aquí no cabe la carga/);assert.equal(meta()[0],'El camión')
 subir();assert.deepEqual(meta(),['Bodega 5','Bodega 6','Bodega 7'])
 ir(BODEGAS[1],6);pasar(5);assert.equal(meta().length,3,'pasar andando no carga')
 ir(BODEGAS[1]);pasar(2);assert.match(panel.innerHTML,/Cargando \d+ %/);p.v=5;pasar(.1);p.v=0;pasar(2);assert.equal(meta().length,3,'arrancar antes de tiempo reinicia')
 pasar(1.2);assert.deepEqual(meta(),['Bodega 5','Bodega 7']);assert.match(avisos.at(-1),/Mazorca/)
 ir(BODEGAS[0]);pasar(3.2);ir(BODEGAS[2]);pasar(3.2);assert.deepEqual(meta(),[KENNEDY.nombre])
 const [efrain,edilma]=['Don Efraín','Doña Edilma'].map(n=>lista.find(q=>q.nombre===n))
 assert.ok(efrain.activo()&&!edilma);assert.ok(hora>=5.5&&hora<5.7)
 ir({x:-7800,z:10700},13);pasar(110);assert.match(panel.innerHTML,/Frescura 92 %/)
 // Bajarse un momento no pierde la carga: la columna señala el camión.
 const auto=p.seat;p.seat=null;p.x+=20;pasar(20);assert.deepEqual(meta(),['El camión']);assert.match(panel.innerHTML,/Vuelve al camión · 40 s/);p.seat=auto
 ir(KENNEDY);pasar(2.7);assert.deepEqual(meta(),[BOSA.nombre])
 // Quien recibió no desaparece en la cara del jugador.
 efrain.g.visible=true;efrain.d=20;assert.ok(efrain.activo());efrain.d=200;assert.ok(!efrain.activo())
 const doña=lista.find(q=>q.nombre==='Doña Edilma');assert.ok(doña.activo())
 ir({x:-8800,z:12300},13);pasar(300);assert.equal(hora,6.5,'llega amaneciendo');assert.ok(horas.every((h,i)=>!i||h-horas[i-1]<.06&&h>horas[i-1]))
 ir(BOSA);pasar(2.7);assert.ok(!m.activa);assert.match(avisos.at(-1),/Misión cumplida/)
 const limpio=arsenal.plata;assert.ok(limpio>47000&&limpio<54000,'pagó '+limpio);assert.equal(hora,6.5)

 // Cada golpe cuenta una vez, baja la frescura y con ella la paga.
 const otra=()=>{const n=lista.findIndex(q=>q.m?.id==='corabastos');hora=16;return lista[n]}
 otra();aceptar();subir();cargarTodo();ir({x:-7800,z:10700},10)
 m.choque(2.5);pasar(.1);assert.match(panel.innerHTML,/Frescura 100 %/,'un roce no daña')
 for(let i=0;i<5;i++)m.choque(8);pasar(.1);assert.match(panel.innerHTML,/Frescura 93 %/)
 for(let i=0;i<3;i++){pasar(1);m.choque(20)}
 ir(KENNEDY);pasar(2.7);ir(BOSA);pasar(2.7);const golpeado=arsenal.plata-limpio;assert.ok(golpeado<limpio-3000&&golpeado>24000,'pagó '+golpeado)

 // Lo que lo hace fallar. La hora vuelve a donde estaba.
 const falla=(hacer,motivo)=>{otra();aceptar();subir();cargarTodo();ir({x:-7800,z:10700},10);hacer();assert.ok(!m.activa,String(motivo));assert.match(avisos.at(-1),motivo);assert.equal(hora,16)}
 falla(()=>{p.seat.salud=0;pasar(.1)},/averiado/)
 falla(()=>{p.seat=null;pasar(61)},/sola/)
 falla(()=>{p.seat=null;p.x+=2000;pasar(.1)},/sola/)
 falla(()=>{for(let i=0;i<9;i++){m.choque(30);pasar(1)}},/dañada/)
 falla(()=>m.fallar('Te capturaron'),/capturaron/)
 // Quien puso otra hora a mitad de camino se queda con la suya.
 otra();aceptar();subir();cargarTodo();hora=12;ir({x:-7800,z:10700},10);pasar(40);assert.equal(hora,12);m.fallar('x');assert.equal(hora,12)
 assert.equal(arsenal.plata,limpio+golpeado)

 // ---- Los sitios contra el mapa: se para en la calle y nadie espera sobre la calzada ----
 const vias=(x,z)=>{const o=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){let d;try{d=JSON.parse(gunzipSync(readFileSync(new URL('ciudad/urbana/'+(Math.round(x/256)+i)+'_'+(Math.round((z+115)/256)+j)+'.bin',raiz))))}catch{continue}
  for(const v of d[0])for(let k=1;k<v[3].length;k++){const [a,b]=[v[3][k-1],v[3][k]].map(q=>[q[0]/10,q[1]/10]),u=b[0]-a[0],w=b[1]-a[1],s=Math.max(0,Math.min(1,((x-a[0])*u+(z-a[1])*w)/(u*u+w*w||1)));o.push([hypot(x-a[0]-s*u,z-a[1]-s*w)-v[0]/200,v[2]])}}
  return o.sort((a,b)=>a[0]-b[0])[0]}
 for(const [q,calle] of [[KENNEDY,'Calle 42 Sur'],[BOSA,'Carrera 80H']]){const [d,n]=vias(q.x,q.z);assert.ok(d<-.8&&n===calle,q.nombre+': '+n+' a '+d.toFixed(1))}
 for(const q of [encargosBarrio[0].personaje,efrain,doña]){const [d]=vias(q.x,q.z);assert.ok(d>.8,q.nombre+' en la calzada: '+d.toFixed(1))}
 for(const [q,e] of [[KENNEDY,efrain],[BOSA,doña]])assert.ok(hypot(q.x-e.x,q.z-e.z)<10,'quien recibe está al lado')
 // En la bodega se para en la vía interna, sin quedar encima de un camión parqueado.
 const {bodegas,giroCo,anchoCo,largoCo,camiones}=await import('../dist/plazasMercadoDatos.js')
 assert.deepEqual(LARGO,[Math.cos(giroCo),Math.sin(giroCo)])
 assert.ok(camiones.some(c=>c[3]==='nhr'&&hypot(c[0]+7979.4,c[1]-10197.7)<.5&&abs(Math.sin(c[2])*LARGO[0]-Math.cos(c[2])*LARGO[1])>.7),'el camión de reserva existe')
 for(const q of BODEGAS){
  const suyas=bodegas.filter(b=>'Bodega '+b[3]===q.nombre).map(b=>{const x=q.x-b[1],z=q.z-b[2],c=Math.cos(giroCo),s=Math.sin(giroCo);return [abs(x*c+z*s)-largoCo/2,abs(-x*s+z*c)-anchoCo/2]})
  assert.ok(suyas.some(([u,v])=>u<4&&v>2&&v<24),q.nombre+' queda lejos: '+suyas)
  assert.ok(camiones.every(c=>hypot(c[0]-q.x,c[1]-q.z)>4.5),q.nombre+' cae sobre un camión')
 }
 console.log('El ajiaco: '+limpio+' sin golpes, '+golpeado+' golpeado; carga, frescura, amanecer, fallas y sitios')
}finally{await rm(tmp,{recursive:true,force:true})}
