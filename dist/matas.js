// Matas de los interiores (interiorChico.js, interiorLagartos.js).
import {ACABADO as A} from './casaObra.js'
const {PI,cos,sin}=Math
// Mata de hojas en arco que se abre desde la matera.
export function mata(o,u,v,y0,y1,n,c1,c2,luz){
 const ex={acabado:A.laminado,...(luz?{luz}:{})},H=y1-y0
 for(let i=0;i<n;i++){
  const a=i*2.399,k=((i*7)%n)/n,L=H*(.45+.25*((i*3)%5)/5),alto=y0+H*(.3+.6*k),d=.05+.1*(1-k),C=cos(a),S=sin(a),w=L*.17
  const P=(t,s)=>{const q=d+L*t,b=w*sin(PI*Math.min(1,.12+t*.88))*s;return [u+C*q-S*b,alto+L*(.55*t-.75*t*t)-Math.abs(b)*.2,v+S*q+C*b]}
  o.barra([u,y0,v],P(0,0),.005,c1,ex,4)
  for(let j=0;j<3;j++){const t=j/3,e=(j+1)/3;for(const s of [1,-1])for(const cara of [1,-1])o.cuadro('muro',[P(t,0),P(t,s),P(e,s),P(e,0)],[-S*.3*s*cara,cara,C*.3*s*cara],i%3?c1:c2,ex)}
 }
}
