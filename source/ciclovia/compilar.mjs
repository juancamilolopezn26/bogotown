// Lleva los 16 tramos oficiales de la ciclovía a las calzadas del juego.
//
//   node source/ciclovia/compilar.mjs     (reescribe dist/cicloviaRuta.js)
//
// ruta.geojson: IDRD, «Ciclovía», datos abiertos de Bogotá, CC BY 4.0. Cada trazo se casa con la red vial de
// dist/ciudad y queda sobre el eje de la calzada que se cierra. Donde el trazo oficial va por el separador,
// `guias` dice cuál calzada es y por qué. En la Alameda El Porvenir, sin calle, va por la ciclorruta que dibuja el juego (`libres`).
import {readFileSync,writeFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {casar,celdasDe,crearRed,enLinea,medir} from './red.mjs'
import {agregados,alzas,cerrados,corridas,cortes,desvios,guias,libres,prolongaciones,recortes,saltos,uniones,vigente,vigentes} from './guias.mjs'
import {centroSemaforo,haySemaforo} from '../../dist/semaforosDatos.js'

globalThis.fetch=async p=>new Response(await readFile(new URL('../../dist/'+String(p).split('?')[0],import.meta.url)))
const {altura,cargarPagina,cargarRelieve}=await import('../../dist/relieve.js')
const {offsetPuente}=await import('../../dist/viaductos.js')
const {offsetPaso,pasoDeRuta}=await import('../../dist/desniveles.js')
const {invasionTM}=await import('../../dist/carrilTM.js')
const {hypot,abs,round,min,max,atan2,ceil,sqrt}=Math
const xz=([lon,lat])=>{const n=(lat-4.6771797)*110585,e=(lon+74.0526848)*110954;return [-.4579*n+.889*e,-.889*n-.4579*e]}
const datos=JSON.parse(readFileSync(new URL('ruta.geojson',import.meta.url)))
const oficiales=datos.features.map(({properties:p,geometry:g})=>({id:p.identificador_del_tramo,nombre:p.Nombre_Tramo,via:p['Dirección'],horario:p.Horario.match(/\d+:\d+/g).map(h=>{const [a,b]=h.split(':');return +a+b/60}),lineas:(g.type==='MultiLineString'?g.coordinates:[g.coordinates]).map(l=>l.map(xz))}))
for(const [clave,l] of Object.entries(agregados)){const [id,i]=clave.split('.');oficiales.find(t=>t.id===id).lineas[+i]=l}
for(const [clave,v] of Object.entries(vigentes)){const [id,i]=clave.split('.'),L=oficiales.find(t=>t.id===id).lineas;L[+i]=vigente(L[+i],v)}
for(const [clave,l] of Object.entries(prolongaciones)){const [id,i]=clave.split('.'),L=oficiales.find(t=>t.id===id).lineas;L[+i]=[...L[+i],...l]}
const red=crearRed(celdasDe(oficiales.flatMap(t=>t.lineas)))
await cargarRelieve()

// Vuelta en redondo sobre los mismos puntos: la deja el casado cuando el trazo se pasa de una esquina.
function sinRetrocesos(P){
 for(let seguir=true;seguir;){
  seguir=false
  for(let k=1;k<P.length-1;k++){const [a,b]=P[k-1],[c,d]=P[k],[e,f]=P[k+1],u=c-a,v=d-b,U=e-c,V=f-d,L=hypot(u,v)*hypot(U,V)
   if(L&&(u*U+v*V)/L<-.985&&!P[k+1][3]&&!P[k][3]){P.splice(k,1);seguir=true;break}
   if(!L){P.splice(k,1);seguir=true;break}
  }
 }
 return P
}
function esquinas(P){
 P=P.filter((p,k)=>!k||hypot(p[0]-P[k-1][0],p[1]-P[k-1][1])>.02)
 const R=[P[0]]
 for(let k=1;k<P.length-1;k++){
  const [a,b]=P[k-1],[x,z,w]=P[k],[c,d]=P[k+1],l=hypot(x-a,z-b),L=hypot(c-x,d-z),u=(x-a)/l,v=(z-b)/l,U=(c-x)/L,V=(d-z)/L,co=u*U+v*V
  if(co>.965){R.push(P[k]);continue}
  const q=min(5.5,l*.45,L*.45)
  for(const t of [0,.25,.5,.75,1]){const A=(1-t)**2,B=2*t*(1-t),C=t*t;R.push([A*(x-u*q)+B*x+C*(x+U*q),A*(z-v*q)+B*z+C*(z+V*q),t<.5?w:min(w,P[k+1][2]??w)])}
 }
 R.push(P.at(-1))
 return R
}
// TransMilenio sigue rodando: ni la franja ni su borde pisan su losa. En cada metro se mide cuánto hay libre a cada lado
// y la franja se centra en lo que queda. La erosión y el promedio usan la misma ventana, así que nunca se pasa de lo
// medido. Donde un carril atraviesa la línea no se angosta: es un cruce con paso, y `S.cruzaTM` guarda sus extremos.
const holgura=.55,ventana=8
const enTM=(x,z,a,y,r)=>y>2?false:y<-.5?[[0,0],[r,0],[-r,0],[0,r],[0,-r]].some(([u,v])=>pasoDeRuta(x+u,z+v,a,true)<-.065):invasionTM(x,z,r)
function apartarTM(S){
 const n=S.length,s=medir(S),dir=S.map((_,k)=>{const [a,b]=S[max(0,k-1)],[c,d]=S[min(n-1,k+1)],l=hypot(c-a,d-b)||1;return [(c-a)/l,(d-b)/l]})
 const libre=(k,lado)=>{const [x,z,w,y]=S[k],[u,v]=dir[k];for(let d=0;d<=w+.01;d+=.1)if(enTM(x-v*d*lado,z+u*d*lado,atan2(u,-v),y,holgura))return d-.1;return w}
 const I=S.map((_,k)=>libre(k,-1)),D=S.map((_,k)=>libre(k,1)),cruza=[]
 for(let k=0;k<n;k++)if(I[k]<0||D[k]<0){
  let a=k,b=k;while(b<n-1&&(I[b+1]<0||D[b+1]<0))b++
  const fin=b,toca=j=>I[j]<S[j][2]-.01||D[j]<S[j][2]-.01
  while(a>0&&toca(a-1)&&s[k]-s[a-1]<14)a--
  while(b<n-1&&toca(b+1)&&s[b+1]-s[fin]<14)b++
  cruza.push([s[a],s[b]]);for(let j=a;j<=b;j++)I[j]=D[j]=S[j][2]
  k=b
 }
 if(I.some((v,k)=>v<S[k][2]-.01)||D.some((v,k)=>v<S[k][2]-.01)){
  const suave=A=>{
   const corre=(f)=>S.map((_,k)=>{let a=k,b=k;while(a>0&&s[k]-s[a-1]<=ventana)a--;while(b<n-1&&s[b+1]-s[k]<=ventana)b++;return f(a,b)})
   const E=corre((a,b)=>{let m=1e9;for(let j=a;j<=b;j++)m=min(m,A[j]);return m})
   return corre((a,b)=>{let m=0;for(let j=a;j<=b;j++)m+=E[j];return m/(b-a+1)})
  }
  const i=suave(I),d=suave(D)
  S.forEach((p,k)=>{if(i[k]>p[2]-.02&&d[k]>p[2]-.02)return;const c=(d[k]-i[k])/2,[u,v]=dir[k];p[0]-=v*c;p[1]+=u*c;p[2]=(i[k]+d[k])/2})
 }
 S.cruzaTM=cruza
}
// Puntos cada metro con ancho y desnivel (la rampa se sigue de a poco, como el jugador); luego se quitan los que
// caen en línea recta.
// Pico: el casado llega hasta el nudo donde se juntan dos calzadas y se devuelve por la otra (giro de más de 120°). Se
// corta de un brazo al otro donde el asfalto de los dos todavía se toca.
function sinPicos(P){
 const punta=(sl,s,d)=>{const [a,b]=enLinea(P,sl,s-d),[c,e]=enLinea(P,sl,s+d);return hypot(c-a,e-b)}
 for(;;){
  const sl=medir(P),L=sl.at(-1);let peor=8,m=-1
  for(let s=8;s<L-8;s+=.5){const e=punta(sl,s,8);if(e<peor){peor=e;m=s}}
  if(m<0)return P
  const ancho=min(...P.filter((_,k)=>abs(sl[k]-m)<14).map(p=>p[2]??3.6)),w=min(ancho,4);let d=8
  while(d<25&&punta(sl,m,d)<1.9*w)d+=.25
  const a=max(0,m-d-5),b=min(L,m+d+5),corte=[a,m-d,m+d,b].map(s=>[...enLinea(P,sl,s).slice(0,2),ancho])
  P=[...P.filter((_,k)=>sl[k]<a-.3),...esquinas(corte),...P.filter((_,k)=>sl[k]>b+.3)]
 }
}
// Corre la línea hacia un lado (positivo, a la derecha) y la angosta entre dos puntos del mapa, con 8 m de transición.
function correr(P,lista){
 for(const [[a,b],[c,d],lado,w] of lista){
  const sl=medir(P),cerca=(x,z)=>{let m=1e9,r=0;for(let s=0;s<sl.at(-1);s+=1){const [X,Z]=enLinea(P,sl,s),e=hypot(X-x,Z-z);if(e<m){m=e;r=s}}return r}
  let s0=cerca(a,b),s1=cerca(c,d);if(s0>s1)[s0,s1]=[s1,s0]
  const pasos=[...new Set([...sl,...Array.from({length:ceil((s1-s0+16)/2)},(_,k)=>s0-8+k*2),s1+8].filter(s=>s>=0&&s<=sl.at(-1)))].sort((a,b)=>a-b),Q=[]
  let i=1
  for(const s of pasos){
   while(i<P.length-1&&sl[i]<s-1e-6)i++
   const [x,z,u,v]=enLinea(P,sl,s),f=max(0,min(1,(s-s0+8)/8,(s1+8-s)/8)),t=f*f*(3-2*f),W=min(P[i-1][2]??3.6,P[i][2]??3.6)
   Q.push([x-v*lado*t,z+u*lado*t,f>0?min(W,W+(w-W)*min(1,f*2)):W])
  }
  P=Q
 }
 return P
}
async function levantar(P,alza=[]){
 const sl=medir(P),L=sl.at(-1),S=[]
 let h=0
 const pasos=[...new Set([...sl.map(s=>round(s*100)/100),...Array.from({length:ceil(L)},(_,k)=>k)])].sort((a,b)=>a-b)
 let i=1
 for(const s of pasos){
  while(i<P.length-1&&sl[i]<s-1e-6)i++
  const [a0,b0]=P[i-1],[a1,b1]=P[i],l=sl[i]-sl[i-1]||1,t=min(1,(s-sl[i-1])/l),x=a0+(a1-a0)*t,z=b0+(b1-b0)*t,a=atan2(a1-a0,b0-b1)
  if(!(round(s)&15))await cargarPagina(x,z)
  const hondo=offsetPaso(x,z,a,min(h,0)),alto=offsetPuente(x,z,a,max(h,0))
  h=hondo<-.02?hondo:alto>.02?alto:0
  if(![x,z,h].every(Number.isFinite))throw Error('Punto roto a los '+s+' m: '+[x,z,h,P[i-1],P[i]])
  S.push([x,z,min(P[i-1][2]??3.6,P[i][2]??3.6),h])
 }
 for(const [a,b,m] of alza){
  const s=medir(S),cual=([x,z])=>s[S.reduce((k,p,i)=>hypot(p[0]-x,p[1]-z)<hypot(S[k][0]-x,S[k][1]-z)?i:k,0)],[d,e]=[cual(a),cual(b)]
  S.forEach((p,k)=>{p[3]=max(p[3],m*max(0,min(1,(s[k]-d)/1.5+1,(e-s[k])/1.5+1)))})
 }
 apartarTM(S)
 const guarda=new Uint8Array(S.length);guarda[0]=guarda[S.length-1]=1
 const partir=(a,b)=>{
  if(b-a<2)return
  const [x,z,w,y]=S[a],[X,Z,W,Y]=S[b],l=hypot(X-x,Z-z)||1e-9;let peor=0,q=-1
  for(let k=a+1;k<b;k++){const p=S[k],t=((p[0]-x)*(X-x)+(p[1]-z)*(Z-z))/(l*l),e=max(hypot(p[0]-x-(X-x)*t,p[1]-z-(Z-z)*t)/.12,abs(p[2]-w-(W-w)*t)/.08,abs(p[3]-y-(Y-y)*t)/.09);if(e>peor){peor=e;q=k}}
  if(!(peor<=1)){if(q<0)throw Error('Punto sin número')
   guarda[q]=1;partir(a,q);partir(q,b)}
 }
 partir(0,S.length-1)
 const R=S.filter((_,k)=>guarda[k]);R.cruzaTM=S.cruzaTM
 return R
}
// Calles que tocan o atraviesan la línea. Con semáforo de la red oficial cruzan carros con paso controlado; el
// resto es bocacalle cerrada con valla. A otro nivel (puente o deprimido) no hay cruce: queda en `pasa`.
const trazado=new Map()
const marcar=P=>{for(let k=1;k<P.length;k++){const [x,z]=P[k-1],[X,Z]=P[k],l=hypot(X-x,Z-z),n=ceil(l/4)||1;for(let q=0;q<=n;q++){const a=x+(X-x)*q/n,b=z+(Z-z)*q/n,c=round(a/8)+'_'+round(b/8);if(!trazado.has(c))trazado.set(c,[]);trazado.get(c).push([a,b])}}}
const cerrada=(x,z)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(trazado.get((round(x/8)+i)+'_'+(round(z/8)+j))?.some(([a,b])=>hypot(a-x,b-z)<3.2))return true;return false}
const prolongadas=()=>salida.flatMap(t=>t.lineas.filter(l=>prolongaciones[l.clave]).map(l=>l.P))
const ajena=(P,x,z)=>prolongadas().some(Q=>Q!==P&&Q.some((q,k)=>{if(!k)return false;const [a,b,w]=Q[k-1],u=q[0]-a,v=q[1]-b,t=max(0,min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1)));return hypot(x-a-u*t,z-b-v*t)<min(w,q[2])}))
function cruces(P,clave){
 const sl=medir(P),H=[],pasa=[]
 for(let k=1;k<P.length;k++){
  const [x,z,w,y]=P[k-1],[X,Z,,Y]=P[k],u=X-x,v=Z-z,l=hypot(u,v);if(l<.05)continue
  const vistos=new Set()
  for(let q=0;q<=l;q+=20)for(const {e} of red.cerca(x+u*min(1,q/l),z+v*min(1,q/l),24)){
   if(e.c<0||vistos.has(e.i))continue;vistos.add(e.i)
   const A=red.nodos[e.a],B=red.nodos[e.b],U=(B.x-A.x)/e.L,V=(B.z-A.z)/e.L,seno=abs(u*V-v*U)/l
   if(seno<.5)continue
   // Intersección con el eje, alargando la calle hasta el borde de la calzada.
   const den=u*V-v*U,t=((A.x-x)*V-(A.z-z)*U)/den,r=((A.x-x)*v-(A.z-z)*u)/den
   if(t<-.001||t>1.001||r<-w-1||r>e.L+w+1)continue
   const ix=x+u*t,iz=z+v*t,s=sl[k-1]+l*t,nivel=y+(Y-y)*t,otro=[offsetPuente(ix,iz,atan2(U,-V),NaN),pasoDeRuta(ix,iz,atan2(U,-V))].reduce((a,b)=>abs(b)>abs(a)?b:a)
   // Hacia qué lado sale la calle (positivo, a la derecha) y si esa calle también es ciclovía a ambos lados del cruce.
   const f=U*-v/l+V*u/l>0?1:-1,D=f>0?e.L-r:r,I=f>0?r:e.L-r,sale=(D>w+1.5?1:0)|(I>w+1.5?2:0)
   const prueba=[r+14,r-14].map(q=>[A.x+U*q,A.z+V*q]).filter((_,k)=>k?r-14>-2:r+14<e.L+2)
   if(prueba.length&&prueba.every(([a,b])=>cerrada(a,b)))continue
   // Bocacalle que da primero a la prolongación pegada a ésta: la valla va en aquélla.
   const f2=sale===1?1:-1;if((sale===1||sale===2)&&[.6,1.6,2.6].some(d=>ajena(P,ix-v/l*f2*(w+d-1.6),iz+u/l*f2*(w+d-1.6))))continue
   const fijo=cerrados[clave]?.find(([a,b])=>hypot(a-ix,b-iz)<4)
   H.push({s,x:ix,z:iz,m:e.w/seno,n:e.n,c:e.c,sale:fijo?fijo[2]:sale,cerrado:!!fijo,aparte:abs(nivel-otro)>2.2})
  }
 }
 // TransMilenio no está en la red de calles: su calzada a ras también es cruce con paso.
 for(const [a,b] of P.cruzaTM){const m=(a+b)/2,[x,z]=enLinea(P,sl,m);if(b-a>1)H.push({s:m,x,z,m:(b-a)/2+1,n:'TransMilenio',c:3,sale:3,aparte:false})}
 H.sort((a,b)=>a.s-b.s)
 const G=[]
 for(const h of H){
  const g=G.findLast(g=>g.aparte===h.aparte&&g.cerrado===!!h.cerrado)
  if(g&&(h.s-h.m<g.s1+3||g.n.some(q=>q.n===h.n)&&h.s-h.m-g.s1<(h.c===3?12:22))){g.s0=min(g.s0,h.s-h.m);g.s1=max(g.s1,h.s+h.m);g.n.push(h)}
  else G.push({s0:h.s-h.m,s1:h.s+h.m,n:[h],aparte:h.aparte,cerrado:!!h.cerrado})
 }
 const R=[]
 for(const g of G){
  if(g.aparte){pasa.push([max(0,g.s0-2),g.s1+2]);continue}
  const s=(g.s0+g.s1)/2,[x,z]=enLinea(P,sl,s),jefe=[...g.n].filter(h=>!/^(Conector|Vía local|Vía de servicio)$/.test(h.n)).sort((a,b)=>b.c-a.c||b.m-a.m)[0]??g.n[0]
  const lados=g.n.reduce((a,h)=>a|h.sale,0)
  // Sin semáforo también hay paso de carros si la línea atraviesa una avenida que sigue abierta.
  R.push({s,x,z,ancho:g.s1-g.s0,nombre:jefe.n,lados,principal:!g.cerrado&&(haySemaforo(x,z)||g.n.some(h=>h.c>=2)&&lados===3)})
 }
 return {R,pasa}
}

const salida=[],informe=[]
for(const t of oficiales){
 const lineas=[]
 let k=0
 for(let [i,l] of t.lineas.entries()){
  const clave=t.id+'.'+i
  if(recortes[clave]===null)continue
  for(const [de,a] of uniones)if(de===clave)l=null;else if(a===clave){const [T,I]=de.split('.');const extra=oficiales.find(o=>o.id===T).lineas[+I];l=[...extra,...l.slice(1)]}
  if(!l)continue
  for(const [a,b,puntos] of desvios[clave]||[]){const s=medir(l);l=[...l.filter((_,k)=>s[k]<a),enLinea(l,s,a).slice(0,2),...puntos,enLinea(l,s,b).slice(0,2),...l.filter((_,k)=>s[k]>b)]}
  const sl=medir(l),L=sl.at(-1),G=guias[clave]||[],F=(libres[clave]||[]).map(([a,b,w])=>[...[a,b??L].map(q=>Array.isArray(q)?sl[l.findIndex(p=>p[0]===q[0]&&p[1]===q[1])]:q),w])
  const extra=(c,co,s)=>{let m=0;for(const [a,b,lado,nombre] of G)if(s>=a&&s<=(b??L)){if(c.e.s&&lado&&co*lado<.3)m+=60;if(nombre&&!nombre.test(c.e.n))m+=40}return m}
  // Alternar trozos casados y trozos libres.
  let P=[],desde=0
  const trozo=(a,b)=>{const r=[enLinea(l,sl,a)];for(let q=0;q<l.length;q++)if(sl[q]>a+.01&&sl[q]<b-.01)r.push(l[q]);r.push(enLinea(l,sl,b));return r.map(p=>p.slice(0,2))}
  const calle=(a,b)=>{if(b-a>1)P.push(...casar(red,trozo(a,b),{salto:saltos[clave],extra:(c,co,s)=>extra(c,co,s+a)}))}
  for(const [a,b,w] of F){calle(desde,a);P.push(...w?trozo(a,b).map(([x,z])=>[x,z,w]):casar(red,trozo(a,b),{ciclo:true}));desde=b}
  calle(desde,L)
  P=sinRetrocesos(P)
  // En la esquina de una prolongación sobran los puntos de muestreo: sin ellos se puede redondear.
  if(prolongaciones[clave]){const [x,z]=prolongaciones[clave][0],k=P.reduce((m,p,i)=>hypot(p[0]-x,p[1]-z)<hypot(P[m][0]-x,P[m][1]-z)?i:m,0);P[k][2]=P[max(0,k-4)][2];P=P.filter((p,i)=>i===k||hypot(p[0]-x,p[1]-z)>12)}
  P=correr(sinPicos(esquinas(P)),corridas[clave]||[])
  // Cortes: donde no se puede seguir a ras (estación del metro, calzadas de TransMilenio) quedan dos líneas.
  let resto=P
  const trozos=[]
  for(const [[a,b],[c,d]] of cortes[clave]||[]){
   const cual=(x,z)=>resto.reduce((m,p,i)=>hypot(p[0]-x,p[1]-z)<hypot(resto[m][0]-x,resto[m][1]-z)?i:m,0),i=cual(a,b),j=cual(c,d)
   trozos.push(resto.slice(0,min(i,j)+1));resto=resto.slice(max(i,j))
  }
  trozos.push(resto)
  for(const T of trozos){const Q=await levantar(T,alzas[clave]);marcar(Q);lineas.push({id:t.id+'abcdef'[k++],P:Q,clave,oficial:trozos.length>1?L*medir(T).at(-1)/medir(P).at(-1):L,juego:medir(T).at(-1)})}
 }
 salida.push({...t,lineas})
}
for(const t of salida)for(const l of t.lineas){
  const {clave,oficial:L,juego,P:Q}=l,{R,pasa}=cruces(Q,clave);l.cruces=R;l.pasa=pasa
  informe.push([clave,round(L),round(juego),Q.length,R.length,R.filter(c=>c.principal).length,pasa.length,round(max(...Q.map(p=>p[3]))*10)/10,round(min(...Q.map(p=>p[3]))*10)/10])
}
console.log('trazo oficial juego puntos cruces principales a_desnivel sube baja');for(const r of informe)console.log(r.join('  '))
console.log('oficial',informe.reduce((s,r)=>s+r[1],0),'juego',informe.reduce((s,r)=>s+r[2],0))

const D=n=>round(n*10),nombres=[...new Set(salida.flatMap(t=>t.lineas.flatMap(l=>l.cruces.map(c=>c.nombre))))]
const empacar=l=>{
 const p=[],w=[],y=[];let X=0,Z=0,W,Y=0
 l.P.filter((q,k)=>!k||D(q[0])!==D(l.P[k-1][0])||D(q[1])!==D(l.P[k-1][1])).forEach(([x,z,a,h],k)=>{x=D(x);z=D(z);p.push(x-X,z-Z);X=x;Z=z;a=round(a*100);h=round(h*20);if(a!==W){w.push(k,a);W=a}if(h!==Y){y.push(k,h);Y=h}})
 return [l.id,p,w,y,l.cruces.flatMap(c=>[D(c.s),D(c.ancho),nombres.indexOf(c.nombre)*8+c.lados*2+c.principal]),l.pasa.flat().map(D)]
}
const texto=salida.map(t=>' '+JSON.stringify([t.id,t.nombre,t.horario,t.lineas.map(empacar)])).join(',\n')
const codigo=readFileSync(new URL('lectura.js',import.meta.url),'utf8')
writeFileSync(new URL('../../dist/cicloviaRuta.js',import.meta.url),`// Generado por source/ciclovia/compilar.mjs. No editar: el código está en source/ciclovia/lectura.js.
// Trazado: IDRD, «Ciclovía», datos abiertos de Bogotá, CC BY 4.0, llevado a las calzadas del juego.
const nombres=${JSON.stringify(nombres)}
// Tramo, nombre, horario y líneas: [id, puntos en dm por diferencias, semiancho en cm desde cada punto, desnivel en
// pasos de 5 cm desde cada punto, cruces (s y ancho en dm, nombre y si es principal), pasos a otro nivel (dm)].
const datos=[
${texto}
]
${codigo}`)
