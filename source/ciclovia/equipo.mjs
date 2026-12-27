// Escribe source/ciclovia/equipo.bin, que source/personas/ciclovia.mjs empaca en dist/calle/ciclovia.bin: bicicletas, cascos, silla de niño, patines, patineta, morral, caramañola y correa.
// Uso: node source/ciclovia/equipo.mjs
import {writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {Taller,sombrear,soldar} from './taller.mjs'
import {bici,lejana,medidas} from './bicis.mjs'
import {accesorios} from './accesorios.mjs'
const salida=new URL('./equipo.bin',import.meta.url),piezas=[]
const num=o=>typeof o==='number'?Math.round(o*1e4)/1e4:Array.isArray(o)?o.map(num):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,num(v)])):o
function agregar(nombre,cerca,medio,lejos,anclas,o){sombrear(cerca,o);sombrear(medio,o);piezas.push({nombre,anclas:num(anclas),cerca:soldar(cerca),medio:soldar(medio),lejos:lejos&&soldar(lejos)})}
// La misma receta con el taller en nivel medio.
const enMedio=fn=>{Taller.medio=true;try{return fn()}finally{Taller.medio=false}}
for(const k in medidas){const {t,anclas}=bici(k);agregar(k,t.caras,enMedio(()=>bici(k).t.caras),lejana(k,anclas).caras,anclas)}
const medios=enMedio(accesorios)
for(const [k,{t,lejos,anclas,sombra}] of Object.entries(accesorios()))agregar(k,t.caras,medios[k].t.caras,lejos?.caras,anclas,sombra)
// Cabecera JSON y planos: posición int16 (1/16000 m), normal int8, color, acabado e índices.
const cabeza={v:1,escala:16000,piezas:{}},V=[],I=[]
for(const p of piezas){
 const nivel=q=>{const r={v:V.length,i:I.length,nv:q.v.length,ni:q.indice.length,partes:q.partes.map(x=>[x.parte,x.v,x.nv,x.i,x.ni])};V.push(...q.v);I.push(...q.indice);return r}
 cabeza.piezas[p.nombre]={anclas:p.anclas,cerca:nivel(p.cerca),medio:nivel(p.medio),...(p.lejos?{lejos:nivel(p.lejos)}:{})}
 console.log(p.nombre.padEnd(12),'cerca',p.cerca.indice.length/3,'tri',p.cerca.v.length,'vért','· medio',p.medio.indice.length/3,p.medio.v.length,'· lejos',(p.lejos?.indice.length??0)/3,'·',p.cerca.partes.map(x=>x.parte+':'+x.ni/3).join(' '))
}
const n=V.length,pos=new Int16Array(n*3),nor=new Int8Array(n*3),col=new Uint8Array(n*3),aca=new Uint8Array(n*4),ind=new Uint16Array(I)
V.forEach((v,i)=>{for(let j=0;j<3;j++){pos[j*n+i]=v[j];nor[j*n+i]=v[3+j];col[j*n+i]=v[6+j]}for(let j=0;j<4;j++)aca[j*n+i]=v[9+j]})
if(V.some(v=>Math.abs(v[0])>32767||Math.abs(v[1])>32767||Math.abs(v[2])>32767))throw Error('Fuera de escala')
let j=Buffer.from(JSON.stringify({...cabeza,n,ni:ind.length}));j=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)])
const largo=Buffer.alloc(4);largo.writeUInt32LE(j.length)
const crudo=Buffer.concat([largo,j,...[pos,ind,nor,col,aca].map(a=>Buffer.from(a.buffer))]),z=gzipSync(crudo,{level:9})
writeFileSync(salida,z);console.log((z.length/1024).toFixed(1)+' KB comprimido,',(crudo.length/1024).toFixed(0)+' KB abierto,',n,'vértices')
