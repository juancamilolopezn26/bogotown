import {cupo,registrarLote} from './cupos.js'
// Los vehículos criollos: chiva rumbera, Renault 4, jeep Willys y bicitaxi. Hay pocos, para que encontrarse uno sea un gusto:
// de vez en cuando sale alguno al tráfico y otros esperan parqueados donde uno los vería. transito.js los mueve.
// Nombre que ve el jugador y lo más que corre en el tráfico, en m/s.
export const fichas={
 chiva:['Chiva rumbera',8],renault4:['Renault 4',8.5],willys:['Jeep Willys',8],bicitaxi:['Bicitaxi',5.5]
}
export const nombreCriollo=q=>fichas[q?.real]?.[0]
// Barrio, modelo, puesto [x, z, rumbo] junto al andén y color. Los puestos salen de las reglas de parqueo en la vía
// (parqueados.js) y prueba_criollos.mjs revisa que sigan libres. Los cuatro primeros quedan en fila sobre la Calle 93A, junto al
// Parque de la 93, y el mapa lleva hasta ellos (muestra).
export const puestos=[
 ['Calle 93A','bicitaxi',[396,-135.1,1.572],0x1f6fb0],
 ['Calle 93A','renault4',[369.4,-135.1,1.571],0xb8432f],
 ['Calle 93A','willys',[389.2,-135.1,1.572],0x3d5a3a],
 ['Calle 93A','chiva',[379.4,-135.6,1.571],0xc8202c],
 ['Zona T','chiva',[565.3,1230.1,-1.5],0xc8202c],
 ['Chapinero','chiva',[464.7,3141.4,-1.503],0x1c6b3a],
 ['Restrepo','chiva',[-177,11444.7,-2.795],0xc8202c],
 ['Chapinero','renault4',[409.4,3336.3,-1.922],0xd9d2b8],
 ['Restrepo','renault4',[-89.6,11474,.336],0x2f5f8a],
 ['La Candelaria','renault4',[1770.3,8912.2,1.651],0xb8432f],
 ['Fontibón','renault4',[-8785.9,4922.5,-1.195],0x7a8f5a],
 ['Corabastos','willys',[-7883.4,10352.7,-1.306],0x8a2b22],
 ['San Cristóbal','willys',[1110.2,12755.4,1.961],0x3d5a3a],
 ['Ciudad Bolívar','willys',[-2488.9,16853.4,-1.873],0xc9a227],
 ['Suba','bicitaxi',[-6393.4,-4716.9,1.404],0x1f6fb0],
 ['Bosa','bicitaxi',[-9535.4,13286.7,.506],0xc93a2b],
 ['Kennedy','bicitaxi',[-7023,10940.7,.911],0x2c8a4b],
 ['Corabastos','bicitaxi',[-7896.6,10349.1,-1.306],0xe0a11b],
 ['Engativá','bicitaxi',[-10538,776.1,-.987],0x1f6fb0],
 ['Tunjuelito','bicitaxi',[-2296.5,13920.8,-1.529],0xc93a2b]
]
export const muestra=[364.5,-138.8,1.42,.03]
export const parqueaderos=puestos.map(([barrio,modelo,[x,z,a],color])=>registrarLote({id:'criollos.'+modelo+'.'+barrio,quieto:true,
 cupos:[cupo(x,z,a,{modelo,color,reservado:true,lejano:true})]}))
// Los que circulan (createCars). q.turno: puede salir a la calle.
export const criollos=[]
const BARRIO=1500,entre=(a,b)=>a+(b-a)*Math.random()
let espera=-1
// El bicitaxi trabaja en los barrios populares; por el Chicó sólo hay uno parqueado, de visita.
export function barrioDeBicitaxi(x,z){
 for(const [barrio,modelo,[X,Z]] of puestos)if(modelo==='bicitaxi'&&barrio!=='Calle 93A'&&(x-X)**2+(z-Z)**2<BARRIO*BARRIO)return true
 return false
}
export function turnosCriollos(p,dt){
 if(!criollos.length)return
 if(espera<0)espera=entre(5,25)
 espera-=dt
 if(espera>0)return
 let activos=0,libres=0
 const barrio=barrioDeBicitaxi(p.x,p.z)
 for(const q of criollos)if(q.turno||q.desplazado===true||q===p.seat)activos++;else if(q.real!=='bicitaxi'||barrio)libres++
 if(activos>=2||!libres){espera=5;return}
 let n=Math.floor(Math.random()*libres)
 for(const q of criollos){
  if(q.turno||q.desplazado===true||q===p.seat||q.real==='bicitaxi'&&!barrio||n--)continue
  q.turno=true;q.fiesta=q.real==='chiva';break
 }
 espera=entre(20,60)
}
export function reiniciarCriollos(){espera=-1;for(const q of criollos)q.turno=false}
