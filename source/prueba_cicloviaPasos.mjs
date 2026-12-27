// Con la gente cruzando, los motores paran antes de la franja; los que van por la otra calzada o ya pasaron, siguen.
import assert from 'node:assert/strict'
import {cierre,cerrarCalzadas,esperaPaso} from '../dist/calzadaCerrada.js'
import {crearMovilidad} from '../dist/movilidad.js'
const cruce={x:0,z:0,u:0,v:-1,medio:3.2,semi:6,pare:true} // la gente va de sur a norte; los carros, de occidente a oriente
cerrarCalzadas(()=>false,null,null,[cruce])
assert.equal(esperaPaso(-40,0,1,0,2.3).toFixed(2),(40-3.2-2.2-2.3).toFixed(2))
assert.equal(esperaPaso(-40,0,-1,0,2.3),Infinity,'se aleja')
assert.equal(esperaPaso(0,40,0,-1,2.3),Infinity,'va paralelo a la ciclovía')
assert.equal(esperaPaso(-40,9,1,0,2.3),Infinity,'otra calle')
assert.equal(esperaPaso(-3,0,1,0,2.3),Infinity,'ya está pasando')
const m=crearMovilidad([],[]);m.cruces.length=0
for(const v0 of [4,9,14])for(const largo of [2.3,5.6]){
 const q={x:-54,z:0,a:Math.PI/2,marcha:v0,contorno:{largo,ancho:1,centro:0}}
 let v=v0;for(let t=0;t<25;t+=1/60){const tope=m.regular(q);v=Math.max(Math.min(v+3/60,Math.min(v0,tope)),v-7/60);q.marcha=v;q.x+=Math.min(v/60,q.hastaRojo)}
 assert.ok(q.x+largo<-3.2&&q.x+largo>-9&&v<.1,`paró en ${q.x.toFixed(1)} a ${v.toFixed(1)} m/s`)
}
cruce.pare=false
assert.equal(esperaPaso(-40,0,1,0,2.3),Infinity,'con PARE para la gente, pasan los carros')
// Paso abierto a los carros, pero con una fila quieta al otro lado: espera antes de la franja y sigue cuando se despeja.
const fila={x:7,z:0,a:Math.PI/2,marcha:0,contorno:{largo:2.3,ancho:1,centro:0},obj:{visible:true}}
const M=crearMovilidad([fila],[]);M.cruces.length=0
const q={x:-40,z:0,a:Math.PI/2,marcha:9,contorno:{largo:2.3,ancho:1,centro:0}}
let v=9;const andar=s=>{for(let t=0;t<s;t+=1/60){const tope=M.regular(q);v=Math.max(Math.min(v+3/60,Math.min(9,tope)),v-7/60);q.marcha=v;q.x+=Math.min(v/60,q.hastaRojo)}}
andar(12);assert.ok(q.x+2.3<-3.2&&v<.1,'no se mete si no cabe al otro lado: '+q.x.toFixed(1))
fila.x=40;andar(5);assert.ok(q.x>8,'arranca cuando se despeja: '+q.x.toFixed(1))
cerrarCalzadas(null);assert.equal(cierre.pasos,null)
console.log('Pasos de la ciclovía: los motores esperan a la gente y nadie más se detiene')
