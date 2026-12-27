// Ajustes a mano del casado, por trazo oficial («TRAMO.trazo») y metros de su recorrido.
// guias: [desde, hasta, lado, nombre]. lado 1: calzada cuyo tránsito va en el sentido del trazo; -1: en contra.
export const guias={
 // Boyacá de la Calle 44 sur a la 39B sur: el trazo va por el separador; sigue la calzada oriental del resto de la avenida.
 'TRM13.0':[[8150,null,1]],
 // Calle 170: calzada norte hasta la Carrera 14 y luego la sur. El trazo cruza 250 m más al occidente, pero ahí el
 // separador no tiene paso y en la 14 sí.
 'TRM04.3':[[2540,2825,1,/Calle 170/],[2940,null,-1]],
 // Avenida Tintal: calzada oriental.
 'TRM16.0':[[2380,3640,-1,/Carrera 89/],[520,2330,1,/Calle 12/]],
}
// Trechos fuera de la calle: [desde, hasta, semiancho] conserva el trazo oficial (paso de la Boyacá) y sin semiancho va
// por la ciclorruta (Alameda El Porvenir, entre la Avenida Tintal y la Calle 49 sur).
export const libres={'TRM03.1':[[[112,2222.1],[180,2227.6],2.5],[[180,2227.6],[191.4,2230.8],2.3],[[191.4,2230.8],null,3.6]],'TRM08.2':[[141,1684,3.7],[1684,null,2.1]],'TRM16.0':[[0,56,3],[3670,4752],[4830,7290]]}
// Trazos cortos que son sólo el empalme de otro.
export const uniones=[['TRM04.1','TRM04.2']]
// Muñones de cruce que ya cubre otra línea.
export const recortes={'TRM05.1':null}
// Multa para pasar en línea recta de una calzada a otra: alta donde hay una calle que las une y el trazo debe usarla.
export const saltos={'TRM04.3':90}
// Donde una cerca, una obra o una casa del juego muerde la calzada: [desde, hasta, corrimiento, semiancho], en el mapa.
export const corridas={
 'TRM01.0':[[[-4281,-2410],[-4279,-2510],-3,3.6]],
 'TRM03.1':[[[97.6,540],[103.7,800],.6,4.7]],
 'TRM09.0':[[[1964.2,8496],[1960.7,8525],-1.9,2]],
}
// Donde no se sigue a ras: la estación Avenida Primero de Mayo del metro ocupa la glorieta de la Carrera 50, y en la
// Calle 26 con Carrera 60 el trazo pasa de una calzada a la otra por encima de TransMilenio.
export const cortes={
 'TRM07.0':[[[-3037.5,10791],[-3045.5,10842]]],
 'TRM09.0':[[[-3092,5284],[-3106,5312]]],
 'TRM10.0':[[[-3094,5283],[-3119,5307]]],
}
// Trazo a mano entre dos distancias. 16: la alameda no tiene puente propio en el canal y usa el de la calle vecina.
// 04: paso del separador de la 170 en la Carrera 14.
export const desvios={'TRM04.3':[[2800,3230,[[-1818,-7972],[-1835.4,-7965.4],[-1856,-7951.7],[-1879,-7940.4],[-1886.7,-7930],[-1888,-7916],[-1915.8,-7905.6],[-2084.6,-7851]]]],'TRM16.0':[[4735,4822,[[-9592.7,8363.7],[-9598.7,8380],[-9599.4,8387.8],[-9594,8394.5]]]]}
// Séptima del centro. El trazo publicado la omite, pero la descripción oficial del tramo («Kr 7 entre Cl 10 y Cl 72, Cl 10
// entre Kr 7 y Kr 6») y los avisos de 2026 la incluyen. En el juego es peatonal: va entre la ciclorruta y el andén.
// Calle 92, calzada sur, entre las carreras 7 y 15: el desvío de 2026 (ver `vigentes`).
export const agregados={'TRM03.2':[[1164.3,145.1],[1152,132.6],[1146.2,128.7],[1139,126.5],[1112,125.8],[896,125.3],[649,124.8],[384,123.8],[128,123.2],[94.8,123.2]],'TRM08.2':[[1641,7352],[1656,7437],[1664,7471],[1668.5,7489],[1670.5,7497],[1715.4,7692.3],[1720.4,7712.3],[1754.4,7896.4],[1762.5,7948.4],[1772.5,8006.4],[1776.5,8035.6],[1784.5,8124.6],[1793.5,8185.6],[1794.5,8204.8],[1804.5,8347.9],[1799.5,8463.3],[1789.5,8522.5],[1784.5,8570.3],[1774.5,8717.2],[1772.5,8743.3],[1758.5,8898.3],[1750.5,8926],[1748,8973],[1748,9004],[1752,9017],[1761,9024.5],[1780,9025.7],[1868,9032.8]]}
// La Carrera 15 termina a nivel sobre la Calle 72, que ahí va por un deprimido. Para unir las dos ciclovías la línea
// sigue por la calzada lateral y llega a la 72 donde ésta ya salió a la superficie. La lateral deja 2 m entre el andén y
// el muro de la zanja, y al final nada: la franja ocupa también el borde del andén y la esquina, con los bolardos por el
// medio. Por eso va aparte (`libres`) y levantada (`alzas`: desde, hasta, metros).
export const prolongaciones={'TRM03.1':[[33.2,2212.3],[112,2222.1],[122,2221.8],[131,2222.45],[140,2223.5],[149,2224.4],[155,2225.1],[161,2225.9],[166,2226.35],[170,2226.8],[176,2227.6],[180,2227.6],[184.4,2227.75],[188,2228.8],[191.4,2230.8],[196,2233.5],[203,2236],[212,2237.35]]}
export const alzas={'TRM03.1':[[[122,2221.8],[165,2226.2],.05],[[167,2226.5],[191,2230.6],.1]]}
// Obras de la Séptima: desde el 7 de junio de 2026 la ciclovía no va por la Séptima entre las calles 92 y 116, «hasta
// nuevo aviso», y pasa a la Carrera 15 por la calzada sur de la Calle 92 (IDRD y Secretaría de Movilidad, 5-jun-2026).
// La Calle 116 empieza entonces en la Carrera 9. Parte del trazo publicado que sigue vigente: [desde, hasta], en el mapa.
// Cuando reabran, basta con quitar estas dos entradas y la de 'TRM03.2'.
export const vigentes={'TRM03.0':[null,[1164.3,145.1]],'TRM02.0':[[685,-2557],null]}
export function vigente(l,[a,b]){
 const parte=(l,[x,z],fin)=>{
  let m=1e9,q=1,n
  for(let k=1;k<l.length;k++){const [c,d]=l[k-1],u=l[k][0]-c,v=l[k][1]-d,t=Math.max(0,Math.min(1,((x-c)*u+(z-d)*v)/(u*u+v*v||1))),e=Math.hypot(x-c-u*t,z-d-v*t);if(e<m){m=e;q=k;n=[c+u*t,d+v*t]}}
  return fin?[...l.slice(0,q),n]:[n,...l.slice(q)]
 }
 if(b)l=parte(l,b,true)
 return a?parte(l,a,false):l
}
// Bocas que con el desvío quedan sin salida para los carros aunque haya semáforo: van con valla y no como paso. [x, z, por
// dónde sale la calle: 1 derecha, 2 izquierda]. La Séptima al norte del empalme y la 92 al occidente de la Carrera 15.
export const cerrados={'TRM03.2':[[1164.3,145.1,1]],'TRM03.1':[[94.8,123.2,1]]}
