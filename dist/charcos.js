// Calle mojada: el agua de clima.js vista como agua. El asfalto y los andenes devuelven la ciudad, los charcos la devuelven
// nítida y con ondas, y debajo de un puente o de un alero el piso sigue seco.
//
// El reflejo sale de lo que ya se dibuja para los vidrios: el cubo en vivo y, en computador, un espejo más acostado sobre la
// calle (camaraEspejo.js). Los dos guardan en el alfa a qué distancia está lo que se ve. Con ella se busca el punto que toca el
// rayo, así que sirven para una calle inclinada, un andén más alto o una onda, no sólo para el plano exacto del espejo.
// En seco nada de esto corre: el sombreador lo salta y el espejo no se pinta.
import {clima} from './clima.js'
import {R,ligero} from './nivelGrafico.js'
import {lejana,techoGLSL} from './sombraLejana.js'

// En un Android flojo sólo se oscurece y brilla con el color del aire, sin leer reflejos.
export const cielo={value:[.5,.55,.6]}
const reloj={value:0}
// piso: lo que el jugador está por encima del terreno (un puente, una rampa). juego.js lo pone.
export const charcos={piso:0}
const datos={imagen:{value:null},vista:{value:null},ojo:{value:null}}

// Cuánto se oscurece mojado y cuánto refleja la película de agua, sin contar los charcos.
const pisos={road:[.80,.85],puente:[.62,.85],paint:[.86,.85],paving:[.86,.6],old:[.66,.6],pavers:[.82,.5],
 adoquin93:[.64,.52],adoquinUsaquen:[.64,.5],losa93a:[.68,.7]}

const comun=`
uniform float aguaPiso,relojAgua;
`
const ondas=`
// Anillos de las gotas en una celda de 45 cm: uno por celda y por turno, cada uno en su sitio.
vec2 ondasAgua(vec2 p,float t){
 vec2 suma=vec2(0.);
 for(int k=0;k<2;k++){
  vec2 q=p*(k==0?2.2:3.1)+float(k)*vec2(.37,.71),c=floor(q);
  vec3 h=fract(vec3(c.xyx)*vec3(.1031,.1030,.0973)+float(k)*.31);h+=dot(h,h.yzx+33.33);h=fract((h.xxy+h.yzz)*h.zyx);
  float fase=t*1.25+h.z,vida=fract(fase),turno=floor(fase);
  vec2 d=q-c-(.3+.4*fract(h.xy+turno*vec2(.618,.382)));
  float r=length(d),x=(r-vida*.42)*30.;
  suma+=d/max(r,.01)*sin(clamp(x,-3.1416,3.1416))*(1.-vida)*(1.-vida);
 }
 return suma;
}
`
const reflejo=`
uniform samplerCube calleViva;
uniform vec4 ojoCalle;
uniform sampler2D espejoAgua;
uniform mat4 vistaAgua;
uniform vec4 ojoAgua;
// El alfa guarda d/(16+d).
float metrosAgua(float a){return 16.*a/max(1.-a,.004);}
vec3 ciudadEnAgua(vec3 p,vec3 r,float aspero){
 vec3 ojo=ojoCalle.w<0.?cameraPosition:ojoCalle.xyz;
 if(ojoAgua.w>.5){
  float t=14.;vec2 uv=vec2(-1.);
  for(int i=0;i<2;i++){
   vec4 q=vistaAgua*vec4(p+r*t,1.);
   if(q.w<.01)break;
   uv=.5+.5*q.xy/q.w;
   t=max(.4,metrosAgua(textureLod(espejoAgua,clamp(uv,0.,1.),1.).a)-distance(p,ojoAgua.xyz));
  }
  vec4 q=vistaAgua*vec4(p+r*t,1.);
  if(q.w>.01)uv=.5+.5*q.xy/q.w;
  vec2 borde=min(uv,1.-uv);
  float dentro=smoothstep(0.,.03,min(borde.x,borde.y));
  if(dentro>.99)return textureLod(espejoAgua,uv,aspero*5.).rgb;
  if(dentro>0.)return mix(textureLod(calleViva,p+r*t-ojo,aspero*5.).rgb,textureLod(espejoAgua,uv,aspero*5.).rgb,dentro);
 }
 float t=14.;
 for(int i=0;i<2;i++)t=max(.4,metrosAgua(textureLod(calleViva,p+r*t-ojo,0.).a)-distance(p,ojo));
 return textureLod(calleViva,p+r*t-ojo,aspero*5.).rgb;
}
`
// El reflejo de un Android flojo y del dibujo por software: el cielo, sin leer nada.
const simple=`
uniform vec3 cieloAgua;
vec3 ciudadEnAgua(vec3 p,vec3 r,float aspero){return cieloAgua*mix(.35,1.,smoothstep(.02,.5,r.y));}
`
let barato=false
// `s` es el sombreador ya armado por render.js y suelos.js. En la calle, `charco` viene calculado de allá.
export function mojar(s,clave,sonda){
 const [oscuro,pelicula]=pisos[clave],fs=s.fragmentShader,techo=lejana.instalada
 const ruido=/uniform sampler2D variacionSuelo/.test(fs)?'variacionSuelo':/uniform sampler2D campoNubes/.test(fs)?'campoNubes':null
 const calle=/float charco=/.test(fs),yaOscura=calle||/float aguaVia/.test(fs),rapido=barato||!sonda
 // Un material sin el ruido de los suelos se moja parejo.
 const hueco=ruido?`.62*textureLod(${ruido},vW.xz/53.,0.).g+.38*textureLod(${ruido},vW.zx/8.3,0.).r`:'.3'
 Object.assign(s.uniforms,{aguaPiso:clima,relojAgua:reloj})
 if(techo)Object.assign(s.uniforms,{cercoLejano:lejana.cerco,cajaCerco:lejana.caja})
 if(rapido)s.uniforms.cieloAgua=cielo
 else Object.assign(s.uniforms,{calleViva:sonda,ojoCalle:sonda.ojo,espejoAgua:datos.imagen,vistaAgua:datos.vista,ojoAgua:datos.ojo})
 s.fragmentShader=comun+(techo?techoGLSL:'')+ondas+(rapido?simple:reflejo)+fs.replace('#include <emissivemap_fragment>',`
 #include <emissivemap_fragment>
 // x: película de agua. y: charco.
 vec2 aguaL=vec2(0.);
 if(aguaPiso>0.){
  vec3 arribaL=inverseTransformDirection(nonPerturbedNormal,viewMatrix);
  float moja=smoothstep(.6,.85,arribaL.y);
  float huecoL=${hueco};
  ${techo?'if(moja>0.)moja*=1.-smoothstep(.35,.65,bajoTecho(vW)+.4*(huecoL-.5));':''}
  // El agua se queda en lo plano: con 8 % de pendiente ya corre.
  float pozo=smoothstep(.61-.13*aguaPiso${calle?'-.12*tramaVia.bache':''},.66-.13*aguaPiso,huecoL)*smoothstep(.9965,.999,arribaL.y);
  aguaL=vec2(moja*min(1.,.45+.75*aguaPiso),moja*pozo);
  ${yaOscura?`// suelos.js ya oscureció por el agua: bajo techo se devuelve.
  diffuseColor.rgb*=mix(1.+.4*aguaPiso,${oscuro.toFixed(2)},moja);`:`diffuseColor.rgb*=mix(1.,${oscuro.toFixed(2)},aguaL.x);`}
  diffuseColor.rgb*=1.-.35*aguaL.y;
  normal=normalize(mix(normal,nonPerturbedNormal,max(.35*aguaL.x,aguaL.y)));
  float lejosL=dot(vViewPosition,vViewPosition);
  // De lejos un anillo cabe en un píxel y sólo daría chispas.
  if(aguaL.x>0.&&lejosL<256.){
   vec2 o=ondasAgua(vW.xz,relojAgua)*(1.-smoothstep(25.,256.,lejosL))*aguaPiso*mix(.012,.06,aguaL.y);
   normal=normalize(normal+(viewMatrix*vec4(o.x,0.,o.y,0.)).xyz);
  }
 }`).replace('#include <aomap_fragment>',`
 // El cielo aproximado del acabado seco deja su lugar al reflejo de verdad.
 reflectedLight.indirectSpecular*=1.-aguaL.x;
 #include <aomap_fragment>`).replace('#include <opaque_fragment>',`
 if(aguaL.x>.004){
  vec3 vistaL=normalize(vW-cameraPosition),normalL=inverseTransformDirection(normal,viewMatrix);
  float f=1.-clamp(-dot(vistaL,normalL),0.,1.);
  // Fresnel del agua, algo más abierto que el real: el lente del juego mira la calle más desde arriba que los ojos.
  // Sobre el grano, la película se rompe y nunca llega a espejo.
  float parte=(.03+.97*f*f*f)*mix(${pelicula.toFixed(2)}*aguaL.x,1.,aguaL.y);
  vec3 rayoL=reflect(vistaL,normalL);rayoL.y=max(rayoL.y,.004);
  outgoingLight=mix(outgoingLight,ciudadEnAgua(vW,normalize(rayoL),mix(.46,.04,aguaL.y)),parte);
 }
 #include <opaque_fragment>`)
}
// Envuelve los suelos de render.js cuando suelos.js ya terminó con ellos. Devuelve lo que moja a los que nacen después.
export function mojarSuelos(mats,economico){
 barato=economico||ligero
 for(const clave in pisos){
  const m=mats[clave],antes=m?.onBeforeCompile
  if(m)m.onBeforeCompile=(s,r)=>{antes(s,r);mojar(s,clave,mats.sonda)}
 }
 return clave=>Object.hasOwn(pisos,clave)?s=>mojar(s,clave,mats.sonda):null
}

// El espejo de la calle: medio lienzo, con sus niveles de detalle para lo que refleja borroso.
export function espejoDeCalle(T,camera,renderer,tipo,altura){
 let destino=null
 const normal=new T.Vector3(),ojo=datos.ojo.value=new T.Vector4()
 datos.vista.value=new T.Matrix4()
 const soltar=()=>{destino?.dispose();destino=null;datos.imagen.value=null;ojo.w=0}
 return {soltar,actualizar(pintar,preparar){
  const p=camera.position,suelo=altura(p.x,p.z)+charcos.piso
  // Desde lo alto, y en los pasos de menos calidad, basta el cubo.
  if(!(clima.value>0)||R.espejos<10||p.y-suelo>30||p.y-suelo<.1){
   ojo.w=0
   if(destino&&!(clima.value>0))soltar()
   return false
  }
  const {width,height}=renderer.domElement,k=Math.min(.5,900/width),w=Math.max(2,Math.round(width*k)),h=Math.max(2,Math.round(height*k))
  if(!destino){
   destino=new T.WebGLRenderTarget(w,h,{type:tipo,depthBuffer:true,stencilBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter})
   destino.texture.name='Calle mojada'
   datos.imagen.value=destino.texture
  }else if(destino.width!==w||destino.height!==h)destino.setSize(w,h)
  // El plano sigue la pendiente de la cuadra. Sobre un puente se toma horizontal.
  const s=12,plano=Math.abs(charcos.piso)>.5
  normal.set(plano?0:(altura(p.x-s,p.z)-altura(p.x+s,p.z))/(2*s),1,plano?0:(altura(p.x,p.z-s)-altura(p.x,p.z+s))/(2*s)).normalize()
  const constante=-(normal.x*p.x+normal.y*suelo+normal.z*p.z),d=normal.dot(p)+constante
  preparar?.(normal,constante)
  pintar(normal,constante,destino,datos.vista.value,'piso')
  ojo.set(p.x-2*d*normal.x,p.y-2*d*normal.y,p.z-2*d*normal.z,1)
  return true
 }}
}
export function avanzarAgua(dt){if(clima.value>0)reloj.value=(reloj.value+dt)%3600}
