// Cascos, silla trasera de niño, patines, patineta, morral, caramañola y correa.
import {Taller,suma,curva,entre} from './taller.mjs'
import {botella} from './bicis.mjs'
const {PI,cos,sin,abs,sign,max}=Math,rad=PI/180,BLANCO=0xffffff
// ---- Casco ----
// Lomos y ranuras van de la frente a la nuca. a: ángulo desde el centro del casco hacia la oreja; b: de la frente a la nuca.
function casco({A,H,F,N,e,ranuras,tramos,hondo,borde,bajar,filas,dos=[],visera,correas=1}){
 const t=new Taller(),S=b=>(1-abs(cos(b))**e)**(1/e)
 const p=(a,b,d=0)=>{
  const s=S(b*rad)*(1-d),c=cos(b*rad),q=b/180
  // Atrás baja hacia la nuca y a los lados cubre la sien.
  return [A*sin(a*rad)*s*(1-.07*max(0,(abs(a)-72)/28)**1.5),H*cos(a*rad)*s*(1-.1*q)-bajar*max(0,q-.45)*1.5+(b<30?-.004:0),c>0?-F*c*(1-d*.6):-N*c*(1-d*.6)]
 }
 const U=[],V=[]
 // Cada borde de ranura son dos líneas casi juntas: arriba el lomo y abajo el fondo.
 const linea=(L,x,d)=>L.push([x,d]),M=t.medio
 linea(U,-borde,0);for(const [a,b] of [...ranuras.map(([a,b])=>[-b,-a]).reverse().filter(([a,b])=>b<=0&&a<b),...ranuras].sort((x,y)=>x[0]-y[0])){if(U.some(([x,d])=>d&&x>a&&x<b+1))continue;if(M){linea(U,a,1);linea(U,b,2)}else{linea(U,a-1.6,0);linea(U,a+1,1);linea(U,b-1,1);linea(U,b+1.6,0)}}
 linea(U,borde,0)
 // La sien lleva una línea más y se cierra un poco hacia la cabeza.
 if(borde-U.at(-2)[0]>30){U.splice(1,0,[-(borde+U.at(-2)[0])/2,0]);U.splice(-1,0,[-U[1][0],0])}
 linea(V,.4,0);linea(V,6,0);if(!M)linea(V,14,0);for(const [a,b,m] of tramos){if(M){linea(V,a,1);linea(V,b,2);continue}linea(V,a-1.5,0);linea(V,a+2.5,1);for(let i=1;i<m;i++)linea(V,a+(b-a)*i/m,1);linea(V,b-2.5,1);linea(V,b+1.5,0)}linea(V,M?172:168,0);if(!M)linea(V,175,0);linea(V,179.6,0)
 // Tramos largos sin ranura: una línea más para que la nuca y la frente queden redondas.
 for(let i=1;i<V.length;i++){const [a,d]=V[i-1],h=V[i][0]-a;if(d!==1&&h>(M?34:19))V.splice(i,0,[a+(h>40?h*.36:h/2),0])}
 const f=[[],[],[],[]]
 for(let i=0;i<U.length-1;i++)for(let j=0;j<V.length-1;j++){
  const q=[[i,j],[i+1,j],[i,j+1],[i+1,j+1]].map(([x,y])=>{const d=M?0:U[x][1]&&V[y][1];return [p(U[x][0],V[y][0],d?hondo:0),d]}),n=q.reduce((s,x)=>s+x[1],0),m=(U[i][0]+U[i+1][0])/2
  const g=n===4||(M&&U[i][1]===1&&V[j][1]===1)?1:n?2:dos.some(([a,b])=>abs(m)>a&&abs(m)<b)?3:0
  // Hacia afuera: a crece a la derecha y b hacia atrás.
  f[g].push([q[0][0],q[2][0],q[1][0]],[q[1][0],q[2][0],q[3][0]])
 }
 t.tinta(BLANCO,.28,0,1).pieza(f[0],50);if(f[3].length)t.tinta(BLANCO,.28,0,0,1).pieza(f[3],50)
 t.tinta(0x0b0b0c,.8).pieza(f[1],60);t.tinta(0x8c8c8c,.45,0,1).pieza(f[2],30)
 // Labio inferior y espuma por dentro.
 const vb=V.filter((v,i)=>M||!v[1]||i%2).map(v=>v[0]),lazo=d=>[...vb.map(b=>p(borde,b,d)),...vb.slice().reverse().map(b=>p(-borde,b,d))],o=lazo(0),i1=lazo(.17).map(q=>suma(q,[0,.0005,0])),i2=lazo(.2).map(q=>suma(q,[0,.032,0]))
 t.tinta(0x1b1c1e,.7).piel((M?[o,i2]:[o,i1,i2]).map(r=>r.slice().reverse()),{quiebre:50})
 if(visera){t.tinta(0x18191b,.5);const y=.006,z=-F+.004;t.piel([[-.062,.03],[-.04,.012],[0,.005],[.04,.012],[.062,.03]].map(([x,a])=>[[x,y+.014,z+a],[x*1.02,y+.002,z+a-.042+abs(x)*.25],[x,y+.007,z+a]]),{quiebre:40})}
 if(correas){
  const w=A-.012,m=[w-.004,-.07,.006],q=[M?0:.012,-.128,-.052]
  t.tinta(0x1c1d1f,.8).ambos(()=>{
   t.tubo([[w-.006,-.004,-.05],entre([w-.006,-.004,-.05],m,.5),m],[[.0011,.0075],[.0011,.0075],[.0011,.0065]],4,{tapas:[0,0]})
   t.tubo([[w-.008,-.012,.055],m],[[.0011,.0075],[.0011,.0065]],4,{tapas:[0,0]})
   t.tubo(curva([m,[w-.022,-.108,-.022],q],2),Array(M?3:5).fill([.0011,.0075]),4,{tapas:[0,0]})
  })
  t.tinta(0x0f1011,.5).caja([0,-.1285,-.053],[.032,.008,.02])
 }
 // Rueda de ajuste en la nuca.
 t.tinta(0x1c1d1f,.6).tubo([[-.03,-.022,N-.018],[.03,-.022,N-.018]],[[.013,.006],[.013,.006]],6,{ref:[0,1,0]})
 return t
}
function cascoLejos({A,H,F,N,e,borde,bajar},oscuro){
 const t=new Taller(),S=b=>(1-abs(cos(b))**e)**(1/e),B=[8,38,90,142,172],U=[-borde,-60,-22,22,60,borde],f=[[],[]]
 const p=(a,b)=>{const c=cos(b*rad),s=S(b*rad);return [A*sin(a*rad)*s,H*cos(a*rad)*s*(1-.1*b/180)-bajar*max(0,b/180-.45)*1.5,c>0?-F*c:-N*c]}
 for(let i=0;i<5;i++)for(let j=0;j<4;j++){const a=p(U[i],B[j]),b=p(U[i+1],B[j]),c=p(U[i],B[j+1]),d=p(U[i+1],B[j+1]);f[oscuro&&i%2&&j<3?1:0].push([a,c,b],[b,c,d])}
 t.tinta(BLANCO,.3,0,1).pieza(f[0],80);if(f[1].length)t.tinta(0x9a9a9a,.5,0,1).pieza(f[1],80)
 return t
}
// ---- Silla trasera de niño ----
function silla(){
 const t=new Taller(),V=[[-.035,.088,.045,.118],[.02,.074,.075,.132],[.12,.07,.15,.142],[.185,.09,.17,.145],[.215,.16,.15,.147],[.235,.28,.115,.146],[.255,.39,.1,.14],[.272,.49,.075,.12],[.28,.53,.03,.09]]
 const corte=(g,k)=>V.map(([z,y,h,w],i)=>{
  const a=V[max(0,i-1)],b=V[Math.min(V.length-1,i+1)],dz=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dz,dy),n=[-dz*-1/l*0-dy/l,dz/l]
  // n: hacia el niño (arriba en el asiento, adelante en el espaldar).
  const W=w-g,h2=(h-g*1.2)*k,q=(x,d)=>[x,y+n[1]*(d+g),z+n[0]*(d+g)]
  return [q(-W-.008,h2),q(-W,h2*.45),q(-W+.022,0),q(0,-.004),q(W-.022,0),q(W,h2*.45),q(W+.008,h2)]
 })
 const fuera=corte(0,1),dentro=corte(.007,.93)
 t.tinta(0x24262a,.55).piel(fuera,{cerrado:false,quiebre:50})
 // Forro acolchado por dentro y canto entre los dos.
 t.tinta(BLANCO,.85,0,1).piel(dentro.map(r=>r.slice().reverse()),{cerrado:false,quiebre:50})
 const canto=r=>[...r.map(q=>q[0]),...r.at(-1).slice(1),...r.map(q=>q[6]).reverse().slice(1)]
 const F=canto(fuera),D=canto(dentro);t.tinta(0x2f3136,.5).piel([F,D],{cerrado:false,doble:true,quiebre:60})
 // Piernas con estribo y correa de pie.
 t.ambos(()=>{
  t.tinta(0x24262a,.55).piel([[.03,.07],[-.03,.0],[-.055,-.1],[-.075,-.19]].map(([z,y],i)=>{const w=.034;return [[.098,y+.012,z-.012],[.1,y,z+.045],[.1+w*2,y,z+.045],[.102+w*2,y+.012,z-.012]]}),{cerrado:false,doble:true,quiebre:50})
  t.caja([.136,-.197,-.095],[.078,.014,.12]).tinta(0x55585c,.8).tubo([[.1,-.165,-.11],[.136,-.14,-.118],[.172,-.165,-.11]],[[.002,.01],[.002,.01],[.002,.01]],4,{tapas:[0,0],ref:[0,1,0]})
 })
 // Arnés de cinco puntos.
 t.tinta(0x1a1b1d,.75).ambos(()=>t.tubo([[.045,.4,.232],[.046,.3,.12],[.035,.19,.085],[.0,.165,.075]],[[.013,.0018],[.013,.0018],[.012,.0018],[.012,.0018]],4,{tapas:[0,0]}))
 t.tubo([[0,.165,.075],[0,.085,.05]],[[.013,.0018],[.013,.0018]],4,{tapas:[0,0]});t.tinta(0xc8261d,.45).caja([0,.166,.071],[.036,.034,.014])
 // Soporte al cuadro y reflectivo de atrás.
 t.tinta(0x3b3d41,.4,.7).ambos(()=>t.tubo([[.03,.062,.13],[.032,.03,.05],[.03,-.01,-.03],[.012,-.03,-.13]],.006,5,{tapas:[0,1]})).caja([0,.03,.05],[.11,.04,.12])
 t.tinta(0xc01f1a,.25).caja([0,.3,.247],[.075,.03,.008])
 const l=new Taller();l.tinta(0x24262a,.55).piel([0,3,5,8].map(i=>[0,2,4,6].map(j=>fuera[i][j])),{cerrado:false,quiebre:60});l.tinta(BLANCO,.85,0,1).piel([0,3,5,8].map(i=>[6,4,2,0].map(j=>dentro[i][j])),{cerrado:false,quiebre:60})
 l.tinta(0x24262a,.55).ambos(()=>l.tubo([[.136,.06,.03],[.138,-.19,-.05]],[[.034,.03],[.036,.04]],4,{giro:.5}))
 return {t,lejos:l,anclas:{asiento:[0,.082,.115],espalda:[0,.3,.225],pieDer:[.136,-.19,-.095],pieIzq:[-.136,-.19,-.095],manoDer:[.1,.215,.03],manoIzq:[-.1,.215,.03],estatura:1.0}}
}
// ---- Patín en línea (derecho) ----
const ovalo=(y,f,k,w,n=12,pu=2.4)=>Array.from({length:n},(_,i)=>{const a=-i/n*2*PI,c=cos(a),s=sin(a),r=(abs(c)**pu+abs(s)**pu)**(-1/pu);return [w*r*s,y,(f+k)/2+(k-f)/2*r*c]})
function patin(){
 const t=new Taller(),h=.108,r=.038,al=[[0,-.182,.088,.043],[.03,-.186,.092,.047],[.055,-.178,.092,.047],[.078,-.14,.09,.044],[.105,-.092,.085,.043],[.15,-.066,.078,.045],[.2,-.066,.075,.05],[.265,-.07,.082,.055],[.275,-.068,.08,.052]]
 t.tinta(BLANCO,.38,0,1).piel(al.slice(0,5).map(q=>ovalo(...q)),{tapas:[1,0],quiebre:45})
 t.tinta(0x1f2124,.5).piel(al.slice(4,7).map(q=>ovalo(...q)),{quiebre:45})
 t.tinta(BLANCO,.38,0,1).piel([[.19,-.071,.081,.055],[.262,-.075,.087,.06]].map(q=>ovalo(...q)),{quiebre:45}).tinta(0x151516,.9).piel(al.slice(6).map(q=>ovalo(...q)),{tapas:[0,1],quiebre:45})
 // Hebillas y puntera.
 t.tinta(0x9da1a5,.35,.7);t.caja([0,.232,-.079],[.075,.016,.012]).caja([0,.128,-.083],[.062,.014,.012],.5).caja([0,.088,-.118],[.06,.014,.01],.9)
 // Guía y cuatro ruedas.
 t.tinta(0xb4b8bc,.3,.85).ambos(()=>t.piel([.012,.0165].map(x=>[[-.15,-.002],[.08,-.002],[.118,-.035],[.108,-.076],[-.125,-.076],[-.152,-.04]].map(([z,y])=>[x,y,z])),{tapas:[0,1],quiebre:30}))
 t.tinta(0xb4b8bc,.3,.85).caja([0,-.012,-.035],[.034,.022,.2])
 for(let i=0;i<4;i++){const c=[0,-h+r,-.13+i*.0767]
  t.tinta(BLANCO,.45,0,0,1).torno([[r*.62,-.011],[r*.93,-.0095],[r,0],[r*.93,.0095],[r*.62,.011]],12,{centro:c,quiebre:70})
  t.tinta(0x2a2c30,.5).torno([[0,-.0125],[r*.62,-.011]],8,{centro:c}).torno([[r*.62,.011],[0,.0125]],8,{centro:c})}
 t.tinta(0x18181a,.85).caja([0,-.07,.135],[.024,.035,.03],.2)
 const l=new Taller();l.tinta(BLANCO,.38,0,1).piel([al[0],al[2],al[4],al[7]].map(q=>ovalo(...q.slice(0,4),6)),{tapas:[1,1],quiebre:70});l.tinta(0x3a3c40,.5).caja([0,-.05,-.015],[.022,.1,.27])
 return {t,lejos:l,anclas:{alto:h,radioRueda:r,cana:.27,largo:.27}}
}
function patineta(){
 const t=new Taller(),Z=[[-.405,.066,.035],[-.4,.062,.062],[-.36,.047,.088],[-.31,.028,.099],[-.265,.018,.102],[0,.016,.103],[.265,.018,.102],[.31,.027,.099],[.36,.044,.088],[.4,.058,.06],[.405,.062,.033]],y0=.086
 const cara=(d,u)=>Z.map(([z,y,w])=>[-1,-.55,0,.55,1].map(k=>[k*w,y0-.016+y+d+abs(k)**2*.006,z]))
 const ar=cara(.011),ab=cara(0)
 t.tinta(0x151516,.98).piel(ar.map(r=>r.slice().reverse()),{cerrado:false,quiebre:60})
 t.tinta(BLANCO,.4,0,1).piel(ab,{cerrado:false,quiebre:60})
 const v=c=>[...c.map(r=>r[4]),...c.at(-1).slice(0,4).reverse(),...c.slice(0,-1).reverse().map(r=>r[0]),...c[0].slice(1,4)]
 t.tinta(0xc79a5e,.6).piel([v(ab),v(ar)],{quiebre:50,doble:true})
 for(const z of [-.2,.2]){
  const s=sign(z);t.tinta(0xa9adb1,.35,.85).caja([0,.079,z],[.055,.008,.08]).tubo([[-.062,.04,z],[-.02,.05,z],[.02,.05,z],[.062,.04,z]],[.008,.014,.014,.008],6,{ref:[0,1,0],tapas:[0,0]}).tubo([[0,.05,z],[0,.076,z-s*.012]],[.014,.02],6,{tapas:[0,0]})
  t.ambos(()=>{const c=[.083,.0275,z];t.tinta(BLANCO,.45,0,0,1).torno([[.012,-.0165],[.024,-.0165],[.0275,-.012],[.0275,.012],[.024,.0165],[.012,.0165]],12,{centro:c,quiebre:45});t.tinta(0x3a3c40,.4,.7).torno([[.012,.014],[0,.0155]],6,{centro:c}).tubo([[.055,.0375,z],[.07,.0275,z]],.006,4,{tapas:[0,0]})})
 }
 const l=new Taller(),c=[0,3,7,10],q=x=>c.map(i=>[x[i][0],x[i][4]]);l.tinta(0x151516,.98).piel(q(ar).map(r=>r.reverse()),{cerrado:false,quiebre:60});l.tinta(BLANCO,.4,0,1).piel(q(ab),{cerrado:false,quiebre:60})
 for(const z of [-.2,.2])l.tinta(BLANCO,.45,0,0,1).tubo([[-.099,.0275,z],[.099,.0275,z]],.0275,5,{ref:[0,1,0]})
 return {t,lejos:l,anclas:{alto:y0+.011,pieDel:[0,y0+.012,-.2],pieTras:[0,y0+.014,.24],radioRueda:.0275}}
}
function morral(){
 const t=new Taller(),P=(y,w,d,z=0)=>Array.from({length:14},(_,i)=>{const a=-i/14*2*PI,c=cos(a),s=sin(a),r=(abs(c)**3.4+abs(s)**3.4)**(-1/3.4);return [w*r*s,y,z+d/2+d/2*r*c]})
 const F=[[-.215,.095,.07,.012],[-.205,.125,.105,.003],[-.12,.137,.13,0],[0,.138,.128,0],[.1,.13,.112,0],[.165,.108,.085,.002],[.195,.07,.05,.008]]
 t.tinta(BLANCO,.82,0,1).piel(F.map(q=>P(...q)),{tapas:[1,1],quiebre:55})
 // Bolsillo, cierres, tapa y agarradera.
 t.tinta(0xf0f0f0,.82,0,1).piel([[-.185,.085,.05],[-.17,.1,.062],[-.05,.102,.056],[-.025,.09,.035]].map(([y,w,d])=>P(y,w,d,.092)),{tapas:[1,1],quiebre:50})
 t.tinta(0x18181a,.6).tubo([[-.092,-.05,.148],[0,-.042,.156],[.092,-.05,.148]],.0035,4,{tapas:[0,0],ref:[0,1,0]}).tubo(curva([[-.128,.03,.06],[-.112,.13,.09],[0,.166,.09],[.112,.13,.09],[.128,.03,.06]],2),.0036,4,{tapas:[0,0],ref:[0,0,1]})
 t.tubo([[-.022,.188,.02],[-.02,.215,.018],[.02,.215,.018],[.022,.188,.02]],[[.007,.003],[.007,.003],[.007,.003],[.007,.003]],4,{tapas:[0,0],ref:[0,0,1]})
 t.tinta(0xe8e8e8,.3).caja([0,-.105,.156],[.07,.012,.004])
 // Tirantes acolchados que rodean el hombro y vuelven por la axila.
 t.tinta(0x232428,.85).ambos(()=>t.tubo(curva([[.05,.165,.008],[.083,.205,-.055],[.093,.165,-.165],[.098,.06,-.205],[.112,-.05,-.18],[.14,-.12,-.09],[.12,-.165,.012]],2),[[.026,.006],[.029,.007],[.03,.007],[.03,.007],[.03,.0065],[.029,.006],[.026,.005],[.018,.003],[.012,.002],[.012,.002],[.012,.002],[.012,.002],[.012,.002]].filter((_,i)=>!t.medio||i%2===0),4,{tapas:[0,0],giro:.5,quiebre:60}))
 const l=new Taller();l.tinta(BLANCO,.82,0,1).piel([F[0],F[2],F[4],F[6]].map(q=>P(...q).filter((_,i)=>i%2===0)),{tapas:[1,1],quiebre:70});l.tinta(0x232428,.85).ambos(()=>l.tubo([[.05,.165,.0],[.088,.19,-.1],[.1,.04,-.2],[.13,-.14,-.02]],[[.026,.006],[.029,.006],[.028,.006],[.012,.003]],3,{tapas:[0,0]}))
 return {t,lejos:l,anclas:{alto:.41,ancho:.276,hondo:.13,torsoHondo:.2}}
}
function correa(){
 const t=new Taller(),y=z=>-.16*(1-(2*z-1)**2)*.9,P=n=>Array.from({length:n+1},(_,i)=>[0,y(i/n)-.0*i,-i/n])
 t.tinta(BLANCO,.75,0,1).tubo(P(t.medio?8:12),Array(t.medio?9:13).fill([.0085,.0016]),4,{tapas:[0,1]})
 // Lazo de la mano y mosquetón.
 t.tubo(curva([[0,0,0],[.0,.035,.03],[0,.03,.075],[0,-.02,.085],[0,-.045,.04],[0,0,0]],2),Array(t.medio?6:11).fill([.0085,.0016]),4,{tapas:[0,0]})
 t.tinta(0xb8bcc0,.3,.9).tubo([[0,0,-.985],[0,0,-1.03]],[.006,.004],5)
 const l=new Taller();l.tinta(BLANCO,.75,0,1).tubo(P(5),Array(6).fill([.007,.003]),3,{tapas:[0,0]})
 return {t,lejos:l,anclas:{largo:1.03,pandeo:.144}}
}
export function accesorios(){
 const ruta={A:.1,H:.128,F:.132,N:.158,e:2.7,borde:97,bajar:.018,hondo:.15,ranuras:[[-7,7],[17,29],[41,54],[66,79]],tramos:[[19,62,2],[73,117,1],[129,160,1]]}
 const urbano={A:.104,H:.136,F:.13,N:.142,e:2.25,borde:101,bajar:.034,hondo:.1,ranuras:[[13,25],[45,58]],tramos:[[34,68,1],[84,122,1]],visera:0}
 const nino={A:.094,H:.124,F:.12,N:.13,e:2.25,borde:101,bajar:.03,hondo:.1,ranuras:[[12,25],[46,60]],tramos:[[32,64,1],[80,124,1]],visera:1,dos:[[0,8.5],[62,103]]}
 const cabeza=c=>({cabeza:[c.A*.83,c.H*.84,(c.F+c.N)/2*.83],barbilla:[0,-.128,-.052]}),sombra={alcance:.05}
 const B=new Taller();botella(B,[0,0,0],[0,1,0],1);const b=new Taller();b.tinta(0xe9edf0,.35,0,0,1).tubo([[0,0,0],[0,.155,0]],.034,6);b.tinta(0x1c1d1f,.45).tubo([[0,.155,0],[0,.19,0]],[.028,.01],5)
 return {
  cascoRuta:{t:casco(ruta),lejos:cascoLejos(ruta,1),anclas:cabeza(ruta),sombra},
  cascoUrbano:{t:casco(urbano),lejos:cascoLejos(urbano),anclas:cabeza(urbano),sombra},
  cascoNino:{t:casco(nino),lejos:cascoLejos(nino),anclas:cabeza(nino),sombra},
  sillaNino:silla(),patin:patin(),patineta:patineta(),morral:morral(),
  caramanola:{t:B,lejos:b,anclas:{alto:.196,radio:.0355}},correa:correa()
 }
}
