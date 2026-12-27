// Gente de la ciclovía (dist/cicloviaGente.js): escribe dist/calle/ciclovia.bin.
//   node source/personas/ciclovia.mjs trafico  escribe dist/calle/trafico.bin: los pilotos del tráfico, sin bicicletas
//   node source/personas/ciclovia.mjs          necesita ffmpeg y cwebp; LAMINA=<carpeta> deja las láminas para verlas
// Cada figura es la cabeza de una persona de dist/calle sobre el cuerpo de otra, con ropa deportiva (ciclovia_ropa.mjs). Todas
// quedan en una sola tabla de puntos y una sola lámina, para dibujarse juntas en una llamada: la malla se parte en tiras de
// seis puntos y cuatro triángulos, iguales para todos, y cada instancia dice en qué punto de la tabla empieza la suya.
// Formato, comprimido con gzip: largo del encabezado (uint32), encabezado JSON y bloques alineados a 4 bytes.
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gunzipSync,gzipSync} from 'node:zlib'
import * as T from '../../dist/three.module.min.js'
import {abrirEquipo} from '../ciclovia/abrirEquipo.mjs'
import {protagonista} from '../../dist/protagonista.js'
import {simplificar} from './lejos.mjs'
import {HUESOS,L,persona,pesoDe,islas,ajustar,pintar,tonoPiel,prendas,brillo} from './ciclovia_ropa.mjs'
import {FIGURAS as DOMINGO,PILOTOS} from './ciclovia_figuras.mjs'
import {ponerCasco,CUADROS,cuadrado} from './cascos.mjs'
const {abs,min,max,hypot,floor,ceil,round,sqrt,cos,sin}=Math
const TRAFICO=process.argv[2]==='trafico',FIGURAS=TRAFICO?PILOTOS:DOMINGO
const dist=new URL('../../dist/',import.meta.url),BALDOSA=512,COLUMNAS=4,FILAS=ceil(FIGURAS.length/COLUMNAS)
const CERCA=2800,LEJOS=740,TIRA=6,tmp=mkdtempSync(join(tmpdir(),'ciclovia-'))
const ESCALA=2.6,CENTRO=[1.3,.2,1.3]  // metros que cubren los 16 bits

// Cambia los tacones del cuerpo por los zapatos de otra persona: sus islas de pie, colgadas del mismo tobillo. La foto queda doble,
// la del cuerpo a la izquierda y la de los zapatos a la derecha, así que se reduce a la mitad del ancho sólo lo que no es zapato.
function conPies(q,z){
 if(!z)return q
 const iq=islas(q),iz=islas(z),baja=q.rep[13][1]-z.rep[13][1],r={...q,rep:q.rep.map(p=>[p[0],p[1]-baja,p[2]])}
 const P=[],N=[],UV=[],J=[],W=[],I=[],foto=Buffer.alloc(L*L*4),mapa=[new Map(),new Map()]
 const poner=(o,k,i,d,u)=>{
  if(mapa[k].has(i))return mapa[k].get(i)
  P.push(o.P[3*i]+d[0],o.P[3*i+1]+d[1],o.P[3*i+2]+d[2]);N.push(...o.N.slice(3*i,3*i+3));UV.push(...u(o.UV[2*i],o.UV[2*i+1]));J.push(...o.J.slice(4*i,4*i+4));W.push(...o.W.slice(4*i,4*i+4))
  mapa[k].set(i,P.length/3-1);return P.length/3-1
 }
 // La foto del cuerpo se conserva; los zapatos van en una franja abajo a la derecha que ninguna isla usa (se busca).
 const usado=new Uint8Array(L*L);for(const s of iq.lista)if(s.pie<=.5){const [a,b,c,d]=s.caja.map(v=>v*L);for(let y=max(0,floor(b)-3);y<min(L,d+3);y++)usado.fill(1,y*L+max(0,floor(a)-3),y*L+min(L,ceil(c)+3))}
 q.foto.copy(foto);const pies=iz.lista.filter(s=>s.pie>.5),sitios=new Map()
 for(const s of pies.sort((a,b)=>(b.caja[3]-b.caja[1])-(a.caja[3]-a.caja[1]))){
  const [a,b,c,d]=s.caja.map((v,k)=>k<2?floor(v*L)-1:ceil(v*L)+1);let hecho=null
  for(const e of [1,.75,.5,.35]){
   const w=ceil((c-a)*e)+4,h=ceil((d-b)*e)+4
   for(let y=0;y<L-h&&!hecho;y+=4)for(let x=0;x<L-w;x+=4){let libre=true;for(let j=y;j<y+h&&libre;j+=3)for(let i=x;i<x+w;i+=3)if(usado[j*L+i]){libre=false;x=i-i%4;break}if(libre){hecho=[x+2,y+2,e,a,b,w,h];break}}
   if(hecho)break
  }
  if(!hecho)throw Error('Los zapatos no caben en la foto')
  const [X,Y,e,,,w,h]=hecho;for(let y=-2;y<h-2;y++){usado.fill(1,(Y+y)*L+X-2,(Y+y)*L+X+w-2);for(let x=-2;x<w-2;x++){const o=((Y+y)*L+X+x)*4,i=(max(0,min(L-1,round(b+y/e)))*L+max(0,min(L-1,round(a+x/e))))*4;z.foto.copy(foto,o,i,i+4)}}
  sitios.set(s,hecho)
 }
 for(let t=0;t<q.I.length;t+=3)if(iq.lista[iq.de[q.I[t]]].pie<=.5)for(let k=0;k<3;k++)I.push(poner(q,0,q.I[t+k],[0,-baja,0],(u,v)=>[u,v]))
 for(let t=0;t<z.I.length;t+=3){const s=iz.lista[iz.de[z.I[t]]];if(s.pie<=.5)continue
  const lado=z.P[3*z.I[t]]*z.rep[13][0]>0?13:16,[X,Y,e,a,b]=sitios.get(s),d=[r.rep[lado][0]-z.rep[lado][0],0,r.rep[lado][2]-z.rep[lado][2]]
  for(let k=0;k<3;k++)I.push(poner(z,1,z.I[t+k],d,(u,v)=>[(X+(u*L-a)*e)/L,(Y+(v*L-b)*e)/L]))}
 return {...r,P:Float32Array.from(P),N:Float32Array.from(N),UV:Float32Array.from(UV),J:Uint8Array.from(J),W:Float32Array.from(W),I:Uint32Array.from(I),foto}
}
function limpiarCuello(h,ih,cara,piel){
 const tope=h.rep[3][1]+.035
 for(let t=0;t<h.I.length;t+=3){
  const v=[h.I[t],h.I[t+1],h.I[t+2]],s=ih.lista[ih.de[v[0]]];if(s.cuello<.3||v.some(i=>h.P[3*i+1]>tope))continue
  const u=v.map(i=>h.UV[2*i]*L),w=v.map(i=>h.UV[2*i+1]*L)
  for(let y=max(0,floor(min(...w))-3);y<min(L,max(...w)+3);y++)for(let x=max(0,floor(min(...u))-3);x<min(L,max(...u)+3);x++){
   const o=4*(y*L+x),r=cara[o],g=cara[o+1],b=cara[o+2],alto=max(r,g,b),bajo=min(r,g,b);if((alto-bajo)<.2*alto||b>r*.95)for(let k=0;k<3;k++)cara[o+k]=piel[k]
  }
 }
}
// ---- Una figura: puntos {p,n,uv,j,w,foto,zona}, triángulos y sus dos fotos.
function figura(f){
 const q=conPies(persona(f.cuerpo,tmp),f.pies&&persona(f.pies,tmp)),h=persona(f.cabeza,tmp),iq=islas(q),ih=f.cabeza===f.cuerpo?iq:islas(h)
 const tono=f.tono??[1,1,1],piel=tonoPiel(h,ih).map((c,i)=>c*tono[i]),pielCuerpo=tonoPiel(q,iq)
 const [prenda,cfg]=f.ropa,ropa=prendas[prenda](cfg);ropa.sexo=f.mujer
 const P=ajustar(q,ropa,iq),{foto,mascara}=pintar(q,ropa,iq,piel)
 // Las manos toman el tono de la cara.
 for(const s of iq.lista)if(s.mano>.5||f.cabeza!==f.cuerpo&&s.cabeza+s.cuello>.6&&s.t.length>1000){
  const [a,b,c,d]=s.caja.map((v,k)=>k<2?floor(v*L)-2:ceil(v*L)+2),r=piel.map((v,k)=>v/pielCuerpo[k])
  for(let y=max(0,b);y<min(L,d);y++)for(let x=max(0,a);x<min(L,c);x++)for(let k=0;k<3;k++){const i=4*(y*L+x)+k;foto[i]=min(255,foto[i]*r[k])}
 }
 const uno=f.cabeza===f.cuerpo,boca=new Set()
 // El interior de la boca no se ve: rojo oscuro.
 ih.lista.forEach((s,k)=>{
  if(s.cabeza<.9)return
  let r=0,g=0,luz=0;for(const v of s.v){const i=4*(min(L-1,floor(h.UV[2*v+1]*L))*L+min(L-1,floor(h.UV[2*v]*L)));r+=h.foto[i];g+=h.foto[i+1];luz=max(luz,h.foto[i+1])}
  const eje=c=>s.v.map(v=>h.P[3*v+c]),y=eje(1),x=Math.max(...eje(0).map(abs)),ojos=h.rep[4][1]+h.extras.ojos
  if(r>2.1*g&&s.t.length<400||x<.042&&Math.max(...y)<ojos-.03&&Math.min(...y)>ojos-.13)boca.add(k)
 })
 const cara=f.cabeza===f.cuerpo?foto:Buffer.from(h.foto)
 if(f.tono||f.canas)for(const s of ih.lista)if(s.cabeza>.4||s.cuello>.6){
  if(boca.has(ih.lista.indexOf(s))||s.t.length<90)continue
  const [a,b,c,d]=s.caja.map((v,k)=>k<2?floor(v*L)-2:ceil(v*L)+2)
  for(let y=max(0,b);y<min(L,d);y++)for(let x=max(0,a);x<min(L,c);x++){const i=4*(y*L+x);for(let k=0;k<3;k++)cara[i+k]=min(255,cara[i+k]*tono[k])}
 }
 // El borde de la camisa blanca que quedó pintado en la base del cuello vuelve a ser piel.
 limpiarCuello(h,ih,cara,piel)
 // Cuerpo sin cabeza y cabeza con cuello, colgada del cuello nuevo.
 const puntos=[],tri=[],mapa=[new Map(),new Map()],paso=[0,1,2].map(k=>q.rep[3][k]-h.rep[3][k])
 const poner=(de,o,I,i)=>{
  if(mapa[I].has(i))return mapa[I].get(i)
  const s=(I?ih:iq).lista[(I?ih:iq).de[i]],w=[0,1,2,3].map(k=>[o.J[4*i+k],o.W[4*i+k]]).filter(x=>x[1]>.004).sort((a,b)=>b[1]-a[1]).slice(0,3),t=w.reduce((a,x)=>a+x[1],0)
  puntos.push({p:[0,1,2].map(k=>de[3*i+k]+(I?paso[k]:0)),n:[0,1,2].map(k=>o.N[3*i+k]),uv:[o.UV[2*i],o.UV[2*i+1]],w:w.map(x=>[x[0],x[1]/t]),I,isla:(I?ih:iq).de[i]+I*1000,zona:s.zona??'cabeza'})
  mapa[I].set(i,puntos.length-1);return puntos.length-1
 }
 for(let t=0;t<q.I.length;t+=3){
  const id=[q.I[t],q.I[t+1],q.I[t+2]];if(uno&&boca.has(iq.de[id[0]]))continue
  // De la cabeza vieja no queda nada, ni las puntas de la quijada.
  if(uno||!id.some(i=>pesoDe(q,i,[4])>.3||pesoDe(q,i,[3,4])>.5&&q.P[3*i+1]>q.rep[3][1]+.03))tri.push(...id.map(i=>poner(P,q,0,i)))
 }
 if(!uno)for(let t=0;t<h.I.length;t+=3){
  const id=[h.I[t],h.I[t+1],h.I[t+2]];if(boca.has(ih.de[id[0]]))continue
  // El cuello entra entero: lo de abajo, un poco por dentro para no asomar sobre la prenda.
  const s=ih.lista[ih.de[id[0]]];if(s.cabeza+s.cuello>.6&&s.t.length>1000&&id.every(i=>h.P[3*i+1]>h.rep[3][1]-.06)||id.every(i=>pesoDe(h,i,[3,4])>.5))tri.push(...id.map(i=>poner(h.P,h,1,i)))
 }
 // En las mujeres quedan los dos escotes: el que vino con la cabeza va un poco por dentro.
 if(f.mujer)for(const v of puntos)if(v.I&&v.w[0][0]!==4){const t=max(0,min(1,(q.rep[3][1]+.012-v.p[1])/.035));v.p[0]*=1-.05*t;v.p[2]=q.rep[3][2]+(v.p[2]-q.rep[3][2])*(1-.05*t)}
 // Mano cerrada sobre un manubrio (o floja al correr): los dedos dan la vuelta a un eje.
 const agarre=[0,0]
 for(const [k,m] of [[0,7],[1,10]]){
  const o=q.rep[m],d=[0,1,2].map(i=>o[i]-q.rep[m-1][i]),l=hypot(...d),s=d[0]<0?-1:1,D=d.map(v=>v/l),N=[D[1]*s,-D[0]*s,0]
  const N1=hypot(...N),pal=N.map(v=>v/N1),lista=puntos.filter(v=>v.w[0][0]===m&&v.w[0][1]>.5)
  const loc=lista.map(v=>{const r=v.p.map((x,i)=>x-o[i]);return [r[0]*D[0]+r[1]*D[1]+r[2]*D[2],r[0]*pal[0]+r[1]*pal[1]]})
  const largo=max(...loc.map(a=>a[0])),nud=.55*largo,radio=(largo-nud)/2.35
  const cerca=loc.filter(a=>abs(a[0]-nud)<.012),centro=cerca.reduce((a,b)=>a+b[1],0)/max(1,cerca.length)+radio
  agarre[0]+=nud/2;agarre[1]+=centro/2
  lista.forEach((v,i)=>{
   const [a,b]=loc[i],s=a-nud;if(s<=0)return
   const h=centro-b,g=s/radio,na=nud+h*sin(g),nb=centro-h*cos(g)
   for(let c=0;c<3;c++)v.p[c]+=D[c]*(na-a)+pal[c]*(nb-b)
   const x=v.n[0]*D[0]+v.n[1]*D[1]+v.n[2]*D[2],y=v.n[0]*pal[0]+v.n[1]*pal[1],X=x*cos(g)+y*-sin(g),Y=x*sin(g)+y*cos(g)
   for(let c=0;c<3;c++)v.n[c]+=D[c]*(X-x)+pal[c]*(Y-y)
  })
 }
 // Hueco del casco y lugar del morral, en reposo.
 const yc=q.rep[4][1]+(h.extras.ojos+.042)*(f.craneo??1),cab=puntos.filter(v=>v.zona==='cabeza'&&v.w[0][0]===4&&v.p[1]>yc-.005&&v.p[1]<yc+.05),orden=(l,k)=>l.sort((a,b)=>a-b)[floor((l.length-1)*k)]
 const zs=cab.map(v=>v.p[2]),delante=orden(zs,.99),detras=orden(zs,.06),ancho=orden(cab.map(v=>abs(v.p[0])),.9),coronilla=max(...puntos.filter(v=>v.w[0][0]===4).map(v=>v.p[1]))
 const yb=(q.rep[2][1]+q.rep[5][1])/2+.05,atras=min(...puntos.filter(v=>v.zona==='arriba'&&abs(v.p[1]-yb)<.05&&abs(v.p[0])<.1).map(v=>v.p[2]))
 const cr={y:yc,z:-(delante+detras)/2,ancho,largo:(delante-detras)/2,alto:coronilla-yc,morral:[yb,-atras]}
 // En el juego el frente es −z.
 for(const v of puntos){v.cara=v.n[2]>.2;for(const k of [0,2]){v.p[k]*=-1;v.n[k]*=-1}}
 return {puntos,tri,fotos:[foto,cara],mascara,rep:q.rep.map(([x,y,z])=>[-x,y,-z]),agarre,cr}
}

// ---- Lámina: cada isla de la foto se acomoda en la baldosa de la figura. La cara recibe más.
function acomodar(g){
 const cajas=new Map()
 for(const i of new Set(g.tri)){const v=g.puntos[i],c=cajas.get(v.isla)??cajas.set(v.isla,{id:v.isla,I:v.I,zona:v.zona,a:1,b:1,c:0,d:0}).get(v.isla);c.a=min(c.a,v.uv[0]);c.b=min(c.b,v.uv[1]);c.c=max(c.c,v.uv[0]);c.d=max(c.d,v.uv[1])}
 cajas.delete('casco')
 const lista=[...cajas.values()]
 let bien=null
 for(let e=.95;e>.2&&!bien;e-=.015){
  const M=3,piezas=lista.map(c=>{const k=e*(c.zona==='cabeza'?1.12:c.zona==='mano'?.9:c.zona==='pie'?.8:1);return {...c,w:min(BALDOSA,max(4,ceil((c.c-c.a)*L*k))+2*M),h:min(BALDOSA,max(4,ceil((c.d-c.b)*L*k))+2*M)}}).sort((a,b)=>b.h*b.w-a.h*a.w)
  // Rectángulos libres máximos.
  let libres=[[0,0,BALDOSA,BALDOSA]],cabe=true
  for(const p of piezas){
   let m=null
   for(const [x,y,w,h] of libres)for(const gira of [0,1]){
    const W=gira?p.h:p.w,H=gira?p.w:p.h;if(W>w||H>h)continue
    const n=min(w-W,h-H);if(!m||n<m[0])m=[n,x,y,W,H,gira]
   }
   if(!m){cabe=false;break}
   const [,X,Y,W,H,gira]=m;Object.assign(p,{x:X+M,y:Y+M,gira,w:p.w-2*M,h:p.h-2*M})
   const nuevos=[]
   for(const [x,y,w,h] of libres){
    if(X>=x+w||X+W<=x||Y>=y+h||Y+H<=y){nuevos.push([x,y,w,h]);continue}
    if(X>x)nuevos.push([x,y,X-x,h]);if(X+W<x+w)nuevos.push([X+W,y,x+w-X-W,h])
    if(Y>y)nuevos.push([x,y,w,Y-y]);if(Y+H<y+h)nuevos.push([x,Y+H,w,y+h-Y-H])
   }
   libres=nuevos.filter((a,i)=>!nuevos.some((b,j)=>i!==j&&a[0]>=b[0]&&a[1]>=b[1]&&a[0]+a[2]<=b[0]+b[2]&&a[1]+a[3]<=b[1]+b[3]&&(j<i||a.some((v,k)=>v!==b[k]))))
  }
  if(cabe)bien={piezas,e}
 }
 return bien
}
// Fuera de cada isla el fondo es negro: toma el color más cercano para que no asome en los bordes.
function rellenar(g){
 for(const I of [0,1]){
  if(I&&g.fotos[1]===g.fotos[0])continue
  const d=g.fotos[I],tela=new Uint8Array(L*L)
  for(let t=0;t<g.tri.length;t+=3){
   const v=[0,1,2].map(k=>g.puntos[g.tri[t+k]]);if(v[0].isla==='casco'||v[0].I!==I&&g.fotos[0]!==g.fotos[1])continue
   const [a,b,c]=v.map(p=>[p.uv[0]*L-.5,p.uv[1]*L-.5]),area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(!area)continue
   const lado=(p,q,x,y)=>((q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]))/area
   for(let y=max(0,ceil(min(a[1],b[1],c[1])));y<=min(L-1,max(a[1],b[1],c[1]));y++)for(let x=max(0,ceil(min(a[0],b[0],c[0])));x<=min(L-1,max(a[0],b[0],c[0]));x++)if(lado(a,b,x,y)>=0&&lado(b,c,x,y)>=0&&lado(c,a,x,y)>=0)tela[y*L+x]=1
  }
  let borde=[];for(let i=0;i<L*L;i++)if(tela[i])borde.push(i)
  for(let k=0;k<14;k++){
   const nuevo=[]
   for(const i of borde)for(const j of [i%L?i-1:-1,i%L<L-1?i+1:-1,i-L,i+L])if(j>=0&&j<L*L&&!tela[j]){tela[j]=1;d.copyWithin(j*4,i*4,i*4+3);if(d[i*4+3]>250)d[j*4+3]=255;if(!I)g.mascara[j]=g.mascara[i];nuevo.push(j)}
   borde=nuevo
  }
 }
}
const AN=COLUMNAS*BALDOSA,TIRITA=TRAFICO?32:0,AL=FILAS*BALDOSA+TIRITA,lum=Buffer.alloc(AN*AL,40),plano=[0,1,2,3].map(k=>new Float32Array(AN*AL).fill(k<2?128:k===2?0:255))
function imprimir(g,k,{piezas}){
 const X0=(k%COLUMNAS)*BALDOSA,Y0=floor(k/COLUMNAS)*BALDOSA
 for(const c of piezas){
  const f=g.fotos[c.I],m=c.I?null:g.mascara,W=(c.c-c.a)*L,H=(c.d-c.b)*L,sx=W/c.w,sy=H/c.h,n=max(1,round(max(sx,sy)))
  const w=c.gira?c.h:c.w,h=c.gira?c.w:c.h
  for(let y=-3;y<h+3;y++)for(let x=-3;x<w+3;x++){
   const u=c.gira?y:x,v=c.gira?x:y,s=[0,0,0,0,0]
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const fx=c.a*L+(u+(i+.5)/n)*sx-.5,fy=c.b*L+(v+(j+.5)/n)*sy-.5,x0=floor(fx),y0=floor(fy),tx=fx-x0,ty=fy-y0
    for(const [dx,dy,p] of [[0,0,(1-tx)*(1-ty)],[1,0,tx*(1-ty)],[0,1,(1-tx)*ty],[1,1,tx*ty]]){
     const o=max(0,min(L-1,y0+dy))*L+max(0,min(L-1,x0+dx));for(let q=0;q<4;q++)s[q]+=f[4*o+q]*p;s[4]+=(m?m[o]:0)*p
    }
   }
   for(let q=0;q<5;q++)s[q]/=n*n
   const o=(Y0+c.y+y)*AN+X0+c.x+x,Co=(s[0]-s[2])/2,t=s[2]+Co,Cg=(s[1]-t)/2,Y=t+Cg
   lum[o]=max(0,min(255,round(Y)));plano[0][o]=128+Co;plano[1][o]=128+Cg;plano[2][o]=s[4];plano[3][o]=s[3]
  }
 }
 const de=new Map(piezas.map(c=>[c.id,c]))
 for(const v of g.puntos){
  const c=de.get(v.isla);if(!c)continue
  const u=(v.uv[0]-c.a)/(c.c-c.a||1)*c.w,w=(v.uv[1]-c.b)/(c.d-c.b||1)*c.h
  v.final=[(X0+c.x+(c.gira?w:u))/AN,(Y0+c.y+(c.gira?u:w))/AL]
 }
}

// ---- Tiras. Un triángulo que falta se rellena repitiendo el último punto.
function tiras(tri){
 const nt=tri.length/3,usado=new Uint8Array(nt),lados=new Map(),salida=[]
 const llave=(a,b)=>a*65536+b
 for(let t=0;t<nt;t++)for(let k=0;k<3;k++){const c=llave(tri[3*t+k],tri[3*t+(k+1)%3]);if(!lados.has(c))lados.set(c,[]);lados.get(c).push(t)}
 const vecino=(a,b)=>lados.get(llave(a,b))?.find(t=>!usado[t])
 const probar=(t,k)=>{
  const s=[0,1,2].map(i=>tri[3*t+(k+i)%3]),us=[t];usado[t]=1
  // El triángulo i de la tira usa los puntos i, i+1, i+2, con el sentido alternado.
  while(s.length<TIRA){const n=s.length,a=s[n-2],b=s[n-1],par=(n-2)%2===0,m=par?vecino(a,b):vecino(b,a);if(m===undefined)break
   usado[m]=1;us.push(m);s.push([0,1,2].map(i=>tri[3*m+i]).find(v=>v!==a&&v!==b))}
  for(const u of us)usado[u]=0
  return [s,us]
 }
 const grado=t=>[0,1,2].reduce((n,k)=>n+(vecino(tri[3*t+(k+1)%3],tri[3*t+k])!==undefined),0)
 for(let hecho=0;hecho<nt;){
  let mejor=null,g0=9
  for(let t=0;t<nt&&g0>1;t++)if(!usado[t]){const g=grado(t);if(g<g0){g0=g;mejor=t}}
  let r=null;for(let k=0;k<3;k++){const p=probar(mejor,k);if(!r||p[1].length>r[1].length)r=p}
  for(const u of r[1])usado[u]=1
  hecho+=r[1].length;while(r[0].length<TIRA)r[0].push(r[0].at(-1));salida.push(...r[0])
 }
 return salida
}
const octa=n=>{const l=abs(n[0])+abs(n[1])+abs(n[2])||1;let x=n[0]/l,y=n[1]/l;if(n[2]<0){const a=(1-abs(y))*(x>=0?1:-1),b=(1-abs(x))*(y>=0?1:-1);x=a;y=b}return round((x*.5+.5)*255)|round((y*.5+.5)*255)<<8}
// Dos texeles de 16 bits por punto: lugar y normal; lámina, huesos y pesos. Bit 15 de los huesos: prenda de abajo.
function anotar(v){
 const w=v.w,a=w[0],b=w[1]??[a[0],0],c=w[2]??[a[0],0],pa=round(a[1]*255),pb=min(255-pa,round(b[1]*255))
 return [...v.p.map((x,i)=>max(0,min(65535,round((x+CENTRO[i])/ESCALA*16383)*4))),octa(v.n),...v.final.map(x=>max(0,min(65535,round(x*8191)*8))),a[0]|b[0]<<5|c[0]<<10|(v.isla==='casco'?31<<5:0)|(v.zona==='pierna'?32768:0),pa|pb<<8]
}

// ---- Equipo (source/ciclovia/equipo.bin): bicicletas y accesorios en la misma forma de tabla. Segundo texel: color 565, acabado
// (cuatro medios bytes: pintura 1, rugosidad, metal, pintura 2) y parte que gira.
let sueltas
const piezasSueltas=()=>{
 if(!sueltas){let d=readFileSync(new URL('../ciclovia/equipo.bin',import.meta.url));if(d[0]===31)d=gunzipSync(d);sueltas=abrirEquipo(d.buffer.slice(d.byteOffset,d.byteOffset+d.length),T).piezas}
 return sueltas
}
function equipo(){
 let d=readFileSync(new URL('../ciclovia/equipo.bin',import.meta.url));if(d[0]===31)d=gunzipSync(d)
 const {piezas}=abrirEquipo(d.buffer.slice(d.byteOffset,d.byteOffset+d.length),T),grupos={bici:[],suelto:[]}
 const sacar=(g,meta,espejo)=>{
  const {position:p,normal:n,color:c,acabado:a,giro}=g.attributes,P=Float32Array.from(p.array,x=>round(x*1e5)/1e5)
  let I=Uint16Array.from(g.index.array);if(meta&&I.length/3>meta)I=simplificar(P,I,meta,()=>1,true)
  if(espejo){I=I.slice();for(let i=0;i<I.length;i+=3)[I[i],I[i+1]]=[I[i+1],I[i]]}
  const m=x=>round(max(0,min(1,x))*15),q=(x,k)=>round(max(0,min(1,x))**(1/2.2)*k)
  return tiras([...I]).map(i=>[...[P[3*i]*(espejo?-1:1),P[3*i+1],P[3*i+2]].map((x,k)=>max(0,min(65535,round((x+CENTRO[k])/ESCALA*16383)*4))),octa([n.getX(i)*(espejo?-1:1),n.getY(i),n.getZ(i)]),
   q(c.getX(i),31)<<11|q(c.getY(i),63)<<5|q(c.getZ(i),31),m(a.getX(i))|m(a.getY(i))<<4|m(a.getZ(i))<<8|m(a.getW(i))<<12,giro.getW(i),0])
 }
 for(const [k,p] of Object.entries(piezas)){
  // La caramañola va acostada en la mano: su eje queda del lado del pulgar.
  if(k==='caramanola')for(const g of new Set([p.media,p.lejana])){g.translate(0,-.085,0);g.rotateX(-Math.PI/2)}
  if(k.includes('.')||k==='correa')continue
  const bici=!!p.anclas.biela,niveles=bici?[sacar(p.geometria),sacar(p.media),sacar(p.lejana)]:[sacar(p.media),sacar(p.lejana)]
  grupos[bici?'bici':'suelto'].push({nombre:k,anclas:p.anclas,niveles})
  if(k==='patin')grupos.suelto.push({nombre:'patinIzq',anclas:p.anclas,niveles:[sacar(p.media,0,1),sacar(p.lejana,0,1)]})
 }
 return grupos
}

// Los puntos se repiten entre tiras: viajan una vez, como diferencia con el anterior y por columnas de bytes, más la lista de cuál
// va en cada puesto. `n` es cuántos distintos hay.
function apretar(puntos){
 const np=puntos.length/8,unicos=[],de=new Map(),lista=new Uint32Array(np)
 for(let i=0;i<np;i++){const k=puntos.slice(i*8,i*8+8).join();if(i%65536===0)de.clear();let j=de.get(k);if(j===undefined){j=unicos.length;unicos.push(i);de.set(k,j)}lista[i]=unicos.length-1-j}
 const n=unicos.length,distintos=new Uint8Array(n*16),puestos=new Uint8Array(np*2)
 for(let c=0;c<8;c++){let a=0;for(let i=0;i<n;i++){const v=puntos[unicos[i]*8+c],d=(v-a+98304)%65536-32768,z=d<0?-2*d-1:2*d;distintos[2*c*n+i]=z&255;distintos[(2*c+1)*n+i]=z>>8;a=v}}
 // 0 estrena un punto; k>0 repite el de hace k−1.
 let hay=0;const nuevo=new Uint8Array(np);unicos.forEach(i=>{nuevo[i]=1})
 for(let i=0;i<np;i++){const v=nuevo[i]?0:lista[i]+1;if(v>65535)throw Error('Repite de muy lejos');puestos[i]=v&255;puestos[np+i]=v>>8}
 return {distintos,puestos}
}
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1024,height:1024})
const red=globalThis.fetch;globalThis.fetch=async u=>u.protocol==='file:'?new Response(await readFile(u)):red(u)
// Pasos: giros de los 17 huesos y lugar de la cadera, en largos de pierna, del personaje a pie del juego.
const PASOS=[['quieto',12,0],['camina',24,1.35],['trota',24,2.6],['corre',24,3.7]]
async function pasos(clave){
 const scene=new T.Scene(),av=protagonista(T,scene,{persona:clave,sinEquipo:true});await av.listo
 const cuerpo=scene.getObjectByProperty('isSkinnedMesh',true)??av.raiz.getObjectByProperty('isSkinnedMesh',true),{bones}=cuerpo.skeleton
 const orden=HUESOS.map(n=>bones.find(b=>b.name===n)),giros=[],caderas=[],zancada=[],qr=new T.Quaternion(),v=new T.Vector3()
 const avanzar=(dt,velocidad)=>av.actualizar(dt,{x:0,y:0,z:0,a:Math.PI,velocidad})
 for(let i=0;i<60;i++)avanzar(1/60,0)
 scene.updateMatrixWorld(true)
 const pierna=orden[11].getWorldPosition(new T.Vector3()).distanceTo(orden[12].getWorldPosition(new T.Vector3()))+orden[12].getWorldPosition(new T.Vector3()).distanceTo(orden[13].getWorldPosition(new T.Vector3()))
 for(const [,n,vel] of PASOS){
  for(let i=0;i<300;i++)avanzar(1/60,vel)
  let largo=0
  if(vel){const a=avanzar(.01,vel),b=avanzar(.01,vel);largo=vel*.01/((b-a+1)%1);avanzar((1-b)*largo/vel,vel)}
  for(let i=0;i<n;i++){
   scene.updateMatrixWorld(true)
   for(const h of orden){h.getWorldQuaternion(qr);if(qr.w<0)qr.set(-qr.x,-qr.y,-qr.z,-qr.w);giros.push(...qr.toArray().map(x=>round(x*32767)))}
   orden[0].getWorldPosition(v);const pie=[13,16].map(k=>orden[k].getWorldPosition(new T.Vector3()).y)
   caderas.push(v.x/pierna,(v.y-min(...pie))/pierna,v.z/pierna,min(...pie))
   if(vel)avanzar(largo/n/vel,vel);else for(let s=0;s<20;s++)avanzar(3.9/n/20,0)
  }
  zancada.push(+(largo/pierna).toFixed(4))
 }
 return {giros,caderas,zancada}
}

try{
 const puntos=[],fichas=[],mayor=[0,0]
 const mallas=FIGURAS.map((f,k)=>{
  const g=figura(f);if(f.casco)ponerCasco(g,f.casco,piezasSueltas(),i=>[(32*i+16)/AN,(FILAS*BALDOSA+16)/AL]);rellenar(g);const c=acomodar(g);if(!c)throw Error(f.clave+' no cabe');imprimir(g,k,c)
  const P=Float32Array.from(g.puntos.flatMap(v=>v.p)),importa=n=>i=>{const v=g.puntos[i],z=v.zona,l=n===LEJOS;return z==='cabeza'?(v.cara?(l?12:9):l?3:4):z==='casco'?(l?5:3):z==='mano'?2.2:z==='pie'?(l?7:1.3):1}
  // Las copias de costura deben coincidir exactamente para que el reductor las reconozca: se redondean igual.
  for(let i=0;i<P.length;i++)P[i]=round(P[i]*1e5)/1e5
  const niveles=[CERCA,LEJOS].map(n=>tiras([...simplificar(P,Uint16Array.from(g.tri),n,importa(n),n===LEJOS)]))
  console.log(f.clave,f.cabeza+'+'+f.cuerpo,g.tri.length/3,'→',niveles.map(n=>n.length/TIRA+' tiras').join(' y '),'· escala',c.e.toFixed(2))
  return {f,g,niveles}
 })
 for(const n of [0,1])mayor[n]=max(...mallas.map(m=>m.niveles[n].length))
 // Primero lo que usa un celular; de `corte` en adelante, lo que sólo se carga en computador.
 const anotarFigura=({f,g,niveles})=>{
  const base=[]
  niveles.forEach((t,n)=>{base.push(puntos.length/8);for(const i of t)puntos.push(...anotar(g.puntos[i]));for(let i=t.length;i<mayor[n];i++)puntos.push(...puntos.slice(-8))})
  fichas.push({clave:f.clave,mujer:!!f.mujer,nino:!!f.nino,pc:!!f.pc,usos:f.usos,base,escala:f.escala??1,rep:g.rep.map(r=>r.map(x=>+x.toFixed(4))),agarre:g.agarre.map(x=>+x.toFixed(4)),craneo:Object.fromEntries(Object.entries(g.cr).map(([k,v])=>[k,Array.isArray(v)?v.map(x=>+x.toFixed(4)):+v.toFixed(4)])),tintes:f.tintes})
 }
 mallas.filter(m=>!m.f.pc).forEach(anotarFigura)
 const sobre=TRAFICO?{}:equipo(),piezas=[],largos={bici:[],suelto:[]}
 for(const [g,lista] of Object.entries(sobre)){
  if(!lista.length)continue
  largos[g]=lista[0].niveles.map((_,n)=>max(...lista.map(p=>p.niveles[n].length)))
  for(const p of lista){piezas.push({nombre:p.nombre,grupo:g,base:[],anclas:p.anclas});console.log(p.nombre,p.niveles.map(t=>t.length/TIRA+' tiras').join(', '))}
 }
 const anotarPiezas=solo=>{for(const [g,lista] of Object.entries(sobre))for(const p of lista)p.niveles.forEach((t,n)=>{if((g==='bici'&&!n)!==solo)return;piezas.find(x=>x.nombre===p.nombre).base[n]=puntos.length/8;for(const v of t)puntos.push(...v);for(let i=t.length;i<largos[g][n];i++)puntos.push(...t.at(-1))})}
 anotarPiezas(false)
 const corte=puntos.length/8
 mallas.filter(m=>m.f.pc).forEach(anotarFigura);anotarPiezas(true)
 const gris=(nombre,datos,w,h,q)=>{
  const a=join(tmp,nombre+'.png'),b=join(tmp,nombre+'.webp')
  execFileSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','gray','-s',w+'x'+h,'-i','-','-frames:v','1','-pix_fmt','rgb24',a],{input:datos})
  execFileSync('cwebp',['-quiet','-q',q,'-m','6','-sharp_yuv',a,'-o',b]);if(process.env.LAMINA)copyFileSync(a,join(process.env.LAMINA,nombre+'.png'))
  return readFileSync(b)
 }
 // Color, tinte y transparencia a la mitad: cuatro cuadrantes de una segunda lámina gris.
 if(TRAFICO)CUADROS.forEach((c,i)=>{for(let y=0;y<32;y++)for(let x=0;x<32;x++){const o=(FILAS*BALDOSA+y)*AN+32*i+x,[Y,Co,Cg,m]=cuadrado(c);lum[o]=Y;plano[0][o]=Co;plano[1][o]=Cg;plano[2][o]=m;plano[3][o]=255}})
 const color=Buffer.alloc(AN*AL)
 plano.forEach((p,k)=>{for(let y=0;y<AL/2;y++)for(let x=0;x<AN/2;x++){const o=2*y*AN+2*x;color[(y+(k>>1)*AL/2)*AN+x+(k&1)*AN/2]=round((p[o]+p[o+1]+p[o+AN]+p[o+AN+1])/4)}})
 const luz=gris('luz',lum,AN,AL,'80'),tinta=gris('tinta',color,AN,AL,'78')
 const hombre=!TRAFICO&&await pasos('hombre20'),mujer=!TRAFICO&&await pasos('mujer08')
 const bloques={...apretar(puntos),
  ...TRAFICO?{}:{giros:Int16Array.from([...hombre.giros,...mujer.giros]),caderas:Float32Array.from([...hombre.caderas,...mujer.caderas])},luz:new Uint8Array(luz),tinta:new Uint8Array(tinta)}
 let o=0;const sitios={},partes=[]
 for(const [n,a] of Object.entries(bloques)){sitios[n]=[o,a.byteLength];const b=Buffer.alloc(ceil(a.byteLength/4)*4);Buffer.from(a.buffer,a.byteOffset,a.byteLength).copy(b);partes.push(b);o+=b.length}
 let cabeza=JSON.stringify({tira:TIRA,largo:mayor,largos,corte,lado:[AN,AL],piezas,escala:ESCALA,centro:CENTRO,pasos:PASOS.map(p=>[p[0],p[1]]),zancadas:TRAFICO?[]:[hombre.zancada,mujer.zancada],figuras:fichas,sitios});cabeza+=' '.repeat((4-Buffer.byteLength(cabeza)%4)%4)
 const largo=Buffer.alloc(4);largo.writeUInt32LE(Buffer.byteLength(cabeza))
 const crudo=Buffer.concat([largo,Buffer.from(cabeza),...partes]),final=gzipSync(crudo,{level:9})
 const nombre=TRAFICO?'trafico.bin':'ciclovia.bin';writeFileSync(new URL('calle/'+nombre,dist),final)
 console.log(nombre,(final.length/1024).toFixed(),'KB ·',puntos.length/8,'puntos · láminas',(luz.length/1024).toFixed(),'y',(tinta.length/1024).toFixed(),'KB · tiras',mayor.map(x=>x/TIRA).join(' y '))
}finally{rmSync(tmp,{recursive:true,force:true})}
