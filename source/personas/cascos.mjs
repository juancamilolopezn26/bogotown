// Cascos de los pilotos del tráfico, pegados a la cabeza de cada figura (ciclovia.mjs trafico). Los colores salen de unos cuadritos
// lisos al pie de la lámina; los del casco se tiñen por persona.
const {abs,cos,sin,PI,max,min,hypot}=Math
// Nombre, gris (0 a 255) y si recibe el tinte.
export const CUADROS=[['casco',128,1],['visera',52,0],['negro',34,0],['gris',96,0],['blanco',222,0]]
export const cuadrado=([,gris,tinte])=>[gris,128,128,tinte?255:0]
const cual=n=>CUADROS.findIndex(c=>c[0]===n)
const mezcla=(a,b,t)=>a+(b-a)*t
export function ponerCasco(g,tipo,piezas,sitio){
 const {cr}=g,o=[0,cr.y,cr.z],deCabeza=v=>v.w[0][0]===4&&v.w[0][1]>.5
 const punto=(p,n,c)=>{g.puntos.push({p,n,uv:[0,0],w:[[4,1]],I:0,isla:'casco',zona:'casco',final:sitio(cual(c))});return g.puntos.length-1}
 if(tipo==='moto'){
  // Cerrado: la cabeza no se ve, así que no se dibuja.
  const tri=[];for(let t=0;t<g.tri.length;t+=3)if(!g.tri.slice(t,t+3).every(i=>deCabeza(g.puntos[i])))tri.push(...g.tri.slice(t,t+3))
  g.tri=tri
  const X=cr.ancho+.043,Z=cr.largo+.038,arriba=cr.alto+.028,abajo=.178,AZ=20
  // Anillos de arriba abajo: altura, ancho y cuánto sale la quijada.
  const anillos=[[.985,.17,0],[.86,.52,0],[.6,.8,0],[.36,.94,0],[-.3,1,.01],[-.42,.985,.022],[-.72,.9,.026],[-1,.74,.016]]
  const lugar=(k,i)=>{
   const [h,r,sale]=anillos[k],a=2*PI*i/AZ,frente=max(0,-cos(a))
   return [X*r*sin(a),h*(h>0?arriba:abajo),Z*r*cos(a)*(cos(a)>0?.97:1)-sale*frente]
  }
  const cara=(a,b,c,d,color)=>{
   const id=[a,b,c,d].map(p=>{const n=[p[0]/X/X,p[1]/(p[1]>0?arriba:abajo*1.3)**2,p[2]/Z/Z],l=hypot(...n);return punto(p.map((x,k)=>x+o[k]),n.map(x=>x/l),color)})
   g.tri.push(id[0],id[1],id[2],id[0],id[2],id[3])
  }
  for(let k=0;k<anillos.length-1;k++)for(let i=0;i<AZ;i++){
   // El frente es −z: a mitad de la vuelta.
   const lejos=abs((i+.5)/AZ-.5)*360,visera=k===3&&lejos<=72,color=visera?'visera':k===3&&lejos<=90||k===6?'negro':'casco'
   cara(lugar(k,i),lugar(k+1,i),lugar(k+1,i+1),lugar(k,i+1),color)
  }
  for(let i=0;i<AZ;i++)g.tri.push(...[[0,arriba,0],lugar(0,i),lugar(0,i+1)].map(p=>punto(p.map((x,k)=>x+o[k]),[0,1,0],'casco')))
  return
 }
 // De bicicleta: el mismo de la ciclovía. El pelo que sobra se acomoda por dentro.
 const pieza=piezas.cascoUrbano,hueco=pieza.anclas.cabeza,k=max(.88,min(1.13,max(cr.ancho/hueco[0]*.97,cr.largo/hueco[2]*.97)))
 for(const v of g.puntos)if(deCabeza(v)&&v.p[1]>cr.y-.02){
  const r=v.p.map((x,i)=>(x-o[i])/(hueco[i]*k)),l=hypot(...r)
  if(l>.96){const t=max(0,min(1,(v.p[1]-cr.y+.02)/.03)),s=t*t*(3-2*t);v.p=v.p.map((x,i)=>o[i]+(x-o[i])*mezcla(1,.96/l,s))}
 }
 const {position:p,normal:n,color:c,acabado:a}=pieza.media.attributes,base=g.puntos.length
 for(let i=0;i<p.count;i++){
  const gris=(.3*c.getX(i)+.59*c.getY(i)+.11*c.getZ(i))**(1/2.2)*255
  punto([p.getX(i)*k+o[0],p.getY(i)*k+o[1],p.getZ(i)*k+o[2]],[n.getX(i),n.getY(i),n.getZ(i)],a.getX(i)>.5?'casco':gris<60?'negro':gris<160?'gris':'blanco')
 }
 for(const i of pieza.media.index.array)g.tri.push(base+i)
}
