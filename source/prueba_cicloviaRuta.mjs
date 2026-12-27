// node source/prueba_cicloviaRuta.mjs
import assert from 'node:assert/strict'
import {tramos,lineas,punto,cerca,enCiclovia,activar} from '../dist/cicloviaRuta.js'
import {casar,celda,celdasDe,crearRed} from './ciclovia/red.mjs'
import {agregados,vigente,vigentes} from './ciclovia/guias.mjs'
import {readFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
const {hypot,abs,cos,sin,min,max,round}=Math
const oficial=JSON.parse(readFileSync(new URL('ciclovia/ruta.geojson',import.meta.url))).features

// Los 16 tramos, con identificadores únicos y arreglos parejos.
assert.equal(tramos.length,16)
assert.equal(new Set(lineas.map(l=>l.id)).size,lineas.length)
for(const l of lineas){
 const n=l.s.length
 assert.ok(n>2&&l.p.length===2*n&&l.anchos.length===n&&l.desnivel.length===n&&l.sentidos===2,l.id)
 assert.ok([l.p,l.s,l.anchos,l.desnivel].every(a=>a.every(Number.isFinite)),l.id)
 for(let k=1;k<n;k++)assert.ok(l.s[k]>l.s[k-1],l.id+' s '+k)
 assert.ok(l.anchos.every(a=>a>1.3)&&l.ancho>1.5,l.id)
}

// Longitud contra lo oficial, por tramo y en total: 141,6 km publicados, menos la Séptima de la 92 a la 116 y la 116 de
// la 7 a la 9 (suspendidas por obras desde junio de 2026), más el desvío por la 92 y la Séptima del centro.
const xz=([lon,lat])=>{const n=(lat-4.6771797)*110585,e=(lon+74.0526848)*110954;return [-.4579*n+.889*e,-.889*n-.4579*e]}
const largo=l=>l.slice(1).reduce((s,p,k)=>s+hypot(p[0]-l[k][0],p[1]-l[k][1]),0)
let total=0,juego=0
tramos.forEach((t,k)=>{const o=oficial[k].geometry.coordinates.reduce((s,l,i)=>{const v=vigentes[t.id+'.'+i],p=l.map(xz);return s+largo(v?vigente(p,v):p)},0)+Object.entries(agregados).reduce((s,[c,l])=>s+(c.startsWith(t.id)?largo(l):0),0),j=t.lineas.reduce((s,l)=>s+l.largo,0);total+=o;juego+=j;assert.ok(abs(j-o)<o*.015+60,`${t.id}: ${round(j)} m contra ${round(o)}`)})
assert.ok(abs(juego/total-1)<.005)

// La línea, y su ancho útil a cada lado, sobre las calzadas de dist/ciudad.
const ejes=lineas.map(l=>Array.from({length:l.s.length},(_,k)=>[l.p[2*k],l.p[2*k+1]]))
const red=crearRed(celdasDe(ejes)),q={},reporte=[]
// La Séptima del centro es peatonal en el juego: no tiene calzada que comprobar.
const peatonal=l=>l.id==='TRM08c'
const dentro=(x,z)=>red.cerca(x,z,9).some(c=>c.d<=c.e.w+.06)
for(const t of tramos){
 let n=0,eje=0,lados=0
 for(const l of t.lineas)if(!peatonal(l))for(let s=1;s<l.largo;s+=4){
  punto(l,s,q);n++
  const a=q.ancho-.1,c=cos(q.a),v=sin(q.a),e=dentro(q.x,q.z)
  if(e)eje++
  if(e&&dentro(q.x+c*a,q.z+v*a)&&dentro(q.x-c*a,q.z-v*a))lados++
 }
 reporte.push([t.id,(100*eje/n).toFixed(1),(100*lados/n).toFixed(1)])
}
console.log(reporte.map(r=>r.join(' ')).join('\n'))
// El 16 deja la ciclorruta de la Alameda El Porvenir unos metros, por el pasto, para tomar el puente del canal.
for(const [id,e,w] of reporte)assert.ok(e>=(id==='TRM16'?98.5:99)&&w>=97,`${id}: ${e} % del eje y ${w} % del ancho en calzada`)

// Ningún pico: la línea no se devuelve en punta (8 m antes y 8 m después quedan a más de 8 m, o sea que ninguna esquina
// gira más de 120°), y donde gira más de 60° en menos de 6 m es esquina: las dos direcciones son de calles que están ahí.
const giro=(a,b)=>{const d=abs(a-b)%(2*Math.PI);return min(d,2*Math.PI-d)*180/Math.PI},r={}
const deCalle=(l,s)=>{punto(l,s,q);const u=sin(q.a),v=-cos(q.a);return red.cerca(q.x,q.z,12).some(({e})=>{const A=red.nodos[e.a],B=red.nodos[e.b];return abs((B.x-A.x)*u+(B.z-A.z)*v)/e.L>.88})}
const antes=[0,-2,-4,-6],despues=[6,8,10,12,14]
// Pasos trazados a mano fuera de una calle, en el mapa: separador de la Transversal 31, cruce de la Boyacá y pasto de la Alameda.
const aMano=[[-1610,10696],[-6112,6960],[-9580,8358]]
let esquinas=0
for(const l of lineas){
 let fin=-99
 for(let s=0;s<l.largo;s+=.5){
  if(s>8&&s<l.largo-8){punto(l,s-8,q);punto(l,s+8,r);assert.ok(hypot(q.x-r.x,q.z-r.z)>=7.9,`${l.id}: pico a los ${s} m`)}
  punto(l,s,q);const a=q.a;let g=0
  for(let d=.5;d<=6&&s+d<=l.largo;d+=.5){punto(l,s+d,r);g=max(g,giro(a,r.a))}
  if(g<=60||s<fin)continue
  esquinas++;fin=s+12
  punto(l,s+3,r)
  assert.ok(antes.some(d=>deCalle(l,s+d))&&despues.some(d=>deCalle(l,s+d))||aMano.some(([x,z])=>hypot(x-r.x,z-r.z)<20),`${l.id}: giro de ${round(g)}° a los ${s} m sin esquina`)
 }
}

// Donde una línea termina junto a otra se pasa de una a otra: tienen que estar a la misma altura. Si además hay otra más
// abajo o más arriba, sólo se admite cuando la línea ya sigue a nivel por otra (la Séptima sobre el deprimido de la 26).
let uniones=0
for(const l of lineas)for(const s of [0,l.largo]){
 punto(l,s,q);const {x,z,desnivel}=q,mal=[];let bien=0
 for(const m of lineas)if(m!==l){let d=1e9,y=0;for(let t=0;t<=m.largo;t+=1){punto(m,t,r);const e=hypot(r.x-x,r.z-z);if(e<d){d=e;y=r.desnivel}}
  if(d<14)abs(y-desnivel)<.4?bien++:mal.push(`${l.id} termina a ${d.toFixed(1)} m de ${m.id} con ${abs(y-desnivel).toFixed(1)} m de diferencia de altura`)}
 uniones+=bien;assert.ok(bien||!mal.length,mal.join('; '))
}

// Cruces en orden, dentro de la línea y sobre ella.
for(const l of lineas)l.cruces.forEach((c,k)=>{
 assert.ok(!k||c.s>l.cruces[k-1].s,l.id);assert.ok(c.s>-1&&c.s<l.largo+1&&c.ancho>3&&c.nombre)
 punto(l,c.s,q);assert.ok(hypot(q.x-c.x,q.z-c.z)<.2)
})

// enCiclovia: eje y borde sí, por fuera no; cruce principal no y bocacalle cerrada sí.
let fuera=0
for(const l of lineas)for(let s=5;s<l.largo;s+=37){
 punto(l,s,q)
 if(l.cruces.some(c=>c.principal&&abs(c.s-s)<c.ancho*.5+6)||l.pasa.some((v,k)=>!(k&1)&&s>v-6&&s<l.pasa[k+1]+6))continue
 // Otra línea abierta puede cruzar ésta con su propio paso principal.
 if(!enCiclovia(q.x,q.z)){fuera++;assert.ok(lineas.some(m=>m!==l&&m.cruces.some(c=>c.principal&&hypot(c.x-q.x,c.z-q.z)<c.ancho+8))||l.cruces.some(c=>c.principal&&hypot(c.x-q.x,c.z-q.z)<c.ancho+8),`${l.id} ${round(s)}`)}
}
for(const l of lineas)for(const c of l.cruces)if(c.principal)assert.equal(enCiclovia(c.x,c.z),false,l.id+' '+c.nombre)
assert.equal(enCiclovia(0,0),false);assert.equal(enCiclovia(1e6,-1e6),false)
const septima=lineas.find(l=>l.id==='TRM03a');punto(septima,700,q)
const lado=(d)=>enCiclovia(q.x+cos(q.a)*d,q.z+sin(q.a)*d)
assert.ok(lado(0)&&lado(q.ancho)&&lado(-q.ancho)&&!lado(q.ancho+1)&&!lado(-q.ancho-1))

// Ni la franja cerrada ni los anchos tocan un carril de TransMilenio, con 0,4 m de holgura, en toda la red. Donde un
// carril atraviesa la línea manda el cruce: ahí enCiclovia es falso. En los deprimidos se mira el paso de los buses.
globalThis.fetch=async p=>new Response(await readFile(new URL('../dist/'+String(p).split('?')[0],import.meta.url)))
const {cargarPagina,cargarRelieve}=await import('../dist/relieve.js'),{invasionTM}=await import('../dist/carrilTM.js'),{pasoDeRuta}=await import('../dist/desniveles.js')
await cargarRelieve()
const toca=(x,z,r)=>q.desnivel>2?false:q.desnivel<-.5?[[0,0],[r,0],[-r,0],[0,r],[0,-r]].some(([a,b])=>pasoDeRuta(x+a,z+b,q.a,true)<-.065):invasionTM(x,z,r)
let puntosTM=0,maloTM=[]
for(const l of lineas)for(let s=0;s<=l.largo;s+=1){
 punto(l,s,q);if(!(round(s)&31))await cargarPagina(q.x,q.z)
 if(l.cruces.some(c=>c.principal&&abs(c.s-s)<c.ancho*.5))continue
 const c=cos(q.a),v=sin(q.a),W=q.ancho+.4
 for(let d=-W;d<=W+.01;d+=W/8){const x=q.x+c*d,z=q.z+v*d;puntosTM++;if(toca(x,z,.4)&&(abs(d)<=q.ancho||enCiclovia(x,z)))maloTM.push(`${l.id} s ${s} lado ${d.toFixed(1)}`)}
}
assert.ok(puntosTM>1e6&&!maloTM.length,maloTM.length+' puntos sobre TransMilenio: '+maloTM.slice(0,40).join('; '))

// cerca: el mismo arreglo mientras no cambie, y activar deja sólo la Calle 26 antes de las siete.
punto(septima,700,q)
const A=cerca(q.x,q.z,200),B=cerca(q.x+3,q.z,200)
assert.ok(A===B&&A.includes(septima))
assert.equal(activar(),false);assert.equal(activar(6.75),true);assert.equal(activar(6.8),false);assert.ok(!enCiclovia(q.x,q.z)&&!cerca(q.x,q.z,200).length)
const c26=lineas.find(l=>l.id==='TRM10a');punto(c26,800,q);assert.ok(enCiclovia(q.x,q.z)&&cerca(q.x,q.z,50).includes(c26))
activar(14);assert.ok(!enCiclovia(q.x,q.z));activar();assert.ok(enCiclovia(q.x,q.z))

// Costo: se llama por carro y por cuadro.
let si=0;const N=2e6,t0=performance.now()
for(let k=0;k<N;k++)if(enCiclovia(1160+(k*7%200)-100,-2600+(k*13%5000)))si++
const ns=(performance.now()-t0)*1e6/N
assert.ok(ns<400,'enCiclovia tarda '+ns.toFixed(0)+' ns')
const t1=performance.now();for(let k=0;k<1e5;k++)cerca(1160,-2600+(k*13%5000),180)
console.log(`${lineas.length} líneas, ${(juego/1000).toFixed(2)} km (oficial ${(total/1000).toFixed(2)}); ${lineas.reduce((s,l)=>s+l.cruces.length,0)} cruces, ${lineas.reduce((s,l)=>s+l.cruces.filter(c=>c.principal).length,0)} principales; enCiclovia ${ns.toFixed(0)} ns, ${esquinas} esquinas, ${uniones} uniones; cerca ${((performance.now()-t1)/100).toFixed(1)} µs`)
