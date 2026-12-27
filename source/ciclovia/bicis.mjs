// Las cinco bicicletas de la ciclovía, armadas por medidas reales de geometría (ángulos, vainas, avance de horquilla).
// Origen en el piso entre los dos ejes; frente −z; el lado de la cadena es +x.
import {Taller,suma,curva,entre} from './taller.mjs'
const {PI,cos,sin,sqrt,hypot,abs,min}=Math,rad=PI/180
export const FIJO=0,TRAS=1,DEL=2,BIELA=3,PEDD=4,PEDI=5
const NEGRO=0x17181a,GOMA=0x141415,PLASTICO=0x222326,ACERO=0xaeb2b6,CROMO=0xd4d7da,ALU=0x8e9296,BLANCO=0xffffff
export const medidas={
 ruta:{R:.336,goma:.0135,aro:'alto',radios:[20,24],batalla:.986,vaina:.41,caja:.268,angS:73.5,sillin:.69,angD:73,avance:.045,corona:.375,pipa:.145,tuboS:.505,
  baja:.021,alta:.016,biela:.1725,pedal:.125,plato:.1,pinones:[.05,.02],anchoS:.07,largoS:.27,estatura:1.72,tronco:42},
 urbana:{R:.345,goma:.0195,aro:'caja',radios:[28,28],batalla:1.06,vaina:.445,caja:.285,angS:71,sillin:.672,angD:70,avance:.055,corona:.4,pipa:.15,tuboS:.5,
  baja:.0165,alta:.0145,biela:.17,pedal:.13,plato:.088,pinones:[.036,.036],anchoS:.098,largoS:.255,estatura:1.7,tronco:12},
 mtb:{R:.366,goma:.0285,aro:'caja',radios:[28,28],batalla:1.11,vaina:.44,caja:.308,angS:73,sillin:.688,angD:68.5,avance:.046,corona:.49,pipa:.11,tuboS:.43,
  baja:.025,alta:.0195,biela:.1725,pedal:.135,plato:.066,pinones:[.092,.022],anchoS:.071,largoS:.275,estatura:1.74,tronco:28},
 nino:{R:.253,goma:.0245,aro:'caja',radios:[20,20],batalla:.8,vaina:.335,caja:.24,angS:71,sillin:.45,angD:70,avance:.036,corona:.3,pipa:.09,tuboS:.27,
  baja:.0175,alta:.015,biela:.127,pedal:.115,plato:.066,pinones:[.034,.034],anchoS:.076,largoS:.225,estatura:1.28,tronco:15},
 nina:{R:.197,goma:.0215,aro:'caja',radios:[16,16],batalla:.66,vaina:.27,caja:.197,angS:69,sillin:.345,angD:69,avance:.03,corona:.235,pipa:.085,tuboS:.2,
  baja:.0165,alta:.0145,biela:.089,pedal:.1,plato:.05,pinones:[.03,.03],anchoS:.074,largoS:.2,estatura:1.05,tronco:8}
}
// Puntos del cuadro que usan las piezas y las anclas.
function puntos(k){
 const m=medidas[k],h=m.batalla/2,S=[sin(m.angS*rad),cos(m.angS*rad)],D=[sin(m.angD*rad),cos(m.angD*rad)]
 const zb=h-sqrt(m.vaina**2-(m.R-m.caja)**2),B=[0,m.caja,zb],eT=[0,m.R,h],eD=[0,m.R,-h]
 const s=d=>[0,m.caja+S[0]*d,zb+S[1]*d]
 // El eje de dirección pasa detrás de la rueda, a la distancia del avance.
 const q=[0,m.R-m.avance*D[1],-h+m.avance*D[0]],d=l=>[0,q[1]+D[0]*l,q[2]+D[1]*l]
 return {m,h,B,eT,eD,s,d,S,D}
}
function rueda(t,k,cual){
 const {m,eT,eD}=puntos(k),R=m.R,g=m.goma,n=(cual?m.radios[1]:m.radios[0])*(t.medio?.5:1),chica=R<.3
 t.parte=cual?TRAS:DEL;t.desde=cual?eT:eD
 const L=chica?24:28,flanco=k==='urbana'?0xb99a70:GOMA
 // Goma: banda, flanco y borde que entra en el aro.
 const rr=R-g,p=a=>[rr+g*cos(a),g*sin(a)*(k==='ruta'?1:1.02)]
 if(flanco!==GOMA){
  t.tinta(GOMA,.92).torno([[R-g*.13,-g*.62],[R-g*.13,g*.62]],L,{quiebre:60})
  t.tinta(flanco,.85).torno([p(-2.4),[R-g*.13,-g*.62]],L,{quiebre:60}).torno([[R-g*.13,g*.62],p(2.4)],L,{quiebre:60})
 }else t.tinta(GOMA,.92).torno([p(-2.3),[R-g*.13,-g*.62],[R-g*.13,g*.62],p(2.3)],L,{quiebre:60})
 const ra=rr-g*.62,w=g*.78
 if(m.aro==='alto')t.tinta(0x4b4e55,.3,.45).torno([[ra-.034,0],[ra,-w]],L,{quiebre:70}).torno([[ra,w],[ra-.034,0]],L,{quiebre:70})
 else{
  const c=k==='mtb'?0x1b1c1e:chica?0xe4e6e8:CROMO,me=k==='mtb'||chica?.1:.75
  t.tinta(c,.36,me).torno([[ra+.002,w],[ra-.018,0],[ra+.002,-w]],L,{quiebre:30})
 }
 const base=m.aro==='alto'?ra-.03:ra-.016
 // Maza con sus dos alas.
 const mw=chica?.03:.034,al=chica?.018:.022
 t.tinta(k==='mtb'?0x26272a:ALU,.35,.8).torno(t.medio?[[.012,-mw-.014],[al*.9,0],[.012,mw+.014]]:[[.012,-mw-.014],[al,-mw],[.012,0],[al,mw],[.012,mw+.014]],6,{quiebre:40})
 // Radios cruzados: prismas de tres caras, afinados.
 t.tinta(k==='ruta'?0x2a2b2e:0xc3c7ca,.32,.75)
 for(let i=0;i<n;i++){
  const lado=i%2?1:-1,a=(i+.5)/n*2*PI,b=a+((t.medio?i%2:i%4<2)?1:-1)*(k==='ruta'&&!cual?0:.95)
  // Cada radio es una cinta por sus dos caras: de lado se ve igual que uno redondo.
  const A=[lado*mw,cos(b)*al*.86,sin(b)*al*.86],Z=[lado*w*.25,cos(a)*base,sin(a)*base],q=(p,k)=>[p[0],p[1]-sin(a)*k*.0011,p[2]+cos(a)*k*.0011]
  t.piel([[q(A,1),q(A,-1)],[q(Z,1),q(Z,-1)]],{cerrado:false,doble:true})
 }
 // Válvula y reflectivos.
 t.tinta(0x3a3b3d,.5,.5).tubo([[0,cos(.12)*base,sin(.12)*base],[0,cos(.12)*(base-.03),sin(.12)*(base-.03)]],.0028,3,{tapas:[0,0]})
 if(k!=='ruta'&&k!=='mtb'){
  t.tinta(0xf08a1c,.3)
  for(const a of [1.7,1.7+PI]){const r=base*.68,c=[0,cos(a)*r,sin(a)*r];t.caja(c,[.012,.022,.07],-a)}
 }
 if(cual){
  // Piñonera escalonada o piñón solo.
  const [r0,r1]=m.pinones,N=r0>r1?4:1,x0=mw+.003
  for(let i=0;i<N;i++){
   const r=N>1?r0+(r1-r0)*(i/(N-1))**.8:r0,x=x0+i*.0066
   t.tinta(i%2?0x6d7074:0x9da1a5,.34,.85).torno(N>1?[[r,x+.0018],[r-.0165,x+.0019]]:[[r-.014,x+.006],[r,x+.006],[r,x+.009],[r-.014,x+.009]],12,{quiebre:25})
  }
 }
 if(k==='mtb'){
  // Disco de freno, al lado contrario de la cadena.
  t.tinta(0xb4b8bb,.3,.9);const r=.082
  t.torno([[r-.013,-mw-.013],[r,-mw-.012],[r-.013,-mw-.011]],18,{quiebre:25})
  if(!t.medio)for(let i=0;i<5;i++){const a=i/5*2*PI;t.tubo([[-mw-.012,cos(a)*.012,sin(a)*.012],[-mw-.012,cos(a+.35)*(r-.011),sin(a+.35)*(r-.011)]],[.004,.003],3,{tapas:[0,0]})}
 }
 t.desde=[0,0,0]
}
function bielas(t,k){
 const {m,B}=puntos(k),L=m.biela,xp=m.pedal,x0=.046,osc=k==='mtb'||k==='ruta',chica=L<.15
 t.parte=BIELA;t.desde=B
 const r=m.plato,xc=.045
 // Plato: aro con dientes, y araña de cinco brazos.
 t.tinta(osc?0x24262a:ALU,.35,.75).torno([[r-.011,xc-.0015],[r+.003,xc],[r-.011,xc+.0015]],22,{quiebre:25})
 if(k==='ruta')t.torno([[r-.019,xc-.0065],[r-.03,xc-.006]],16,{quiebre:25})
 for(let i=0;i<5;i++){const a=(i+.5)/5*2*PI;t.tubo([[xc+.006,cos(a)*.012,sin(a)*.012],[xc+.003,cos(a)*(r-.006),sin(a)*(r-.006)]],[[.0035,.009],[.0025,.006]],4,{tapas:[0,0],giro:.5})}
 const cb=osc?0x1c1d20:chica?0x2a2b2e:0xb9bdc1,mb=osc||chica?.35:.85
 for(const s of [1,-1]){
  const x=s>0?.058:-.05,xe=s*(xp-.05)
  t.tinta(cb,.34,mb).tubo([[x-s*.003,-s*.015,0],[x+s*.004,s*L*.3,0],[xe,s*(L-.004),0],[xe,s*(L+.013),0]],[[.009,.0165],[.0068,.0115],[.0062,.0115],[.0055,.008]],6,{giro:.5,quiebre:55})
  t.tinta(ACERO,.3,.9).tubo([[xe,s*L,0],[xe+s*.016,s*L,0]],.0055,4,{tapas:[0,0]})
 }
 t.tinta(0x3c3e42,.4,.8).torno([[.0,-.058],[.0115,-.057],[.0115,.066],[0,.067]],6,{quiebre:30})
 // Pedales: jaula o bloque, con sus reflectivos.
 for(const s of [1,-1]){
  t.parte=s>0?PEDD:PEDI;t.desde=suma(B,[s*xp,s*L,0])
  const w=(k==='nina'?.07:chica?.078:.088),d=k==='ruta'?.062:chica?.07:.086
  if(k==='mtb'||k==='ruta'){
   t.tinta(0x1d1e21,.45,.4).caja([0,0,0],[w,k==='ruta'?.014:.017,d],0,.003)
   t.tinta(0x55585c,.35,.8).tubo([[-s*w*.62,0,0],[-s*w*.45,0,0]],.0075,5,{tapas:[0,0]})
  }else{
   t.tinta(PLASTICO,.75);for(const z of [-1,1])t.caja([0,0,z*d*.31],[w,.023,d*.36])
   t.tinta(0x8e9296,.35,.8).tubo([[-s*w*.55,0,0],[s*w*.5,0,0]],.007,4,{tapas:[0,0]})
   t.tinta(0xf08a1c,.3);for(const z of [-1,1])t.piel([[[w*.3*z,-.006,z*d*.496],[w*.3*z,.006,z*d*.496]],[[-w*.3*z,-.006,z*d*.496],[-w*.3*z,.006,z*d*.496]]],{cerrado:false})
  }
 }
 t.desde=[0,0,0]
}
function sillin(t,k,c,ang=0){
 const {m}=puntos(k),W=m.anchoS,L=m.largoS,n=t.medio?5:7
 // c: punto donde se apoyan los isquiones. Las secciones van de la punta a la cola.
 const forma=[[-.66,.12,-.008,.016],[-.62,.25,0,.026],[-.12,.44,0,.034],[.18,.95,.002,.04],[.31,.97,.005,.034],[.365,.6,-.002,.016]]
 const g=k==='urbana'||k==='nino'||k==='nina'?1.45:1
 const col={ruta:0x1a1a1c,mtb:0x1d1d1f,urbana:0x5b3520,nino:0x1f2023,nina:0xf2eef0}[k]
 t.tinta(col,.62,0,0,k==='nina'?1:0)
 t.cortes(forma.map(([z,w,y,h])=>[c[2]+z*L,Array.from({length:n},(_,j)=>{
  const u=j/(n-1)*2-1,q=Math.sign(u)*abs(u)**.8,x=q*W*w
  return [c[0]+x,c[1]+y*g-(abs(u)**3.2)*h*g*.9-(k==='ruta'&&abs(u)<.2&&z>-.5&&z<.28?.005:0)]
 })]),{cerrado:false,quiebre:70,doble:true,matiz:p=>p[1]<c[1]-h0(g)?.55:1})
 function h0(g){return .024*g}
 // Rieles y abrazadera.
 t.tinta(ACERO,.3,.9).ambos(()=>t.tubo([[.01,c[1]-.016*g,c[2]-L*.55],[.021,c[1]-.04*g,c[2]-L*.2],[.021,c[1]-.041*g,c[2]+L*.08],[W*.55,c[1]-.02*g,c[2]+L*.27]],.0036,3,{tapas:[0,0]}))
}
const cable=(t,p,n=2,r=.0024,c=0x101011)=>t.medio||t.tinta(c,.5).tubo(curva(p,min(n,2)),r,3,{tapas:[0,0],quiebre:180})
export function bici(k){
 const t=new Taller(),{m,h,B,eT,eD,s,d,S,D}=puntos(k),R=m.R,chica=R<.3,an={}
 rueda(t,k,1);rueda(t,k,0);bielas(t,k);t.parte=FIJO
 const pintura=(r=.3,me=.05)=>t.tinta(BLANCO,r,me,1),detalle=(r=.3)=>t.tinta(BLANCO,r,.05,0,1)
 const c0=d(m.corona-m.avance*.0),p0=d(m.corona+.012),p1=d(m.corona+.012+m.pipa),top=s(m.tuboS),N=7
 // ---- Cuadro ----
 const dir=(a,b)=>{const v=suma(b,a,-1),l=hypot(...v);return v.map(x=>x/l)}
 const DT0=suma(p0,[0,D[0]*.028,D[1]*.028]),TT0=suma(p1,[0,-D[0]*.024,-D[1]*.024])
 const forma=k==='mtb'?[m.baja*.9,m.baja*1.12]:k==='ruta'?[m.baja*.92,m.baja]:m.baja
 pintura()
 if(k==='nina'){
  // Tubo bajo y arqueado, para subirse fácil.
  const a=curva([DT0,entre(DT0,B,.45).map((v,i)=>v-(i===1?.022:0)),suma(B,[0,.012,-.012])],3);t.tubo(a,m.baja,N,{tapas:[0,0]})
  t.tubo(curva([TT0,entre(TT0,s(.12),.5).map((v,i)=>v-(i===1?.03:0)),s(.12)],3),m.alta,N,{tapas:[0,0]})
 }else{
  // Tubo diagonal con su franja de color.
  const f=k==='urbana'?[.42,.5]:[.3,.62],q=x=>entre(DT0,B,x)
  t.tubo([DT0,q(f[0])],[forma,forma],N,{tapas:[0,0]});detalle().tubo([q(f[0]),q(f[1])],[forma,forma],N,{tapas:[0,0]});pintura().tubo([q(f[1]),B],[forma,forma],N,{tapas:[0,0]})
  const T1=k==='mtb'?s(m.tuboS-.012):k==='nino'?s(m.tuboS-.02):s(m.tuboS-.016)
  t.tubo(k==='mtb'?curva([TT0,entre(TT0,T1,.5).map((v,i)=>v+(i===1?.012:0)),T1],3):[TT0,T1],k==='mtb'?m.alta:m.alta,N,{tapas:[0,0]})
 }
 t.tubo([B,s(m.tuboS+.012)],m.alta*1.06,N,{tapas:[0,1]})
 // Caja de centro y pipa con sus tazas.
 t.torno([[.0,-.036],[.021,-.035],[.021,.035],[0,.036]],7,{centro:B})
 t.tubo([p0,entre(p0,p1,.5),p1],[m.alta*1.28,m.alta*1.12,m.alta*1.25],8,{tapas:[0,0]})
 t.tinta(0x1b1c1e,.35,.6);for(const [a,b] of [[p0,-.007],[p1,.008]])t.tubo([a,suma(a,[0,D[0]*b,D[1]*b])],m.alta*1.36,8)
 // Vainas y tirantes, separados para que pase la goma.
 const ds=.064,st=s(m.tuboS-(k==='ruta'?.02:.028)),lib=m.goma+.013
 pintura().ambos(()=>{
  t.tubo([suma(B,[.02,-.002,.006]),entre(suma(B,[lib+.006,0,.01]),[lib+.012,R,h],.3),entre([.03,B[1],B[2]],[ds,R,h],.62).map((v,i)=>i?v:lib+.022),[ds,R,h-.018]],[[.0085,.012],[.008,.011],.0085,.0065],5,{tapas:[0,1]})
  t.tubo([suma(st,[.009,0,0]),entre(suma(st,[lib,0,0]),[ds,R,h],.16),entre(suma(st,[lib+.012,0,0]),[ds,R,h],.55),[ds,R+.016,h-.004]],k==='ruta'?.0068:.0082,5,{tapas:[0,1]})
 })
 // Punteras, cierres y abrazadera del sillín.
 t.tinta(ALU,.35,.8).ambos(l=>{
  t.tubo([[ds-.005,R,h],[ds+.005,R,h]],.015,6,{ref:[0,1,0],tapas:[0,1]})
  t.tinta(ACERO,.3,.9).tubo([[ds+.004,R,h],[ds+.014,R,h]],.008,5,{ref:[0,1,0],tapas:[0,1]})
 })
 t.tinta(0x24262a,.4,.6).tubo([s(m.tuboS+.002),s(m.tuboS+.018)],m.alta*1.32,8,{tapas:[0,1]})
 // ---- Sillín y tija ----
 const as=[0,m.caja+S[0]*m.sillin,B[2]+S[1]*m.sillin]
 t.tinta(k==='urbana'||chica?CROMO:0x1a1b1d,.32,k==='urbana'||chica?.9:.4).tubo([s(m.tuboS),s(m.sillin-(chica?.052:.046))],k==='mtb'?.0155:.0137,7,{tapas:[0,0]})
 t.tinta(0x2b2d30,.4,.6).caja([0,as[1]-(chica?.058:.044),as[2]],[.05,.016,.034])
 sillin(t,k,as);an.sillin=as.map((v,i)=>i===1?v+(k==='urbana'?.004:.002):v)
 // ---- Horquilla ----
 const xh=m.goma+.02+(k==='ruta'?.004:.006),xe=k==='ruta'?.05:chica?.048:.052
 if(k==='mtb'){
  // Suspensión: corona, barras, botellas con puente.
  const x=.062,av=m.avance,F=[-(-D[1])*0,0],alza=l=>suma(d(l),[0,D[1]*av,-D[0]*av])
  t.tinta(0x1c1d20,.4,.2).ambos(()=>{t.tubo([suma(d(m.corona-.012),[.0,0,0]),suma(alza(m.corona-.022),[x*.6,0,0]),suma(alza(m.corona-.026),[x,0,0])],[[.021,.018],[.02,.018],[.021,.02]],6,{ref:[0,0,1],tapas:[0,0]})
   t.tubo([suma(alza(m.corona-.05),[x,0,0]),suma(alza(m.corona+.004),[x,0,0])],.0205,8,{tapas:[0,1]})})
  t.tinta(0xc2a36a,.18,.9).ambos(()=>t.tubo([suma(alza(m.corona-.05),[x,0,0]),suma(alza(m.corona-.155),[x,0,0])],.0162,8,{tapas:[0,0]}))
  detalle(.32).ambos(()=>t.tubo([suma(alza(m.corona-.15),[x,0,0]),suma(alza(m.corona-.17),[x,0,0]),suma(alza(.09),[x,0,0]),suma(alza(.012),[x-.002,0,0]),suma(alza(-.016),[x-.004,0,0])],[.0225,.0215,.0195,.017,.012],7,{tapas:[0,1]}))
  const pu=alza(m.corona-.168);detalle(.32).tubo([[-x,pu[1],pu[2]-.012],[-x*.72,pu[1]+.032,pu[2]-.018],[0,pu[1]+.048,pu[2]-.022],[x*.72,pu[1]+.032,pu[2]-.018],[x,pu[1],pu[2]-.012]],[[.012,.007],[.012,.007],[.013,.007],[.012,.007],[.012,.007]],4,{ref:[0,0,1],giro:.5})
  t.tinta(0xc33b2c,.35,.5).tubo([suma(alza(m.corona+.004),[x,0,0]),suma(alza(m.corona+.012),[x,0,0])],.012,8)
  // Pinza de freno delantera.
  t.tinta(0x222326,.4,.5).caja([-.052,R+.052,-h+.058],[.03,.05,.028],-.6,.006)
 }else{
  const curvo=k!=='ruta'
  pintura().ambos(()=>{
   const a=suma(d(m.corona-.004),[xh*.55,0,0]),b=suma(d(m.corona-.022),[xh,0,0]),c=suma(d(m.corona*.42),[xe-.001,0,0]),e=[xe,R,-h]
   // La de paseo se curva abajo, hacia adelante.
   const mitad=curvo?suma(d(m.corona*.16),[xe,0,0]).map((v,i)=>i===2?v-m.avance*.38:v):entre(c,e,.55)
   t.tubo(curvo?[a,b,c,mitad,e]:[a,b,entre(b,e,.5),e],curvo?[[.012,.013],[.0125,.0145],.0115,.0095,.008]:[[.012,.016],[.0095,.019],[.008,.0145],[.0065,.009]],6,{tapas:[0,1]})
  })
  pintura().tubo([suma(d(m.corona-.006),[-xh*.8,0,0]),suma(d(m.corona-.002),[0,0,0]),suma(d(m.corona-.006),[xh*.8,0,0])],[[.013,.016],[.015,.018],[.013,.016]],6,{ref:[0,1,0]})
 }
 t.tinta(ACERO,.3,.9).ambos(()=>t.tubo([[xe-.004,R,-h],[xe+.013,R,-h]],.0085,6,{ref:[0,1,0],tapas:[0,1]}))
 // ---- Cadena y cambios ----
 const xc=.045,rp=m.plato+.002,ru=k==='ruta'?.032:k==='mtb'?.05:m.pinones[0]+.002,desv=k==='ruta'||k==='mtb'
 {
  const dy=B[1]-R,dz=B[2]-h,l=hypot(dy,dz),al=Math.atan2(dz,dy),q=(c,r,a)=>[xc,c[1]+r*cos(a),c[2]+r*sin(a)]
  const g=Math.asin((rp-ru)/l),pts=[],g2=desv?0:g
  // Rama alta: del piñón al plato; vuelta por el plato; rama baja al piñón o al tensor.
  const alto=al+PI/2+0,signo=cos(al+PI/2)>0?1:-1,A=al+signo*(PI/2),up=a=>A+signo*a
  const tira=(a,b,n)=>{for(let i=0;i<n;i++)pts.push(entre(a,b,i/n))}
  tira(q(eT,ru,A+signo*g),q(B,rp,A+signo*g),k==='ruta'||k==='mtb'?6:5)
  const NP=9,giroP=-signo*(PI+2*g)
  for(let i=0;i<NP;i++)pts.push(q(B,rp,A+signo*g+giroP*i/NP))
  const bajo=q(B,rp,A+signo*g+giroP)
  if(desv){
   const j1=[xc,R-(k==='mtb'?.115:.062),h-.012],j2=[xc,j1[1]-(k==='mtb'?.075:.052),h-.045+(k==='mtb'?.03:0)],rj=.016
   an._j=[j1,j2]
   tira(bajo,[xc,j2[1]-rj*.7,j2[2]-rj*.7],5);pts.push([xc,j2[1]-rj,j2[2]+.004],[xc,j2[1],j2[2]+rj],[xc,(j1[1]+j2[1])/2,(j1[2]+j2[2])/2+.002],[xc,j1[1]-.004,j1[2]-rj],[xc,j1[1]+rj,j1[2]-rj*.6])
   const f=q(eT,ru,A-signo*2.2);pts.push(f)
   for(let i=1;i<=4;i++)pts.push(q(eT,ru,A-signo*2.2+signo*2.2*i/4))
  }else{
   tira(bajo,q(eT,ru,A+signo*g+giroP),5);for(let i=0;i<=5;i++)pts.push(q(eT,ru,A+signo*g+giroP-signo*(PI-2*g)*i/5))
  }
  let i=0;t.tinta(0x6f7276,.42,.8)
  const an4=pts.map((p,i)=>{const w=i%2?.0032:.0022;return {p,w}})
  const usar=(_,i)=>!t.medio||i%2===0||i===pts.length-1
  t.tubo(pts.filter(usar),an4.filter(usar).map(({w})=>[w,.0044]),t.medio?3:4,{tapas:[0,0],giro:.5,quiebre:80})
  if(desv){
   const [j1,j2]=an._j,o=0x1d1e21
   t.tinta(o,.4,.4).tubo([[ds+.004,R-.012,h+.004],[ds+.012,R-.04,h+.02],[ds+.006,j1[1]+.022,j1[2]+.012]],[[.009,.01],[.011,.013],[.01,.011]],6)
   t.caja([ds-.004,j1[1]+.012,j1[2]+.002],[.026,.03,.036],.3)
   t.tubo([[xc+.007,j1[1]+.008,j1[2]],[xc+.007,j2[1]-.008,j2[2]]],[[.0015,.011],[.0015,.011]],6,{ref:[1,0,0]})
   t.tinta(0x2c2e31,.5).torno([[0,-.003],[.0125,-.003],[.0125,.003],[0,.003]].slice(1),8,{centro:j1}).torno([[.0125,-.003],[.0125,.003],[0,.003]],8,{centro:j2})
   cable(t,[[ds+.004,R+.01,h-.05],[ds+.012,R+.012,h+.03],[ds+.014,R-.03,h+.034]],4)
   if(k==='ruta'){t.tinta(0x26282b,.4,.5).caja([.047,B[1]+rp+.006,B[2]+.026],[.012,.034,.05],-.35);t.tubo([[.02,B[1]+rp+.03,B[2]+.05],[.045,B[1]+rp+.014,B[2]+.036]],.007,5)}
  }
 }
 delete an._j
 // ---- Manubrio ----
 const bujes=(e,x)=>suma(e,[x,0,0])
 if(k==='ruta'){
  const base=suma(p1,[0,D[0]*.022,D[1]*.022]),y=base[1]+.004,z=base[2]-.098,H=[0,y,z],x=.2
  t.tinta(0x1c1d20,.36,.4).tubo([suma(p1,[0,D[0]*.006,D[1]*.006]),suma(p1,[0,D[0]*.044,D[1]*.044])],.0165,8)
  t.tubo([base,H],[[.0155,.0175],[.0155,.018]],6,{tapas:[0,0]});t.tubo([[-.022,y,z],[.022,y,z]],.0195,8,{ref:[0,1,0]})
  const medio=[[0,y,z],[.075,y,z],[.17,y,z],[.192,y-.001,z-.018],[x,y-.004,z-.052],[x+.002,y-.018,z-.088],[x+.004,y-.052,z-.1],[x+.006,y-.09,z-.086],[x+.008,y-.116,z-.05],[x+.009,y-.121,z+.03]]
  t.tinta(0x1c1d20,.36,.4).ambos(()=>t.tubo(medio.slice(0,2),.0138,6,{tapas:[0,0],ref:[0,1,0]}))
  t.tinta(0x18181a,.88).ambos(()=>t.tubo(medio.slice(1),.0163,5,{ref:[0,1,0],tapas:[0,1]}))
  // Manetas: cuerpo de goma, cuerno y palanca.
  t.ambos(()=>{
   t.tinta(0x161617,.8).tubo([[x+.001,y-.008,z-.058],[x+.001,y-.002,z-.088],[x,y+.003,z-.122],[x,y+.014,z-.14],[x,y+.032,z-.148],[x,y+.039,z-.146]],[[.015,.016],[.0155,.0195],[.0145,.019],[.0138,.0185],[.0125,.0145],[.007,.008]],6,{tapas:[0,1]})
   t.tinta(0x9a9ea3,.3,.85).tubo([[x,y-.004,z-.142],[x+.003,y-.03,z-.154],[x+.008,y-.066,z-.151],[x+.015,y-.108,z-.13]],[[.006,.008],[.0075,.005],[.0085,.0042],[.0055,.003]],4,{quiebre:100,tapas:[0,1]})
  })
  t.ambos(q=>cable(t,[[x-.004,y-.02,z-.05],[.12,y-.045,z-.075],[.035,y-.075,z-.03],[.016,p1[1]-.07,p1[2]-.02]],4))
  an.punoDer=[x,y+.02,z-.092];an.ejePuno=[0,-.06,.998];an.radioPuno=.017
  an.manoArriba=[.13,y+.0163,z];an.manoAbajo=[x+.009,y-.122,z+.005]
  an.sostiene='manetas'
 }else if(k==='mtb'){
  const base=suma(p1,[0,D[0]*.03,D[1]*.03]),H=[0,base[1]+.012,base[2]-.062],[,y,z]=H
  t.tinta(0x1b1c1e,.36,.4).tubo([p1,suma(p1,[0,D[0]*.052,D[1]*.052])],.018,8).tubo([base,H],[[.018,.02],[.018,.019]],6,{tapas:[0,0]}).tubo([[-.024,y,z],[.024,y,z]],.0215,8,{ref:[0,1,0]})
  const g=[[0,y,z],[.05,y,z],[.095,y+.012,z+.004],[.2,y+.018,z+.018],[.345,y+.022,z+.042]]
  t.ambos(()=>t.tinta(0x1b1c1e,.36,.4).tubo(g,[.0158,.0155,.0135,.0115,.011],6,{ref:[0,1,0],tapas:[0,0]}))
  const P=a=>entre(g[3],g[4],a)
  t.ambos(q=>{
   t.tinta(0x18181a,.9).tubo([P(.2),P(.95),P(1.01)],[.0162,.0165,.0185],7,{ref:[0,1,0],tapas:[0,1]})
   detalle(.4).tubo([P(.14),P(.2)],.0178,7,{ref:[0,1,0]})
   // Freno hidráulico con su palanca y el mando de cambios.
   const a=P(-.12);t.tinta(0x1d1e21,.4,.4).tubo([suma(a,[-.012,-.004,-.012]),suma(a,[.03,-.012,-.034])],[[.009,.01],[.007,.008]],6)
   t.tinta(0xb9bdc1,.3,.8).tubo(curva([suma(a,[.024,-.012,-.034]),suma(a,[.06,-.016,-.052]),suma(a,[.115,-.014,-.05])],1),[[.004,.005],.004,.0045],4)
   t.tinta(0x1d1e21,.45,.2).caja(suma(a,[-.014,-.022,.004]),[.03,.018,.034],.2)
   cable(t,[suma(a,[-.02,-.006,-.016]),[.1,y-.03,z-.075],[.035,y-.09,z-.04],q>0?[.02,p1[1]-.07,p1[2]+.02]:[.055,y-.2,z-.02]],4)
  })
  an.punoDer=P(.58);an.ejePuno=unirV(P(1),P(0));an.radioPuno=.0165;an.sostiene='puño'
 }else{
  // Potencia alta y manubrio que vuelve hacia el ciclista.
  const u=k==='urbana',alto=u?.115:k==='nino'?.05:.045,base=suma(p1,[0,D[0]*alto,D[1]*alto]),H=suma(base,[0,.006,u?-.045:-.028]),[,y,z]=H
  t.tinta(CROMO,.2,.95).tubo([p1,base],.0112,8).tubo([suma(base,[0,-.004,0]),H],[[.0125,.0135],.0135],8).tubo([[-.02,y,z],[.02,y,z]],.0168,10,{ref:[0,1,0]})
  const g=u?[[0,y,z],[.05,y,z],[.105,y+.036,z-.018],[.17,y+.06,z-.012],[.235,y+.064,z+.045],[.268,y+.06,z+.1],[.29,y+.052,z+.215]]
   :k==='nino'?[[0,y,z],[.04,y,z],[.085,y+.07,z+.006],[.13,y+.088,z+.012],[.26,y+.094,z+.05]]:[[0,y,z],[.035,y,z],[.07,y+.062,z+.006],[.11,y+.078,z+.014],[.215,y+.082,z+.05]]
  const c=curva(g,2),col=u||k==='nina'?[CROMO,.2,.95]:[0x1d1e21,.35,.3]
  t.ambos(()=>t.tinta(...col).tubo(c,.0112,5,{ref:[0,1,0],tapas:[0,0]}))
  const a=g.at(-2),b=g.at(-1),P=x=>entre(a,b,x),q0=u?.0:.32,rg=chica?.0142:.0158
  t.ambos(q=>{
   if(u)t.tinta(0x5b3520,.75);else t.tinta(k==='nina'?0xf5f1f3:0x1b1c1e,.8,0,0,1)
   t.tubo([P(q0),P(.97),P(1.02)],[rg*1.03,rg,rg*1.14],7,{ref:[0,1,0]})
   // Palanca de freno.
   const o=P(u?-.08:.22),dd=unirV(b,a),lado=u?[-.004,-.012,-.0]:[0,-.008,-.02]
   t.tinta(u?CROMO:0x2a2c2f,.3,u?.9:.4).tubo([suma(o,[0,0,0]),suma(suma(o,lado),dd,.012)],.0085,6)
   t.tubo(curva([suma(suma(o,lado),dd,.01),suma(suma(suma(o,lado),dd,.05),lado,1.7),suma(suma(suma(o,lado),dd,chica?.08:.1),lado,1.5)],1),[[.004,.005],.0042,.0045],4)
   cable(t,u?[suma(o,[-.004,-.012,-.006]),[.19,y+.02,z-.075],[.06,y-.05,z-.06],q>0?[.02,p1[1]-.09,p1[2]+.02]:[.014,m.corona+R*.45,z-.035]]:
     [suma(o,[-.006,-.01,-.014]),[.09,y+.045,z-.075],[.025,y-.05,z-.055],q>0?[.018,p1[1]-.06,p1[2]+.02]:[.012,R*2+.05,z-.03]],4)
   if(k==='nina'){
    // Cintas de colores en la punta del puño.
    const cs=[[0xffd23f,-.2],[0xff5fa2,.4],[0x55c7f0,-.4],[0xffffff,.15]]
    for(const [c,e] of t.medio?cs.slice(0,2):cs)t.tinta(c,.5).tubo([P(1),suma(P(1),[.035,-.012+e*.03,.02+e*.03]),suma(P(1),[.052,-.075,.035+e*.05])],[[.0012,.004],[.0012,.0045],[.0008,.003]],3,{tapas:[0,0]})
   }
  })
  // Timbre.
  t.tinta(CROMO,.18,.95).tubo([suma(g[1],[.028,.028,.004]),suma(g[1],[.028,.034,.004]),suma(g[1],[.028,.046,.004]),suma(g[1],[.028,.054,.004])],[.024,.026,.02,.006],8,{tapas:[1,0]})
  an.punoDer=P(q0+(1-q0)*.52);an.ejePuno=unirV(b,a);an.radioPuno=rg;an.sostiene='puño'
 }
 // ---- Frenos de aro ----
 const freno=(c,at,f)=>{
  // c: centro del aro arriba; f: hacia dónde sale la pinza.
  t.tinta(k==='ruta'?0x1f2124:CROMO,.32,k==='ruta'?.5:.85)
  const w=m.goma+.012,r=R-m.goma*1.9,yy=c[1],zz=c[2]
  t.ambos(()=>t.tubo([[-.004,yy+.03,zz+f*.012],[w*.95,yy+.018,zz+f*.014],[w+.002,yy-.03,zz+f*.008]],[[.006,.007],[.0058,.008],[.005,.006]],4,{giro:.5,quiebre:100,tapas:[0,1]}))
  t.tinta(0x141415,.9).ambos(()=>t.caja([m.goma*.9+.007,yy-.032,zz+f*.002],[.009,.012,.045],at))
 }
 if(k!=='mtb'){
  const a1=Math.atan2(d(m.corona)[2]+h,d(m.corona)[1]-R),rr=R+.012
  freno([0,R+rr*cos(a1),-h+rr*sin(a1)-.018],a1,-1)
  const st2=entre(st,[0,R,h],.25),a2=Math.atan2(st2[2]-h,st2[1]-R)
  if(k!=='nina'){freno([0,R+rr*cos(a2),h+rr*sin(a2)+(k==='ruta'?.012:.004)],a2,1);pintura().ambos(()=>t.tubo([[0,R+(rr+.016)*cos(a2),h+(rr+.016)*sin(a2)],[lib+.004,R+(rr+.012)*cos(a2),h+(rr+.012)*sin(a2)]],.006,5,{tapas:[0,0],ref:[0,1,0]}))}
 }else t.tinta(0x222326,.4,.5).caja([-.05,R+.045,h-.05],[.028,.046,.03],.7,.006)
 // Cable del freno trasero o del cambio bajo el tubo horizontal.
 if(k!=='nina')cable(t,[suma(TT0,[.012,-m.alta-.004,.02]),entre(suma(TT0,[.01,-m.alta-.004,0]),suma(top,[.01,-m.alta-.004,0]),.5),suma(top,[.012,-m.alta-.012,-.02])],1,.0022)
 // ---- Caramañola en su portacaramañola ----
 if(k==='ruta'||k==='mtb'){
  const u=dir(B,DT0),n=[0,u[2]*-1,u[1]].map((v,i)=>i===1?abs(u[2]):i===2?u[1]:0),c=suma(entre(B,DT0,k==='mtb'?.3:.32),n,m.baja+.041)
  // n: perpendicular al tubo diagonal, hacia el sillín.
  if(!t.medio)t.tinta(0x18191b,.4,.3).ambos(()=>t.tubo([suma(suma(c,n,-.036),u,.07),suma(suma(suma(c,[.037,0,0]),n,-.014),u,.05),suma(suma(suma(c,[.034,0,0]),n,.018),u,.02),suma(suma(suma(c,[.014,0,0]),n,.037),u,-.04),suma(suma(c,n,-.034),u,-.05)],.0028,3,{tapas:[0,0]}))
  botella(t,suma(c,u,-.055),u)
 }
 if(k==='urbana'){
  // Guardabarros con tirantes, parrilla, cubrecadena, farola y pata.
  const G=(c,a0,a1)=>pintura(.28).torno([[R+.012,-.027],[R+.023,-.014],[R+.023,.014],[R+.012,.027]],11,{centro:c,arco:[a0,a1],quiebre:80}).torno([[R+.012,.027],[R+.012,-.027]],11,{centro:c,arco:[a0,a1]})
  G(eT,-1.35,1.75);G(eD,-1.02,1.25)
  t.tinta(CROMO,.25,.9).ambos(()=>{
   for(const [c,a] of [[eT,1.45],[eD,1.05]])t.tubo([[.058,R,c[2]],[.024,R+(R+.018)*cos(a),c[2]+(R+.018)*sin(a)]],.0022,4,{tapas:[0,0]})
  })
  const yp=R*2+.055,z0=st[2]+.05,z1=h+.13
  t.tinta(0x1e2023,.4,.3).ambos(()=>{
   t.tubo([[.02,yp-.05,z0-.03],[.055,yp,z0+.03],[.062,yp,z0+.1],[.062,yp,z1-.02],[.04,yp,z1+.02],[0,yp,z1+.022]],.0058,4,{tapas:[0,0]})
   t.tubo([[ds+.006,R+.012,h],[.064,yp,h-.05]],.005,4,{tapas:[0,0]}).tubo([[ds+.006,R+.012,h],[.064,yp,h+.075]],.005,4,{tapas:[0,0]})
  })
  for(let i=0;i<5;i+=t.medio?2:1){const z=z0+.06+i*.062;t.tubo([[-.06,yp,z],[.06,yp,z]],.0042,4,{tapas:[0,0],ref:[0,1,0]})}
  t.tinta(0xc01f1a,.25).caja([0,yp-.022,z1+.024],[.07,.032,.012])
  pintura(.3).tubo([[.066,B[1],B[2]-rp-.012],[.066,B[1]+.03,B[2]-.03],[.066,B[1]+.047,B[2]+.03],[.066,R+.035,h-.05],[.066,R+.02,h-.005]],[[.004,.012],[.005,.062],[.005,.048],[.005,.03],[.004,.018]],6)
  const f=d(m.corona+.02);t.tinta(0x1b1c1e,.4,.3).tubo([[0,f[1]+.012,f[2]-.03],[0,f[1]+.018,f[2]-.06]],.007,5)
  t.tinta(CROMO,.2,.9).tubo([[0,f[1]+.025,f[2]-.045],[0,f[1]+.025,f[2]-.06],[0,f[1]+.024,f[2]-.1],[0,f[1]+.024,f[2]-.104]],[.012,.026,.034,.034],8,{tapas:[1,0]})
  t.tinta(0xf4f1e2,.15).tubo([[0,f[1]+.024,f[2]-.103],[0,f[1]+.024,f[2]-.107]],[.032,.02],8,{tapas:[0,1]})
  t.tinta(0x2a2c2f,.4,.6).tubo([[-.03,B[1]-.012,B[2]+.05],[-.062,B[1]-.02,B[2]+.09],[-.075,B[1]-.005,B[2]+.3]],[.008,.0065,.006],5)
  an.silla=[0,yp+.006,h-.06]
 }
 if(k==='mtb')an.silla=[0,R*2+.06,h-.05]
 if(chica&&k==='nino'){
  // Cubrecadena corto, guardabarros de plástico y reflectivos.
  detalle(.45).tubo([[.066,B[1]+.004,B[2]-rp-.01],[.066,B[1]+.03,B[2]-.02],[.066,B[1]+.036,B[2]+.05],[.066,R+.026,h-.05]],[[.004,.012],[.005,.044],[.005,.034],[.004,.016]],6)
 }
 if(k==='nina'){
  detalle(.45).tubo([[.064,B[1],B[2]-rp-.012],[.064,B[1]+.006,B[2]-.03],[.064,B[1]+.004,B[2]+.03],[.064,R,h-.05],[.064,R,h+.034]],[[.004,.014],[.005,.054],[.005,.05],[.005,.04],[.004,.02]],8)
  // Rueditas de apoyo con su brazo.
  t.ambos(()=>{
   t.tinta(ACERO,.35,.85).tubo([[ds+.012,R+.012,h],[ds+.016,R-.03,h],[.125,.095,h+.012],[.128,.05,h+.012]],[[.003,.012],[.003,.012],[.003,.012],[.003,.01]],4,{giro:.5})
   t.tinta(0x1c1c1e,.8).torno([[.036,-.012],[.0535,-.008],[.0535,.008],[.036,.012]],11,{centro:[.146,.055,h+.012],quiebre:50})
   detalle(.5).torno([[0,-.007],[.036,-.012]],11,{centro:[.146,.055,h+.012]}).torno([[.036,.012],[0,.007]],11,{centro:[.146,.055,h+.012]})
  })
  // Canasta tejida al frente.
  const f=[0,an.punoDer[1]-.045,d(m.corona+.1)[2]-.118]
  t.tinta(0xf6f2ee,.7);const W=.092,H=.105,DP=.066,pared=(q,y)=>[[W*q,y,DP*q],[-W*q,y,DP*q],[-W*q,y,-DP*q],[W*q,y,-DP*q]].flatMap(([x,y,z],i,a)=>{const [X,Y,Z]=a[(i+1)%4];return [[x*.92+X*.08,y,z*.92+Z*.08],[x*.5+X*.5,y,z*.5+Z*.5],[x*.08+X*.92,y,z*.08+Z*.92]]}).map(p=>suma(f,p))
  const filas=[];for(let i=0;i<=2;i+=t.medio?2:1)filas.push(pared(.8+.1*i,-H+H*i/2))
  t.piel(filas.map(r=>r.slice().reverse()),{doble:true,tapas:[1,0],quiebre:25})
  detalle(.5).tubo([...pared(1.02,0),pared(1.02,0)[0]],.006,3,{tapas:[0,0],ref:[0,1,0]})
 }
 an.punoIzq=[-an.punoDer[0],an.punoDer[1],an.punoDer[2]]
 const plato=m.plato,pin=k==='ruta'?.032:k==='mtb'?.05:m.pinones[0],rel={ruta:2.6,urbana:2.44,mtb:1.8,nino:1.95,nina:1.7}[k]
 Object.assign(an,{biela:[B[1],B[2]],largoBiela:m.biela,pedalX:m.pedal,altoPedal:k==='ruta'?.0075:k==='mtb'?.009:.0125,ejeTras:[R,h],ejeDel:[R,-h],radioRueda:R,relacion:rel,avance:rel*2*PI*R,ciclo:Math.round(1/(rel%1))%1?1:cicloDe(rel),estatura:m.estatura,tronco:m.tronco})
 return {t,anclas:an}
}
// Vueltas de biela tras las que las ruedas vuelven al mismo punto.
function cicloDe(r){for(let i=1;i<200;i++)if(abs(r*i-Math.round(r*i))<1e-6)return i;return 1}
function unirV(a,b){const v=suma(a,b,-1),l=hypot(...v);return v.map(x=>x/l)}
export function botella(t,o,u,libre){
 const p=q=>suma(o,u,q),n=libre?12:8
 t.tinta(0xe9edf0,.35,0,0,1).tubo(libre?[p(0),p(.006),p(.1),p(.113),p(.15),p(.158)]:[p(0),p(.1),p(.113),p(.158)],libre?[.031,.0355,.0355,.0322,.031,.026]:[.0345,.0355,.0322,.029],n,{quiebre:45,tapas:[1,0]})
 t.tinta(0x1c1d1f,.45).tubo([p(.157),p(.172),p(.176)],[.0285,.0285,.024],n,{tapas:[0,1]}).tubo([p(.176),p(.184),p(.196)],[.012,.0095,.0085],5,{tapas:[0,1]})
}
// Nivel lejano: la silueta con los mismos colores y las mismas partes móviles.
export function lejana(k,an){
 const t=new Taller(),{m,B,eT,eD,s,d}=puntos(k),R=m.R,g=m.goma,chica=R<.3,o={tapas:[0,0],quiebre:180}
 const aro=k==='ruta'||k==='mtb'?0x2a2b2e:0xc9ccd0,llanta={ruta:[0x3b3d42,.2],mtb:[0x232426,.35],urbana:[0xc4ab82,.05],nino:[0x8b8d90,.05],nina:[0x8b8d90,.05]}[k]
 for(const [c,p] of [[eT,TRAS],[eD,DEL]]){
  t.parte=p;t.desde=c
  // La goma y el aro en dos caras inclinadas, del color del aro al negro, y una por dentro para ver el lado de allá.
  const gris=p=>hypot(p[1],p[2])>R-g*1.2?llanta[1]:1,ri=R-g*(k==='ruta'||k==='mtb'?2.4:3)
  t.tinta(llanta[0],.7).torno([[ri,-g],[R-g*.1,-g*.35]],10,{...o,matiz:gris}).torno([[R-g*.1,g*.35],[ri,g]],10,{...o,matiz:gris}).torno([[ri,g],[ri,-g]],10,o).tinta(GOMA,.9).torno([[R-g*.1,-g*.35],[R-g*.1,g*.35]],10,o)
  t.tinta(aro,.4,.4);for(const a of [.4,1.97]){const q=(l,e)=>[0,l*cos(a)*(R-g*2)-sin(a)*e,l*sin(a)*(R-g*2)+cos(a)*e];t.piel([[q(1,.003),q(1,-.003)],[q(-1,.003),q(-1,-.003)]],{cerrado:false,doble:true})}
 }
 t.parte=BIELA;t.desde=B
 t.tinta(0x3a3c40,.4,.6).torno([[m.plato,.05],[0,.055]],6,o)
 for(const l of [1,-1])t.tinta(k==='ruta'||k==='mtb'?0x1c1d20:0xa9adb1,.35,.6).tubo([[l*.05,0,0],[l*(m.pedal-.05),l*m.biela,0]],.009,3,o)
 for(const l of [1,-1]){t.parte=l>0?PEDD:PEDI;t.desde=suma(B,[l*m.pedal,l*m.biela,0]);t.tinta(0x1d1e21,.6).tubo([[-.045,0,0],[.045,0,0]],[[.008,.036],[.008,.036]],4,o)}
 t.parte=FIJO;t.desde=[0,0,0]
 const P=()=>t.tinta(BLANCO,.32,.05,1),p0=d(m.corona+.012),p1=d(m.corona+.012+m.pipa),T=k==='nina'?s(.12):s(m.tuboS-.016),D0=suma(p0,[0,.02,.01]),T0=suma(p1,[0,-.02,-.008])
 P().tubo([D0,B],m.baja*1.15,3,o).tubo([T0,T],m.alta*1.1,3,o).tubo([B,s(m.tuboS)],m.alta*1.1,3,o).tubo([p0,p1],m.alta*1.6,3,o)
 t.ambos(()=>t.tubo([[.03,B[1],B[2]],[.06,eT[1],eT[2]]],.01,3,o).tubo([[.01,...s(m.tuboS-.02).slice(1)],[.06,eT[1],eT[2]]],.009,3,o))
 if(k==='mtb')t.tinta(BLANCO,.32,.05,0,1)
 t.ambos(()=>t.tubo([suma(d(m.corona),[.045,0,0]),[.05,R,eD[2]]],k==='mtb'?.021:.012,3,o))
 // Tija y sillín.
 const a=an.sillin,W=m.anchoS,L=m.largoS
 t.tinta(k==='urbana'||chica?CROMO:0x1a1b1d,.35,.5).tubo([s(m.tuboS),[0,a[1]-.03,a[2]]],.015,3,o)
 t.tinta(k==='urbana'?0x5b3520:k==='nina'?0xf2eef0:0x1b1b1d,.65)
 const f=(z,w,y)=>[[w,y-.03,z],[w*.6,y,z],[-w*.6,y,z],[-w,y-.03,z]]
 t.piel([f(a[2]-L*.62,W*.24,a[1]),f(a[2]+.04*L,W*.65,a[1]-.002),f(a[2]+L*.36,W,a[1]+.004)],{quiebre:80,tapas:[1,1]})
 // Potencia y manubrio.
 const q=an.punoDer
 if(k==='ruta'){
  const y=an.manoArriba[1]-.016,z=an.manoArriba[2]
  t.tinta(0x18181a,.7).tubo([p1,[0,y,z]],.018,3,o)
  t.ambos(()=>t.tubo([[0,y,z],[.19,y,z],[.205,y-.03,z-.1],[.209,y-.12,z-.0]],.017,3,o).tubo([[.2,y,z-.08],[.2,y+.03,z-.145],[.208,y-.09,z-.14]],[.018,.013,.006],3,o))
 }else{
  const e=an.ejePuno,c=l=>suma(q,e,-l),H=k==='mtb'?[0,q[1]-.02,q[2]-.035]:[0,p1[1]+(k==='urbana'?.12:.05),p1[2]+(k==='urbana'?.0:-.01)]
  t.tinta(k==='mtb'||k==='nino'?0x1b1c1e:CROMO,.35,.5).tubo([p1,H],.016,3,o)
  t.ambos(()=>{t.tinta(k==='mtb'||k==='nino'?0x1b1c1e:CROMO,.35,.5).tubo([H,k==='mtb'?[.09,H[1]+.01,H[2]]:[.1,q[1]-.01,H[2]-.01],c(.06)],.012,3,o);t.tinta(k==='urbana'?0x5b3520:0x1b1c1e,.8,0,0,k==='nina'?1:0).tubo([c(.06),c(-.06)],.018,3,{...o,tapas:[0,1]})})
 }
 if(k==='urbana'){
  const G=(c,a0,a1)=>P().torno([[R+.012,-.03],[R+.025,0],[R+.012,.03]],5,{centro:c,arco:[a0,a1],quiebre:180});G(eT,-1.35,1.75);G(eD,-1.02,1.25)
  t.tinta(0x1e2023,.5).caja([0,an.silla[1],an.silla[2]+.02],[.13,.012,.33])
 }
 if(k==='nina'){
  t.tinta(0xf6f2ee,.7).caja([0,q[1]-.095,d(m.corona+.1)[2]-.118],[.17,.1,.125])
  t.ambos(()=>t.tinta(0x1c1c1e,.8).tubo([[.133,.055,eT[2]+.012],[.16,.055,eT[2]+.012]],.055,6,{tapas:[1,1],ref:[0,1,0]}))
 }
 return t
}
