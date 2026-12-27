// node source/prueba_cicloviaHorario.mjs
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {estado,festivo,hayCiclovia,horaBogota,pascua,suspendida} from '../dist/cicloviaHorario.js'

const en=(t,z='-05:00')=>new Date(t+z)
// Festivos publicados. Incluye el de la Virgen de Chiquinquirá (Ley 2578 de 2026), el lunes siguiente al 9 de julio.
const lista={
 2025:'1-1 1-6 3-24 4-17 4-18 5-1 6-2 6-23 6-30 7-20 8-7 8-18 10-13 11-3 11-17 12-8 12-25',
 2026:'1-1 1-12 3-23 4-2 4-3 5-1 5-18 6-8 6-15 6-29 7-13 7-20 8-7 8-17 10-12 11-2 11-16 12-8 12-25',
 2027:'1-1 1-11 3-22 3-25 3-26 5-1 5-10 5-31 6-7 7-5 7-12 7-20 8-7 8-16 10-18 11-1 11-15 12-8 12-25'
}
for(const [a,dias] of Object.entries(lista)){
 const r=[]
 for(let t=Date.UTC(a,0,1,17);t<Date.UTC(+a+1,0,1);t+=864e5){const d=new Date(t);if(festivo(d))r.push(d.getUTCMonth()+1+'-'+d.getUTCDate())}
 assert.equal(r.join(' '),dias,a)
}
assert.equal(new Date(pascua(2026)).toISOString().slice(0,10),'2026-04-05')
assert.equal(new Date(pascua(2038)).toISOString().slice(0,10),'2038-04-25')

// Domingo 27 de diciembre de 2026: de siete a dos, al minuto.
const abre=(t,...r)=>estado(en(t),...r).abierta
assert.ok(!abre('2026-12-27T06:59:59')&&abre('2026-12-27T07:00')&&abre('2026-12-27T13:59:59')&&!abre('2026-12-27T14:00'))
assert.deepEqual(estado(en('2026-12-27T07:00')),{abierta:true,cierraEn:420,abreEn:null,motivo:'domingo',hora:7})
assert.equal(estado(en('2026-12-27T06:15')).abreEn,45)
assert.equal(estado(en('2026-12-27T06:15')).motivo,'temprano')
assert.equal(estado(en('2026-12-27T15:00')).motivo,'terminó')
// Calle 26: abre media hora antes.
assert.ok(abre('2026-12-27T06:30','real',[6.5,14])&&!abre('2026-12-27T06:29','real',[6.5,14])&&!abre('2026-12-27T06:30'))
// Festivo entre semana, día corriente y suspensiones.
assert.equal(estado(en('2026-12-08T10:00')).motivo,'festivo')
assert.equal(estado(en('2026-12-26T10:00')).motivo,'entre semana')
assert.equal(estado(en('2026-12-26T10:00')).abreEn,21*60)
for(const d of ['2026-12-25','2027-01-01','2022-12-25'])assert.ok(!abre(d+'T10:00')&&!hayCiclovia(en(d+'T10:00'))&&estado(en(d+'T10:00')).motivo==='suspendida')
suspendida.add('2026-12-27');assert.ok(!abre('2026-12-27T10:00'));suspendida.delete('2026-12-27');assert.ok(abre('2026-12-27T10:00'))
// Cambio de día y de año.
assert.equal(estado(en('2026-12-26T23:59')).abreEn,421)
assert.equal(estado(en('2026-12-31T23:59')).abreEn,1+2*1440+420)
assert.ok(!abre('2026-12-28T00:00')&&!abre('2026-12-27T00:00'))
// El mismo instante dicho desde otro lado del mundo, y con el reloj de la máquina en otro huso.
assert.ok(estado(en('2026-12-27T21:00','+09:00')).abierta)
assert.ok(!estado(en('2026-12-27T10:00','+14:00')).abierta)
assert.equal(horaBogota(en('2026-12-28T01:30','+14:00')),6.5)
for(const TZ of ['Pacific/Kiritimati','Pacific/Pago_Pago','Asia/Tokyo','Europe/Madrid','America/Bogota']){
 const s=execFileSync(process.execPath,['--input-type=module','-e',`import {estado} from ${JSON.stringify(new URL('../dist/cicloviaHorario.js',import.meta.url).href)};console.log(JSON.stringify(['2026-12-27T12:00Z','2026-12-27T18:59Z','2026-12-27T19:00Z','2026-07-13T15:00Z'].map(t=>estado(new Date(t)).abierta)))`],{env:{...process.env,TZ}})
 assert.equal(String(s).trim(),'[true,true,false,true]',TZ)
}
// Viernes Santo: festivo sin ciclovía. El jueves y el domingo sí hay.
for(const [jueves,viernes,domingo] of [['2025-04-17','2025-04-18','2025-04-20'],['2026-04-02','2026-04-03','2026-04-05'],['2027-03-25','2027-03-26','2027-03-28']]){
 assert.ok(abre(jueves+'T10:00')&&!abre(viernes+'T10:00')&&abre(domingo+'T10:00'),viernes)
}
// Modos del menú.
assert.ok(estado(en('2026-12-25T03:00'),'siempre').abierta&&!abre('2026-12-27T10:00','apagada'))
console.log('Horario de la ciclovía: festivos de 2025 a 2027, suspensiones y husos')
