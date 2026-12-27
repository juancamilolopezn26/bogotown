// Equipo de la ciclovía: bicicletas por partes, cascos, silla de niño, patines, patineta, morral, caramañola y correa.
// Mallas propias, escritas por source/ciclovia/equipo.mjs. Metros; el frente es −z y la derecha +x, como una persona con rumbo 0.
// Una bicicleta entera es una sola geometría: el sombreador gira ruedas, bielas y pedales con la fase de cada instancia.
const PARTES={cuadro:0,rueda:2,bielas:3}
export const direccionEquipo=new URL('./equipo.bin',import.meta.url)
export async function traerEquipo(){
 const r=await fetch(direccionEquipo,{priority:'low'});if(!r.ok)throw Error('equipo.bin '+r.status)
 const d=await r.arrayBuffer()
 return new Uint8Array(d)[0]===31?new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():d
}
// datos: el archivo ya descomprimido. T: Three. Devuelve {piezas:{nombre:{geometria,media,lejana,anclas}}}; las partes sueltas
// ('ruta.cuadro', 'ruta.rueda', 'ruta.bielas') se arman sólo si alguien las pide.
export function abrirEquipo(datos,T){
 const largo=new DataView(datos).getUint32(0,true),q=JSON.parse(new TextDecoder().decode(new Uint8Array(datos,4,largo))),{n,ni,escala}=q
 let o=4+largo
 const plano=(C,k)=>{const a=new C(datos,o,k);o+=a.byteLength;return a}
 const pos=plano(Int16Array,n*3),ind=plano(Uint16Array,ni),nor=plano(Int8Array,n*3),col=plano(Uint8Array,n*3),aca=plano(Uint8Array,n*4),piezas={}
 function armar(l,A,solo){
  const partes=solo===undefined?l.partes:l.partes.filter(p=>solo===3?p[0]>2:p[0]===solo),nv=partes.reduce((s,p)=>s+p[2],0),m=partes.reduce((s,p)=>s+p[4],0)
  const P=new Float32Array(nv*3),N=new Int8Array(nv*4),C=new Uint8Array(nv*4),B=new Uint8Array(nv*4),G=new Float32Array(nv*4),I=new Uint16Array(m)
  // Las piezas sueltas quedan centradas en su eje.
  const c=solo===2?A.ejeDel:solo===3?A.biela:[0,0]
  let v=0,i=0
  for(const [parte,pv,cv,pi,ci] of partes){
   const e=parte===1?A.ejeTras:parte===2?A.ejeDel:parte>2?A.biela:[0,0],L=parte===4?A.largoBiela:parte===5?-A.largoBiela:0
   for(let j=0;j<ci;j++)I[i++]=ind[l.i+pi+j]-pv+v
   for(let j=0;j<cv;j++,v++){
    const s=l.v+pv+j
    P[v*3]=pos[s]/escala;P[v*3+1]=pos[n+s]/escala-c[0];P[v*3+2]=pos[2*n+s]/escala-c[1]
    for(let k=0;k<3;k++){N[v*4+k]=nor[k*n+s];C[v*4+k]=col[k*n+s]}
    for(let k=0;k<4;k++)B[v*4+k]=aca[k*n+s]
    C[v*4+3]=255;G[v*4]=e[0]-c[0];G[v*4+1]=e[1]-c[1];G[v*4+2]=L;G[v*4+3]=parte
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,4,true))
  g.setAttribute('color',new T.BufferAttribute(C,4,true));g.setAttribute('acabado',new T.BufferAttribute(B,4,true))
  g.setAttribute('giro',new T.BufferAttribute(G,4));g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere()
  return g
 }
 const guardar=(nombre,p,solo)=>{
  let g,m,h
  piezas[nombre]={anclas:p.anclas,get geometria(){return g??=armar(p.cerca,p.anclas,solo)},get media(){return m??=armar(p.medio,p.anclas,solo)},get lejana(){return h??=p.lejos?armar(p.lejos,p.anclas,solo):this.geometria}}
 }
 for(const [k,p] of Object.entries(q.piezas)){
  guardar(k,p)
  if(p.anclas.biela)for(const s in PARTES)guardar(k+'.'+s,p,PARTES[s])
 }
 return {piezas}
}
// Sombreador. `fase` es la expresión con las vueltas de bielas de la instancia y `relacion` las vueltas de rueda por vuelta de biela.
export const giroEquipo=`
vec3 girarEquipo(vec3 p,vec4 g,float fase,float relacion,bool punto){
 if(g.w<.5)return p;
 if(g.w>3.5){
  if(punto){float t=fase*6.2831853;p.y+=g.z*(cos(t)-1.);p.z-=g.z*sin(t);}
  return p;
 }
 float t=fase*(g.w<2.5?relacion:1.)*6.2831853,c=cos(t),s=sin(t);
 vec2 q=punto?p.yz-g.xy:p.yz;
 q=vec2(c*q.x+s*q.y,c*q.y-s*q.x);
 return vec3(p.x,punto?q+g.xy:q);
}
`
// Prepara un MeshStandardMaterial con vertexColors. Lee por instancia: `tinteUno` y `tinteDos` (vec3 lineales) y `pedaleo`
// (vec2: vueltas de biela y relación). Quien ya tenga su sombreador puede usar sólo los textos.
export function vestirEquipo(material){
 material.vertexColors=true
 material.onBeforeCompile=s=>{
  s.vertexShader='attribute vec4 acabado,giro;attribute vec3 tinteUno,tinteDos;attribute vec2 pedaleo;varying vec2 brilloEquipo;\n'+giroEquipo+s.vertexShader
   .replace('#include <beginnormal_vertex>','vec3 objectNormal=girarEquipo(normal,giro,pedaleo.x,pedaleo.y,false);')
   .replace('#include <begin_vertex>','vec3 transformed=girarEquipo(position,giro,pedaleo.x,pedaleo.y,true);')
   .replace('#include <color_vertex>','#include <color_vertex>\n vColor.rgb*=mix(vec3(1.),tinteUno,acabado.x)*mix(vec3(1.),tinteDos,acabado.w);brilloEquipo=acabado.yz;')
  s.fragmentShader='varying vec2 brilloEquipo;\n'+s.fragmentShader
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=brilloEquipo.x;')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=brilloEquipo.y;')
 }
 material.customProgramCacheKey=()=>'equipo-ciclovia'
 return material
}
