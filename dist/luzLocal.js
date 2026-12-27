// La gente no recibe las lámparas de un interior, que van en los vértices del
// local (casaObra.js): mientras se está adentro se le cambia la luz del cielo.
export function luzLocal(T,scene){
 const cielo=scene.children.find(o=>o.isHemisphereLight),c=new T.Color(),s=new T.Color()
 let intensidad=0,puesta=NaN
 return {
  // Intensidad, color de arriba y color de abajo.
  poner(i,r,g,b,r2,g2,b2){
   if(!cielo)return
   // Si no es la que se puso aquí, la hora del día la cambió (render.js).
   if(cielo.intensity!==puesta){intensidad=cielo.intensity;c.copy(cielo.color);s.copy(cielo.groundColor)}
   puesta=cielo.intensity=i;cielo.color.setRGB(r,g,b);cielo.groundColor.setRGB(r2,g2,b2)
  },
  quitar(){
   if(cielo&&cielo.intensity===puesta){cielo.intensity=intensidad;cielo.color.copy(c);cielo.groundColor.copy(s)}
   puesta=NaN
  }
 }
}
