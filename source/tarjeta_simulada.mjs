// Una tarjeta gráfica de mentira para probar Three sin navegador: guarda lo que tendría la de verdad (uniforms, texturas por
// unidad, búferes, estados) y en cada dibujo anota la huella de todo lo que ese dibujo leería. Dos versiones de Three dibujan
// lo mismo si dejan la misma lista de huellas, aunque una haga menos llamadas para llegar ahí.
const TIPOS={float:5126,vec2:35664,vec3:35665,vec4:35666,mat2:35674,mat3:35675,mat4:35676,int:5124,bool:35670,ivec2:35667,ivec3:35668,ivec4:35669,uint:5125,uvec2:36294,uvec3:36295,uvec4:36296,
 sampler2D:35678,sampler3D:35679,samplerCube:35680,sampler2DShadow:35682,sampler2DArray:36289,sampler2DArrayShadow:36292,samplerCubeShadow:36293,isampler2D:36298,usampler2D:36306}
const LARGO={5126:1,35664:2,35665:3,35666:4,35674:4,35675:9,35676:16,5124:1,35670:1,35667:2,35668:3,35669:4,5125:1,36294:2,36295:3,36296:4}
const CLASE={35678:3553,35682:3553,36298:3553,36306:3553,35679:32879,35680:34067,36293:34067,36289:35866,36292:35866}
const FIJAS={VERTEX_SHADER:35633,FRAGMENT_SHADER:35632,TEXTURE0:33984,TEXTURE_2D:3553,TEXTURE_3D:32879,TEXTURE_CUBE_MAP:34067,TEXTURE_2D_ARRAY:35866,TEXTURE_CUBE_MAP_POSITIVE_X:34069,ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963,
 FRAMEBUFFER:36160,DRAW_FRAMEBUFFER:36009,READ_FRAMEBUFFER:36008,ACTIVE_UNIFORMS:35718,ACTIVE_ATTRIBUTES:35721,LINK_STATUS:35714,COMPILE_STATUS:35713,VERSION:7938,SHADING_LANGUAGE_VERSION:35724,SCISSOR_BOX:3088,VIEWPORT:2978,
 MAX_TEXTURE_IMAGE_UNITS:34930,MAX_COMBINED_TEXTURE_IMAGE_UNITS:35661,MAX_VERTEX_TEXTURE_IMAGE_UNITS:35660,MAX_TEXTURE_SIZE:3379,MAX_CUBE_MAP_TEXTURE_SIZE:34076,MAX_VERTEX_ATTRIBS:34921,MAX_VERTEX_UNIFORM_VECTORS:36347,
 MAX_FRAGMENT_UNIFORM_VECTORS:36349,MAX_VARYING_VECTORS:36348,MAX_SAMPLES:36183,FRAMEBUFFER_COMPLETE:36053,SAMPLER_2D_SHADOW:35682,FLOAT_MAT2:35674,FLOAT_MAT3:35675,FLOAT_MAT4:35676,INT:5124,UNSIGNED_INT:5125,FLOAT:5126,
 UNSIGNED_SHORT:5123,SHORT:5122,BYTE:5120,UNSIGNED_BYTE:5121,HALF_FLOAT:5131}
const mezclar=(h,x)=>Math.imul(h^x,16777619)>>>0
const f32=new Float32Array(1),u32=new Uint32Array(f32.buffer)
const numero=(h,v)=>{f32[0]=v===0?0:+v;return mezclar(h,u32[0])}
const texto=(h,s)=>{s=String(s);for(let i=0;i<s.length;i++)h=mezclar(h,s.charCodeAt(i));return h}
const bytes=(h,a,desde=0,n=a.byteLength)=>{const b=new Uint8Array(a.buffer??a,(a.byteOffset??0)+desde,n);for(let i=0;i<b.length;i++)h=mezclar(h,b[i]);return h}
// Sólo lo que queda vivo tras #if y #define: Three elige con ellos qué uniforms tiene cada programa.
function vivas(fuente){
 const def=new Map(),pila=[],salida=[]
 const valor=e=>{
  e=e.replace(/defined\s*\(?\s*(\w+)\s*\)?/g,(_,n)=>def.has(n)?'1':'0')
  for(let i=0;i<8;i++)e=e.replace(/[A-Za-z_]\w*/g,n=>def.has(n)?`(${def.get(n)||1})`:'0')
  return !!Function('return ('+e+')')()
 }
 for(const linea of fuente.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\\\n/g,' ').split('\n')){
  const l=linea.replace(/\/\/.*/,'').trim(),d=l.match(/^#\s*(\w+)\s*(.*)$/),activa=pila.every(p=>p.si)
  if(!d){if(activa&&l)salida.push(l);continue}
  const [,q,r]=d
  if(q==='ifdef'||q==='ifndef')pila.push({si:activa&&def.has(r.trim())===(q==='ifdef'),fue:false}),pila.at(-1).fue=pila.at(-1).si
  else if(q==='if'){const v=activa&&valor(r);pila.push({si:v,fue:v})}
  else if(q==='elif'){const p=pila.pop(),v=!p.fue&&pila.every(p=>p.si)&&valor(r);pila.push({si:v,fue:p.fue||v})}
  else if(q==='else'){const p=pila.at(-1);p.si=!p.fue}
  else if(q==='endif')pila.pop()
  else if(activa&&q==='define'){const m=r.match(/^(\w+)(\([^)]*\))?\s*(.*)$/);if(m&&!m[2])def.set(m[1],m[3])}
  else if(activa&&q==='undef')def.delete(r.trim())
 }
 return {codigo:salida.join('\n'),def}
}
function declaradas(fuente,palabra){
 const {codigo,def}=vivas(fuente),lista=[],tipos=new Map()
 const largo=e=>e===undefined?0:Function('return ('+e.replace(/[A-Za-z_]\w*/g,n=>def.get(n)??'0')+')')()
 for(const m of codigo.matchAll(/struct\s+(\w+)\s*\{([^}]*)\}/g))tipos.set(m[1],[...m[2].matchAll(/(?:(?:lowp|mediump|highp)\s+)?(\w+)\s+(\w+)\s*;/g)].map(x=>[x[1],x[2]]))
 for(const m of codigo.matchAll(new RegExp(`(?:^|[;\\s}])${palabra}\\s+(?:(?:lowp|mediump|highp)\\s+)?(\\w+)\\s+([^;(]+);`,'g')))for(const parte of m[2].split(/,(?![^[]*\])/)){
  const [,nombre,,n]=parte.trim().match(/^(\w+)\s*(\[([^\]]*)\])?/)??[],k=largo(n)
  if(!nombre)continue
  if(tipos.has(m[1])){for(let i=0;i<(k||1);i++)for(const [t,campo] of tipos.get(m[1]))lista.push({name:nombre+(k?`[${i}]`:'')+'.'+campo,type:TIPOS[t],size:1})}
  else if(TIPOS[m[1]])lista.push({name:nombre+(k?'[0]':''),type:TIPOS[m[1]],size:k||1})
 }
 return lista
}
export function tarjeta({unidades=32,detalle=false}={}){
 const cuenta={},dibujos=[],detalles=[],nombres={...FIJAS};let num=100000,serie=0,perdida=false,gen=0
 const lienzo=Object.assign(new EventTarget(),{width:64,height:64,style:{}})
 let programa,unidad,ligadas,vaoCero,vao,en,marco,banderas,estados,desempaque
 function estrenar(){programa=null;unidad=0;ligadas=[];vaoCero={at:[],el:null};vao=vaoCero;en={};marco=null;banderas=new Set();estados=new Map();desempaque=new Map()}
 estrenar()
 const nuevo=x=>({gen,serie:++serie,...x}),propio=o=>{if(o&&o.gen!==gen)throw Error('usa algo de antes de la pérdida')}
 const bufer=t=>t===FIJAS.ELEMENT_ARRAY_BUFFER?vao.el:en[t]
 const tex=t=>ligadas[unidad]?.[t>=34069&&t<=34074?34067:t]
 const sellar=(t,...x)=>{const o=tex(t);if(!o)return;let h=texto(o.h,x.shift());for(const v of x){if(ArrayBuffer.isView(v))h=bytes(h,v);else if(typeof v==='number'||typeof v==='boolean')h=numero(h,v);else if(v)h=texto(h,v.huella??v.src??v.constructor?.name)}o.h=h}
 const subir=(...x)=>{sellar(x[1],x[0],...x.slice(2));const o=tex(x[1]);if(o)for(const [k,v] of [...desempaque].sort((a,b)=>a[0]-b[0]))if(v)o.h=numero(mezclar(o.h,k),v)}
 const poner=(u,tipo,v)=>{if(!u)return;propio(u);if(u.p!==programa)throw Error('uniform de otro programa: '+u.n);const n=(v.length??1),a=u.p.valores;for(let i=0;i<n;i++){const k=u.i+(u.arreglo?Math.floor(i/u.largo):0);let c=a.get(k);if(!c)a.set(k,c=[]);c[i%u.largo]=v.length===undefined?v:v[i]}}
 function anotar(tipo,...args){
  const p=programa,d=detalle?{tipo,args:args.map(String)}:null;let h=texto(2166136261,p.huella)
  for(const u of p.uniforms)for(let j=0;j<u.size;j++){
   const v=p.valores.get(u.base+j)??[]
   if(CLASE[u.type]){const t=ligadas[v[0]??0]?.[CLASE[u.type]];propio(t);const otras=Object.entries(ligadas[v[0]??0]??{});h=texto(h,u.name+(t?t.muerta?'muerta':t.h+'/'+JSON.stringify(Object.entries(t.par).sort()):'nada'));u.uso=(v[0]??0)}
   else{h=texto(h,u.name);for(let i=0;i<LARGO[u.type];i++)h=numero(h,v[i]??0)}
   if(d)d[u.name+(u.size>1?j:'')]=CLASE[u.type]?ligadas[v[0]??0]?.[CLASE[u.type]]?.h:v.join()
  }
  // Dos samplers de clases distintas no pueden leer la misma unidad.
  const clases=new Map();for(const u of p.uniforms)if(CLASE[u.type]){const k=(p.valores.get(u.base)??[0])[0];if(clases.has(k)&&clases.get(k)!==u.type&&!p.nulos)throw Error('dos clases de sampler en la unidad '+k);clases.set(k,u.type)}
  propio(vao===vaoCero?null:vao)
  for(const a of p.attributes)for(let j=0;j<(a.type===35676?4:1);j++){
   const q=vao.at[a.lugar+j];h=texto(h,a.name)
   if(q?.si&&q.b){propio(q.b);h=numero(numero(numero(numero(numero(numero(mezclar(h,q.b.h),q.n),q.t),+q.k),q.s),q.o),q.div??0)}else h=texto(h,'suelto'+(q?.fijo??''))
   if(d)d['@'+a.name+j]=q?.si&&q.b?[q.b.h,q.n,q.t,q.k,q.s,q.o,q.div].join():'suelto'
  }
  if(tipo.includes('Elements'))h=mezclar(h,vao.el?.h??0)
  for(const b of [...banderas].sort())h=numero(h,b)
  for(const [k,v] of [...estados].sort((a,b)=>a[0]<b[0]?-1:1))h=texto(h,k+v)
  h=texto(h,tipo+(marco?marco.serieMarco??'':'lienzo'));for(const a of args)h=ArrayBuffer.isView(a)?bytes(h,a):numero(h,a??0)
  if(d){d.indices=vao.el?.h;d.banderas=[...banderas].sort().join();for(const [k,v] of estados)d['#'+k]=v;d.marco=marco?.serieMarco;detalles.push(d)}
  dibujos.push(h);if(detalle)detalles[dibujos.length-1]=d
 }
 const u=(n,tipo)=>(l,...v)=>poner(l,tipo,n==='v'?v.at(-1):v.length===1?v[0]:v)
 let marcos=0
 const base={canvas:lienzo,getContextAttributes:()=>({alpha:true}),isContextLost:()=>perdida,getExtension:n=>n==='WEBGL_multi_draw'?{multiDrawElementsWEBGL(m,c,co,t,o,oo,n){sumar('multiDraw');anotar('multiDrawElements',m,c.slice(0,n),t,o.slice(0,n),n)}}:/float/.test(n)?{}:null,getSupportedExtensions:()=>[],
  getShaderPrecisionFormat:()=>({precision:23,rangeMin:127,rangeMax:127}),checkFramebufferStatus:()=>36053,getError:()=>0,
  getParameter:p=>p===7938?'WebGL 2.0':p===35724?'WebGL GLSL ES 3.00':p===3088||p===2978?[0,0,64,64]:p===35661?unidades:p===34930||p===35660||p===34921?16:p===3379||p===34076?8192:p===36183?4:0,
  createShader:tipo=>nuevo({tipo}),shaderSource(s,t){s.texto=t},attachShader(p,s){p[s.tipo===35633?'v':'f']=s.texto},getProgramInfoLog:()=>'',getShaderInfoLog:()=>'',getShaderParameter:()=>true,
  createProgram:()=>nuevo({valores:new Map()}),
  linkProgram(p){p.huella=texto(texto(2166136261,p.v),p.f);const vistos=new Map();for(const x of [...declaradas(p.v,'uniform'),...declaradas(p.f,'uniform')])if(!vistos.has(x.name))vistos.set(x.name,x)
   let k=0;p.uniforms=[...vistos.values()];for(const x of p.uniforms){x.base=k;k+=x.size}
   let l=0;p.attributes=declaradas(p.v,'attribute').filter((x,i,a)=>a.findIndex(y=>y.name===x.name)===i);for(const x of p.attributes){x.lugar=l;l+=x.type===35676?4:1}},
  getProgramParameter:(p,q)=>q===35718?p.uniforms.length:q===35721?p.attributes.length:true,getActiveUniform:(p,i)=>p.uniforms[i],getActiveAttrib:(p,i)=>p.attributes[i],
  getUniformLocation(p,n){const x=p.uniforms.find(x=>x.name===n||x.name===n+'[0]');return x?{gen,p,n,i:x.base,largo:LARGO[x.type]??1,arreglo:x.size>1||x.name.endsWith('[0]')}:null},getAttribLocation:(p,n)=>p.attributes.find(x=>x.name===n)?.lugar??-1,
  useProgram(p){propio(p);programa=p},
  createTexture:()=>nuevo({h:2166136261,par:{}}),deleteTexture(t){if(!t)return;t.muerta=true;for(const l of ligadas)if(l)for(const k in l)if(l[k]===t)delete l[k]},
  activeTexture(t){unidad=t-33984;if(!(unidad>=0&&unidad<unidades))throw Error('unidad fuera de rango '+unidad)},bindTexture(t,x){propio(x);(ligadas[unidad]??={})[t]=x},
  texParameteri(t,k,v){const o=tex(t);if(o)o.par[k]=v},texParameterf(t,k,v){const o=tex(t);if(o)o.par[k]=v},
  pixelStorei(k,v){desempaque.set(k,+v)},
  createBuffer:()=>nuevo({h:0}),deleteBuffer(b){if(b)b.muerto=true},bindBuffer(t,b){propio(b);if(t===FIJAS.ELEMENT_ARRAY_BUFFER)vao.el=b;else en[t]=b},
  bufferData(t,d){const b=bufer(t);if(typeof d==='number')b.d=new Uint8Array(d);else b.d=new Uint8Array(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength));b.h=bytes(2166136261,b.d)},
  bufferSubData(t,o,f,i=0,n){const b=bufer(t),B=f.BYTES_PER_ELEMENT;n=n||f.length-i;if(o+n*B>b.d.length)throw Error('bufferSubData se pasa');b.d.set(new Uint8Array(f.buffer,f.byteOffset+i*B,n*B),o);b.h=bytes(2166136261,b.d)},
  createVertexArray:()=>nuevo({at:[],el:null}),bindVertexArray(v){propio(v);if(v?.muerto)throw Error('VAO borrado');vao=v??vaoCero},deleteVertexArray(v){if(v)v.muerto=true;if(vao===v)vao=vaoCero},
  enableVertexAttribArray(l){(vao.at[l]??={}).si=true},disableVertexAttribArray(l){(vao.at[l]??={}).si=false},vertexAttribDivisor(l,d){(vao.at[l]??={}).div=d},
  vertexAttribPointer(l,n,t,k,s,o){Object.assign(vao.at[l]??={},{b:en[FIJAS.ARRAY_BUFFER],n,t,k,s,o})},vertexAttribIPointer(l,n,t,s,o){Object.assign(vao.at[l]??={},{b:en[FIJAS.ARRAY_BUFFER],n,t,k:2,s,o})},
  createFramebuffer:()=>nuevo({serieMarco:++marcos}),bindFramebuffer(t,f){propio(f);if(t!==36008)marco=f},
  enable(b){banderas.add(b)},disable(b){banderas.delete(b)},
  drawElements(...a){anotar('drawElements',...a)},drawArrays(...a){anotar('drawArrays',...a)},drawElementsInstanced(...a){anotar('drawElementsInstanced',...a)},drawArraysInstanced(...a){anotar('drawArraysInstanced',...a)}}
 for(const k of ['1f','2f','3f','4f','1i','2i','3i','4i','1ui','2ui','3ui','4ui'])base['uniform'+k]=u('',k)
 for(const k of ['1fv','2fv','3fv','4fv','1iv','2iv','3iv','4iv','1uiv','2uiv','3uiv','4uiv'])base['uniform'+k]=u('v',k)
 for(const k of [2,3,4])base[`uniformMatrix${k}fv`]=u('v','m')
 for(const k of ['texImage2D','texSubImage2D','texStorage2D','texStorage3D','texImage3D','texSubImage3D','compressedTexImage2D','compressedTexSubImage2D','copyTexSubImage2D','copyTexSubImage3D','generateMipmap'])base[k]=(t,...a)=>subir(k,t,...a)
 for(const k of ['depthFunc','depthMask','colorMask','blendFunc','blendFuncSeparate','blendEquation','blendEquationSeparate','blendColor','cullFace','frontFace','polygonOffset','stencilFunc','stencilOp','stencilMask','viewport','scissor','lineWidth'])base[k]=(...a)=>{estados.set(k,a.join())}
 for(const k of ['Renderbuffer','Sampler','Query'])base['create'+k]=()=>nuevo({})
 base.clear=b=>{dibujos.push(texto(numero(2166136261,b),(estados.get('clearColor')??'')+(estados.get('depthMask')??'')+(marco?.serieMarco??'lienzo')))}
 const sumar=k=>{cuenta[k]=(cuenta[k]??0)+1}
 const gl={}
 for(const [k,f] of Object.entries(base))gl[k]=typeof f==='function'?function(...a){sumar(k);return f.apply(base,a)}:f
 const final=new Proxy(gl,{get(o,k){if(k in o)return o[k];if(typeof k!=='string')return undefined;if(/^[A-Z0-9_]+$/.test(k))return nombres[k]??=++num;return undefined},has:(o,k)=>k in o})
 for(const k of ['framebufferTexture2D','framebufferRenderbuffer','framebufferTextureLayer','renderbufferStorage','renderbufferStorageMultisample','bindRenderbuffer','deleteProgram','deleteShader','compileShader','deleteFramebuffer','deleteRenderbuffer','drawBuffers','clearColor','clearDepth','clearStencil','flush','finish','blitFramebuffer','invalidateFramebuffer','readBuffer','hint','bindAttribLocation','detachShader','vertexAttrib1fv','vertexAttrib2fv','vertexAttrib3fv','vertexAttrib4fv','bindBufferBase','copyBufferSubData','getBufferSubData','fenceSync','clientWaitSync','deleteSync'])gl[k]??=function(){sumar(k)}
 lienzo.getContext=()=>final
 return {gl:final,lienzo,cuenta,dibujos,detalles,
  perder(){perdida=true;lienzo.dispatchEvent(Object.assign(new Event('webglcontextlost'),{}))},
  volver(){perdida=false;gen++;estrenar();lienzo.dispatchEvent(new Event('webglcontextrestored'))}}
}
