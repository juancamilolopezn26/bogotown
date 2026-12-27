// Taller de mallas del equipo de la ciclovía: tubos, tornos y pieles por secciones, con normales por ángulo de quiebre.
// Metros; y arriba, el frente es −z y la derecha +x. Cada vértice lleva su color, su acabado y la parte móvil a la que pertenece.
const {PI,cos,sin,hypot,round,abs,max,min,sqrt}=Math
export const suma=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
export const resta=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const punto=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unir=a=>{const l=hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]}
export const entre=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const lineal=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4}
// Curva suave que pasa por los puntos; cada tramo se parte en n.
export function curva(p,n=4){
 if(Taller.medio)n=n>2?2:1
 const s=[]
 for(let i=0;i<p.length-1;i++){
  const a=p[max(0,i-1)],b=p[i],c=p[i+1],d=p[min(p.length-1,i+2)]
  for(let j=0;j<n;j++){
   const t=j/n,u=t*t,v=u*t
   s.push(b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*u+(3*b[k]-a[k]-3*c[k]+d[k])*v)))
  }
 }
 s.push(p.at(-1));return s
}
export class Taller{
 // medio: la misma pieza con menos lados y sin lo que no se ve a unos metros.
 constructor(medio=Taller.medio){this.medio=medio;this.caras=[];this.parte=0;this.desde=[0,0,0];this.espejo=false;this.tinta(0x808080)}
 // Material de lo que sigue: color, rugosidad, metal y las máscaras de las dos pinturas.
 tinta(color,rug=.5,metal=0,uno=0,dos=0){
  this.mat={c:[color>>16&255,color>>8&255,color&255].map(lineal),a:[uno,rug,metal,dos]};return this
 }
 // Lo mismo a los dos lados del plano x=0.
 ambos(fn){fn(1);this.espejo=!this.espejo;fn(-1);this.espejo=!this.espejo;return this}
 // Pasa los triángulos de una pieza (terceras de puntos) con sus normales suaves hasta el ángulo de quiebre.
 pieza(tri,quiebre=40,matiz){
  if(this.medio){const L=[0,1,2].map(i=>{let a=9,b=-9;for(const t of tri)for(const p of t){a=min(a,p[i]);b=max(b,p[i])}return b-a}).sort((a,b)=>b-a);if(L[0]<.045||(L[0]<.07&&L[1]<.02))return this}
  const k=p=>round(p[0]*2e5)+','+round(p[1]*2e5)+','+round(p[2]*2e5),de=new Map(),limite=cos(quiebre*PI/180)
  const util=[]
  for(let t of tri){
   t=t.map(p=>suma(p,this.desde))
   if(this.espejo)t=[t[0],t[2],t[1]].map(p=>[-p[0],p[1],p[2]])
   const n=cruz(resta(t[1],t[0]),resta(t[2],t[0])),l=hypot(...n);if(l<1e-10)continue
   const f={t,n:n.map(v=>v/l),k:t.map(k),m:t.map((p,i)=>unir(resta(t[(i+1)%3],p)))}
   util.push(f);for(const q of f.k)de.has(q)?de.get(q).push(f):de.set(q,[f])
  }
  for(const f of util)this.caras.push({p:f.t,parte:this.parte,mat:this.mat,matiz:matiz&&f.t.map(p=>matiz(this.espejo?[-p[0]-this.desde[0],p[1]-this.desde[1],p[2]-this.desde[2]]:resta(p,this.desde))),
   n:f.t.map((p,i)=>{
    let s=[0,0,0]
    for(const g of de.get(f.k[i]))if(punto(g.n,f.n)>limite){
     const j=g.k.indexOf(f.k[i]),a=g.m[j],b=unir(resta(g.t[(j+2)%3],g.t[j]))
     s=suma(s,g.n,Math.acos(max(-1,min(1,punto(a,b)))))
    }
    return unir(s)
   })})
  return this
 }
 // Superficie por anillos de igual número de puntos. cerrado: el anillo da la vuelta.
 piel(anillos,{cerrado=true,tapas=[0,0],quiebre=40,doble=false,matiz}={}){
  const tri=[],n=anillos[0].length
  for(let i=0;i<anillos.length-1;i++)for(let j=0;j<(cerrado?n:n-1);j++){
   const a=anillos[i][j],b=anillos[i][(j+1)%n],c=anillos[i+1][j],d=anillos[i+1][(j+1)%n]
   tri.push([a,b,c],[b,d,c])
  }
  const tapa=(r,al)=>{for(let j=1;j<n-1;j++)tri.push(al?[r[0],r[j+1],r[j]]:[r[0],r[j],r[j+1]])}
  if(tapas[0])tapa(anillos[0],1);if(tapas[1])tapa(anillos.at(-1),0)
  if(doble)for(const [a,b,c] of tri.slice())tri.push([a,c,b])
  return this.pieza(tri,quiebre,matiz)
 }
 // Tubo por puntos. r: número, lista por punto, o pares [a lo largo de ref, al través].
 tubo(p,r,lados=6,{tapas=[1,1],ref=[1,0,0],quiebre=lados===4?50:360/lados+14,giro=0,matiz}={}){
  if(this.medio){if(lados>4){lados=lados>6?5:4;quiebre=100}if(tapas[0]&&tapas[1])tapas=[0,lados>4||giro?1:0]}
  const an=[];let nv=ref
  for(let i=0;i<p.length;i++){
   const t=unir(resta(p[min(p.length-1,i+1)],p[max(0,i-1)]))
   if(abs(punto(nv,t))>.98)nv=abs(t[1])>.9?[0,0,1]:[0,1,0]
   nv=unir(suma(nv,t,-punto(nv,t)))
   const b=cruz(t,nv),q=Array.isArray(r)?r[i]:r,[A,B]=Array.isArray(q)?q:[q,q]
   an.push(Array.from({length:lados},(_,j)=>{const a=(j+giro)/lados*2*PI;return suma(suma(p[i],nv,A*cos(a)),b,B*sin(a))}))
  }
  return this.piel(an,{tapas,quiebre,matiz})
 }
 // Sólido de revolución alrededor de x. Perfil [radio,x]: avanzando hacia +x la cara queda hacia afuera.
 torno(perfil,lados,{centro=[0,0,0],arco=[0,2*PI],quiebre=35,doble=false,matiz}={}){
  if(this.medio)lados=max(6,round(lados*.66))
  const lleno=arco[1]-arco[0]>2*PI-1e-6,n=lleno?lados:lados+1
  return this.piel(perfil.map(([r,x])=>Array.from({length:n},(_,j)=>{const a=arco[0]+(arco[1]-arco[0])*j/lados;return [centro[0]+x,centro[1]+r*cos(a),centro[2]+r*sin(a)]})),{cerrado:lleno,quiebre,doble,matiz})
 }
 // Caja con centro, medidas y giro alrededor de x (a) y chaflán en los cantos largos de z.
 caja([x,y,z],[w,h,d],a=0,bisel=0){
  if(this.medio)bisel=0
  const c=cos(a),s=sin(a),g=([X,Y,Z])=>[x+X,y+Y*c-Z*s,z+Y*s+Z*c];w/=2;h/=2;d/=2;const b=min(bisel,w,h)
  const r=b?[[w,-h+b],[w,h-b],[w-b,h],[-w+b,h],[-w,h-b],[-w,-h+b],[-w+b,-h],[w-b,-h]]:[[w,-h],[w,h],[-w,h],[-w,-h]]
  return this.piel([d,-d].map(q=>r.map(([X,Y])=>g([X,Y,q])).reverse()),{tapas:[1,1],quiebre:30})
 }
 // Un corte tras otro: secciones [z, puntos [x,y]].
 cortes(s,o){return this.piel(s.map(([z,p])=>p.map(([x,y])=>[x,y,z])),o)}
}
// Luz de cielo tapada, por vértice: rayos cortos contra la misma pieza. Oscurece rincones sin textura.
export function sombrear(caras,{rayos=40,alcance=.16,fuerza=.75,mismo=false}={}){
 const celda=.05,mapa=new Map(),K=(x,y,z)=>x*73856093^y*19349663^z*83492791
 const f=v=>Math.floor(v/celda)
 for(const c of caras){
  const lo=[0,1,2].map(i=>f(min(...c.p.map(p=>p[i])))),hi=[0,1,2].map(i=>f(max(...c.p.map(p=>p[i]))))
  c.e1=resta(c.p[1],c.p[0]);c.e2=resta(c.p[2],c.p[0]);c.v=0
  for(let x=lo[0];x<=hi[0];x++)for(let y=lo[1];y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++){const k=K(x,y,z);mapa.has(k)?mapa.get(k).push(c):mapa.set(k,[c])}
 }
 let vez=0;const ya=new Map()
 const dirs=Array.from({length:rayos},(_,i)=>{const u=(i+.5)/rayos,r=sqrt(u),a=i*2.399963;return [r*cos(a),r*sin(a),sqrt(1-u)]})
 const golpe=(o,d,c)=>{
  const p=cruz(d,c.e2),det=punto(c.e1,p);if(abs(det)<1e-14)return 9
  const t=resta(o,c.p[0]),u=punto(t,p)/det;if(u<0||u>1)return 9
  const q=cruz(t,c.e1),v=punto(d,q)/det;if(v<0||u+v>1)return 9
  const l=punto(c.e2,q)/det;return l>1e-4?l:9
 }
 for(const c of caras)c.s=c.p.map((p,i)=>{
  const n=c.n[i],k=p.map(v=>round(v*5e3))+'|'+n.map(v=>round(v*20))+c.parte;if(ya.has(k))return ya.get(k)
  const a=unir(abs(n[1])<.9?cruz(n,[0,1,0]):cruz(n,[1,0,0])),b=cruz(n,a),o=suma(p,n,.0012);let s=0
  for(const e of dirs){
   const d=suma(suma(a.map(v=>v*e[0]),b,e[1]),n,e[2]);let m=alcance;vez++
   for(let t=0;t<alcance+celda;t+=celda*.5){
    const q=suma(o,d,t),l=mapa.get(K(f(q[0]),f(q[1]),f(q[2])));if(!l)continue
    for(const g of l){if(g.v===vez||(mismo&&g.parte!==c.parte))continue;g.v=vez;const h=golpe(o,d,g);if(h<m)m=h}
    if(m<t)break
   }
   s+=sqrt(m/alcance)
  }
  s=1-fuerza*(1-s/rayos);ya.set(k,s);return s
 })
}
// Vértices únicos ordenados por parte, listos para guardar.
export function soldar(caras){
 const orden=caras.map((c,i)=>[c,i]).sort((a,b)=>a[0].parte-b[0].parte||a[1]-b[1]).map(c=>c[0]),ya=new Map(),v=[],indice=[],partes=[]
 for(const c of orden){
  let r=partes.at(-1);if(r?.parte!==c.parte)partes.push(r={parte:c.parte,v:v.length,i:indice.length,nv:0,ni:0})
  for(let i=0;i<3;i++){
   const s=(c.s?.[i]??1)*(c.matiz?.[i]??1),q=[...c.p[i].map(x=>round(x*16000)),...c.n[i].map(x=>round(x*127)),...c.mat.c.map(x=>min(255,round(x*s*255))),...c.mat.a.map(x=>round(x*255))]
   const k=c.parte+':'+q;let j=ya.get(k);if(j===undefined){ya.set(k,j=v.length);v.push(q);r.nv++}
   indice.push(j);r.ni++
  }
 }
 return {v,indice,partes}
}
