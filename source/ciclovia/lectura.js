const {abs,floor,hypot,max,min}=Math
// Una línea: p [x,z,…] por el eje de la calzada cerrada; anchos y desnivel por punto; largo en m; `s` son metros
// desde el comienzo. En un cruce, `ancho` son metros a lo largo de la línea y `lados` por dónde sale la calle mirando en
// el rumbo `a`: 1 derecha, 2 izquierda, 3 ambos. Los `principal` tienen paso controlado; los demás van con valla.
// `ancho` es el semiancho útil más angosto del recorrido normal; `anchos` el de cada punto.
// La cota del piso es altura(x,z)+desnivel (puentes y deprimidos).
function abrir([id,d,w,y,c,q],tramo){
 const n=d.length/2,p=new Float32Array(2*n),s=new Float32Array(n),anchos=new Float32Array(n),desnivel=new Float32Array(n)
 let x=0,z=0,a=0,h=0,i=0,j=0
 for(let k=0;k<n;k++){
  x+=d[2*k];z+=d[2*k+1];p[2*k]=x/10;p[2*k+1]=z/10
  if(k)s[k]=s[k-1]+hypot(p[2*k]-p[2*k-2],p[2*k+1]-p[2*k-1])
  if(w[i]===k){a=w[i+1]/100-.4;i+=2}
  if(y[j]===k){h=y[j+1]/20;j+=2}
  anchos[k]=a;desnivel[k]=h
 }
 const l={id,tramo,p,s,anchos,desnivel,largo:s[n-1],ancho:[...anchos].sort((a,b)=>a-b)[floor(n*.1)],sentidos:2,cruces:[],pasa:q.map(v=>v/10)}
 for(let k=0;k<c.length;k+=3){const e=punto(l,c[k]/10,{});l.cruces.push({id:id+k/3,s:c[k]/10,x:e.x,z:e.z,a:e.a,ancho:c[k+1]/10,calzada:e.ancho,nombre:nombres[c[k+2]>>3],lados:c[k+2]>>1&3,principal:!!(c[k+2]&1)})}
 return l
}
// Escribe en `sal` el punto a `s` metros: x, z, rumbo a (hacia adelante), ancho útil, desnivel e índice del lado.
export function punto(l,s,sal){
 const S=l.s;let a=0,b=S.length-1
 s=max(0,min(l.largo,s))
 while(b-a>1){const m=a+b>>1;if(S[m]<=s)a=m;else b=m}
 const p=l.p,L=S[b]-S[a]||1,t=(s-S[a])/L,u=p[2*b]-p[2*a],v=p[2*b+1]-p[2*a+1]
 sal.x=p[2*a]+u*t;sal.z=p[2*a+1]+v*t;sal.a=Math.atan2(u,-v)
 sal.ancho=min(l.anchos[a],l.anchos[b]);sal.desnivel=l.desnivel[a]+(l.desnivel[b]-l.desnivel[a])*t;sal.i=a
 return sal
}
export const tramos=datos.map(([id,nombre,horario,lineas])=>{const t={id,nombre,horario,lineas:[]};t.lineas=lineas.map(l=>abrir(l,t));return t})
export const lineas=tramos.flatMap(t=>t.lineas)

// Índice de 32 m: en cada casilla, los lados que la tocan. Un lado es línea*4096+punto.
const lado=32,casillas=new Map(),clave=(i,j)=>i*4096+j
lineas.forEach((l,n)=>{for(let k=1;k<l.s.length;k++){
 const x=l.p[2*k-2],z=l.p[2*k-1],X=l.p[2*k],Z=l.p[2*k+1],r=max(l.anchos[k-1],l.anchos[k])+.5,L=hypot(X-x,Z-z)||1e-9
 for(let i=floor((min(x,X)-r)/lado);i<=floor((max(x,X)+r)/lado);i++)for(let j=floor((min(z,Z)-r)/lado);j<=floor((max(z,Z)+r)/lado);j++){
  // Sólo si el lado pasa cerca de la casilla: un tramo largo en diagonal no llena toda su caja.
  const cx=(i+.5)*lado,cz=(j+.5)*lado,t=max(0,min(1,((cx-x)*(X-x)+(cz-z)*(Z-z))/(L*L)))
  if(hypot(cx-x-(X-x)*t,cz-z-(Z-z)*t)>lado*.7072+r)continue
  const c=clave(i,j),g=casillas.get(c);g?g.push(n*4096+k):casillas.set(c,[n*4096+k])
 }
}})
const activas=new Uint8Array(lineas.length).fill(1)
// Hora de Bogotá en decimales: deja sólo los tramos abiertos a esa hora. Sin hora, todos. Dice si cambió alguna línea.
export function activar(hora=null){
 let cambio=false
 for(let n=0;n<lineas.length;n++){const [a,b]=lineas[n].tramo.horario,v=hora==null||hora>=a&&hora<b?1:0;if(v!==activas[n]){activas[n]=v;cambio=true}}
 return cambio
}
const enPaso=(l,s)=>{for(const c of l.cruces)if(c.principal&&abs(s-c.s)<c.ancho*.5)return true;return false}
const aOtroNivel=(l,s)=>{for(let k=0;k<l.pasa.length;k+=2)if(s>l.pasa[k]&&s<l.pasa[k+1])return true;return false}
// ¿El punto está en la calzada cerrada? Falso en los cruces principales y donde otra vía pasa por encima o por debajo.
export function enCiclovia(x,z,margen=0){
 const g=casillas.get(clave(floor(x/lado),floor(z/lado)))
 if(!g)return false
 let fuera=true
 for(let m=0;m<g.length;m++){
  const n=g[m]>>12,k=g[m]&4095
  if(!activas[n])continue
  const l=lineas[n],p=l.p,X=p[2*k-2],Z=p[2*k-1],u=p[2*k]-X,v=p[2*k+1]-Z,L=u*u+v*v
  const t=L?max(0,min(1,((x-X)*u+(z-Z)*v)/L)):0,a=x-X-u*t,b=z-Z-v*t,r=min(l.anchos[k-1],l.anchos[k])+.4+margen
  if(a*a+b*b>=r*r)continue
  const s=l.s[k-1]+(l.s[k]-l.s[k-1])*t
  if(enPaso(l,s))return false
  if(!aOtroNivel(l,s))fuera=false
 }
 return !fuera
}
// Líneas abiertas a menos de r de un punto. El arreglo es el mismo mientras no cambien.
let cercanas=[],marcas=new Int32Array(lineas.length),turno=0
const halladas=[]
export function cerca(x,z,r){
 turno++;halladas.length=0
 for(let i=floor((x-r)/lado);i<=floor((x+r)/lado);i++)for(let j=floor((z-r)/lado);j<=floor((z+r)/lado);j++){
  const g=casillas.get(clave(i,j));if(!g)continue
  for(let m=0;m<g.length;m++){
   const n=g[m]>>12,k=g[m]&4095
   if(marcas[n]===turno||!activas[n])continue
   const p=lineas[n].p,X=p[2*k-2],Z=p[2*k-1],u=p[2*k]-X,v=p[2*k+1]-Z,L=u*u+v*v,t=L?max(0,min(1,((x-X)*u+(z-Z)*v)/L)):0
   if((x-X-u*t)**2+(z-Z-v*t)**2<r*r){marcas[n]=turno;halladas.push(n)}
  }
 }
 halladas.sort(porNumero)
 let igual=halladas.length===cercanas.length
 for(let m=0;igual&&m<halladas.length;m++)igual=cercanas[m]===lineas[halladas[m]]
 if(!igual)cercanas=halladas.map(n=>lineas[n])
 return cercanas
}
const porNumero=(a,b)=>a-b
