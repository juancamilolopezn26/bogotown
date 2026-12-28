// node source/parchar_three.mjs
// Genera dist/three.module.min.js desde el paquete `three` con cambios que no alteran lo que se dibuja: el mismo trabajo con
// menos cuentas. En un teléfono, cada dibujo de la vista costaba unos 40 µs del hilo, casi todo en volver a preguntar lo mismo.
// source/prueba_three_parchado.mjs dibuja con los dos sobre una tarjeta simulada y compara lo que lee cada dibujo.
//
// 1. Fichas de atributos. Three repasa en cada pasada todos los atributos de cada geometría, por si alguno cambió, y en cada dibujo
//    vuelve a comparar los del programa con los de su VAO. Aquí la lista queda guardada con los atributos (`__ficha`): repasar es
//    comparar versiones, y si el VAO ya se comprobó con esa misma ficha no hay nada que comparar. La ficha se bota al poner o
//    quitar un atributo, y todas valen de nuevo sólo tras una vuelta completa si se borró algún búfer (`epoca`).
// 2. Atributos. Three guarda el búfer de cada uno en un WeakMap y lo busca varias veces por dibujo. Leer una propiedad del mismo
//    objeto cuesta la quinta parte. `de` dice de quién es: un Object.create no la hereda. Sólo los atributos: lo de materiales,
//    texturas y destinos sigue en el WeakMap de Three. Tras perder y recuperar los gráficos el renderizador viejo sigue escuchando
//    cuándo se sueltan y pregunta por lo suyo; con una sola ficha por objeto borraba la del nuevo, y no se soltaba nada.
// 3. Uniforms. La última matriz enviada se guarda como la recibe la tarjeta, en decimales de 32 bits: comparar y copiar es una sola
//    vuelta y sale en la mitad. (En un arreglo corriente que nace vacío, esa misma vuelta tarda el doble que la de Three.) Los
//    arreglos se comparan antes de enviarlos, como Three ya hace con los sueltos: la matriz del sol iba unas 57 veces por cuadro
//    con el mismo valor. Los de vectores y matrices, sin aplanarlos antes: los seis planos de los espejos salen siete veces más rápido.
// 4. Unidades fijas. Three reparte las unidades de textura desde cero en cada material, y una misma textura (el ruido, el mapa del
//    sol, las nubes) caía en una distinta cada vez: 223 enlaces y 190 cambios de unidad por cuadro. Aquí cada textura de material
//    guarda la suya. No caben todas (un Galaxy S22 tiene 48 unidades y la vista usa unas 80 texturas): la que vuelve pide la que
//    tenía si nadie la usó en los últimos materiales, y si no, la que lleva más sin usarse. Las que comparten todos no se mueven, y
//    nunca se quita una del material que se está poniendo. Las cuatro primeras quedan para huesos, lotes y formas, que se enlazan
//    malla por malla, y la última para subir texturas, como siempre.
// 5. Texturas de datos que cambian en cada cuadro (los huesos de cada persona): si es la misma, del mismo tamaño y con las mismas
//    opciones, se suben sus datos y ya, sin volver a declarar sus parámetros.
// 6. Tramos. Una malla con `tramosVista` dibuja sólo esos pedazos de su índice, en una llamada (encuadre.js). Sin él, como siempre.
// 7. Sombreadores. Ya enlazado y consultado un programa, Three borraba sus dos sombreadores sin desprenderlos: así la tarjeta no los
//    suelta, y el navegador guardaba además su texto. Eran 156 programas y 9 MB de texto en la Zona T, más lo compilado. Se desprenden
//    ahí mismo (antes de borrarlos: después el navegador no deja) y nadie los sostiene.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const arreglo=(nombre,n,enviar,directo)=>[`function ${nombre}(e,t){const n=Mr(t,this.size,${n});e.${enviar}n)}`,
 `function ${nombre}(e,t){${directo?`if(!0===t[0]?.${directo[0]})return void(${directo[1]}(this,t)||e.${enviar}this.cache));`:''}const n=Mr(t,this.size,${n});__igual(this,n)||e.${enviar}n)}`]
// Comparar y copiar un arreglo de vectores o matrices sin aplanarlo antes en otro. Verdadero si ya estaban esos números.
const vectores=(nombre,campos)=>`function ${nombre}(e,t){const n=e.size,r=${campos.length}*n;let i=e.cache,a=!0;i.length!==r&&(i=e.cache=new Float32Array(r).fill(NaN));for(let e=0,r=0;e<n;e++,r+=${campos.length}){const n=t[e],${campos.map(c=>`${c}=Math.fround(n.${c})`).join()};if(${campos.map((c,i)=>`i[r+${i}]!==${c}`).join('||')}){${campos.map((c,i)=>`i[r+${i}]=${c}`).join()},a=!1}}return a}`
export const cambios=[
 // --- 1 y 2: atributos
 ['function Ln(e){const t=new WeakMap;return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},',
  'function __datos(){return{get:function(e){const t=e.__tarjeta;return void 0!==t&&null!==t&&t.reg===this&&t.de===e?t:void 0},set:function(e,t){t.reg=this,t.de=e,e.__tarjeta=t},delete:function(e){e.__tarjeta=null}}}'+
  'N.prototype.setAttribute=function(e,t){const n=this.attributes;return n.__ficha&&(n.__ficha=null),n[e]=t,this},N.prototype.deleteAttribute=function(e){const t=this.attributes;return t.__ficha&&(t.__ficha=null),delete t[e],this};'+
  'function Ln(e){const t=__datos();return{epoca:0,get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},'],
 ['const r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(n,r){','const r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n),this.epoca++)},update:function(n,r){'],
 ['update:function(n){const r=n.attributes;for(const n in r)t.update(r[n],e.ARRAY_BUFFER)}',
  'update:function(n){const r=n.attributes;let i=r.__ficha;if(void 0!==i&&null!==i&&i.reg===t){const n=i.lista,r=i.fuentes,a=i.versiones;if(i.epoca===t.epoca){let e=0;const t=n.length;for(;e<t;e++){const t=r[e];if(t.version!==a[e]||t!==n[e]&&n[e].data!==t)break}if(e===t)return}'+
  'let o=!0;for(let i=0;i<n.length;i++){t.update(n[i],e.ARRAY_BUFFER);const s=n[i].isInterleavedBufferAttribute?n[i].data:n[i];s!==r[i]&&(o=!1),a[i]=s.version}if(o)return void(i.epoca=t.epoca)}'+
  'const a=Object.values(r),o=[],s=[];for(let n=0;n<a.length;n++){const r=a[n];t.update(r,e.ARRAY_BUFFER);const i=r.isInterleavedBufferAttribute?r.data:r;o.push(i),s.push(i.version)}'+
  'i={reg:t,epoca:t.epoca,lista:a,fuentes:o,versiones:s},void 0===r.__ficha?Object.defineProperty(r,"__ficha",{value:i,writable:!0,configurable:!0}):r.__ficha=i}'],
 // Con la ficha, repasar cuesta menos que anotar en qué pasada se repasó.
 ['if(i.get(c)!==s&&(t.update(c),i.set(c,s)),o.isInstancedMesh','if(t.update(c),o.isInstancedMesh'],
 // --- 1: el VAO de cada geometría. El último que usó se prueba primero.
 ['attributeDivisors:i,object:e,attributes:{},index:null}}','attributeDivisors:i,object:e,attributes:{},index:null,ficha:null,dueno:null}}'],
 ['const E=function(t,n,i){const a=!0===i.wireframe;let o=r[t.id];','const E=function(t,n,i){const a=!0===i.wireframe,_=t.__vao;if(void 0!==_&&null!==_&&_.dueno===r&&_.program===n&&_.wireframe===a)return _;let o=r[t.id];'],
 ['void 0===l&&(l=c(e.createVertexArray()),s[a]=l);return l}(h,l,i);','void 0===l&&(l=c(e.createVertexArray()),l.program=n,l.wireframe=a,l.dueno=r,s[a]=l);return t.__vao=l,l}(h,l,i);'],
 ['g=function(e,t,n,r){const i=a.attributes,o=t.attributes;let s=0;','g=function(e,t,n,r){const i=a.attributes,o=t.attributes,c=o.__ficha;if(void 0!==c&&null!==c&&a.ficha===c&&a.index===r&&!0!==e.isInstancedMesh)return!1;a.ficha=void 0===c||!0===e.isInstancedMesh?null:c;let s=0;'],
 ['releaseStatesOfGeometry:function(e){if(void 0===r[e.id])return;','releaseStatesOfGeometry:function(e){if(e.__vao=null,void 0===r[e.id])return;'],
 ['for(const e in i)l(i[e].object),delete i[e];delete n[e.id]}},initAttributes','for(const e in i)l(i[e].object),i[e].dueno=null,delete i[e];delete n[e.id]}},initAttributes'],
 // --- 3: uniforms
 ['function Mr(e,t,n){',vectores('__igual2',['x','y'])+vectores('__igual3',['x','y','z'])+vectores('__igual4',['x','y','z','w'])+
  'function __igualM(e,t){const n=e.size,r=16*n;let i=e.cache,a=!0;i.length!==r&&(i=e.cache=new Float32Array(r).fill(NaN));for(let e=0,r=0;e<n;e++){const n=t[e].elements;for(let e=0;e<16;e++,r++){const t=Math.fround(n[e]);i[r]!==t&&(i[r]=t,a=!1)}}return a}'+
  'function __igual(e,t){const n=t.length;let r=e.cache,i=!0;if(r.length!==n)return e.cache=Float32Array.from(t),!1;for(let e=0;e<n;e++){const n=Math.fround(t[e]);r[e]!==n&&(r[e]=n,i=!1)}return i}function Mr(e,t,n){'],
 ['if(xr(n,r))return;Er.set(r),e.uniformMatrix4fv(this.addr,!1,Er),Rr(n,r)','let a=n,o=!1;16!==a.length&&(a=this.cache=new Float32Array(16).fill(NaN));for(let e=0;e<16;e++){const t=Math.fround(r[e]);a[e]!==t&&(a[e]=t,o=!0)}o&&e.uniformMatrix4fv(this.addr,!1,a)'],
 ['if(xr(n,r))return;Sr.set(r),e.uniformMatrix3fv(this.addr,!1,Sr),Rr(n,r)','let a=n,o=!1;9!==a.length&&(a=this.cache=new Float32Array(9).fill(NaN));for(let e=0;e<9;e++){const t=Math.fround(r[e]);a[e]!==t&&(a[e]=t,o=!0)}o&&e.uniformMatrix3fv(this.addr,!1,a)'],
 ['function Xr(e,t){e.uniform1fv(this.addr,t)}','function Xr(e,t){__igual(this,t)||e.uniform1fv(this.addr,t)}'],
 arreglo('Yr',2,'uniform2fv(this.addr,',['isVector2','__igual2']),arreglo('Kr',3,'uniform3fv(this.addr,',['isVector3','__igual3']),arreglo('jr',4,'uniform4fv(this.addr,',['isVector4','__igual4']),
 arreglo('Zr',9,'uniformMatrix3fv(this.addr,!1,'),arreglo('$r',16,'uniformMatrix4fv(this.addr,!1,',['isMatrix4','__igualM']),
 // --- 4: unidades fijas
 ['let D=0;function w(t,n){','let D=0;const __f={n:e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS)-5,dueno:[],usada:[],turno:9,libre:0,ficha:0};function w(t,n){'],
 ['this.resetTextureUnits=function(){D=0}','this.resetTextureUnits=function(){D=0},this.fijando=!1,this.abrirFijas=function(){this.fijando=__f.n>=24,__f.turno++},this.unidadFija=function(e){const t=i.get(e),n=t.__unidad,a=t.__ficha||(t.__ficha=++__f.ficha);let r=-1;if(void 0!==n){if(__f.dueno[n]===a)return __f.usada[n]=__f.turno,4+n;__f.usada[n]<__f.turno-4&&(r=n)}'+
  'if(r<0)if(__f.libre<__f.n)r=__f.libre++;else{let e=__f.turno;for(let t=0;t<__f.n;t++)__f.usada[t]<e&&(e=__f.usada[t],r=t);if(r<0)return this.allocateTextureUnit()}return __f.dueno[r]=a,__f.usada[r]=__f.turno,t.__unidad=r,4+r}'],
 ['static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){const a=t[i],o=n[a.id];!1!==o.needsUpdate&&a.setValue(e,o.value,r)}}','static upload(e,t,n,r){r.abrirFijas();for(let i=0,a=t.length;i!==a;++i){const a=t[i],o=n[a.id];!1!==o.needsUpdate&&a.setValue(e,o.value,r)}r.fijando=!1}'],
 ['function Vr(e,t,n){const r=this.cache,i=n.allocateTextureUnit();let a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),this.type===e.SAMPLER_2D_SHADOW?(pr.compareFunction=K,a=pr):a=fr,n.setTexture2D(t||a,i)}',
  'function Vr(e,t,n){const r=this.cache;let i=t;i||(this.type===e.SAMPLER_2D_SHADOW?(pr.compareFunction=K,i=pr):i=fr);const a=n.fijando?n.unidadFija(i):n.allocateTextureUnit();r[0]!==a&&(e.uniform1i(this.addr,a),r[0]=a),n.setTexture2D(i,a)}'],
 ...[['zr','hr','3D'],['kr','_r','Cube'],['Wr','mr','2DArray']].map(([f,v,k])=>[`function ${f}(e,t,n){const r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture${k}(t||${v},i)}`,
  `function ${f}(e,t,n){const r=this.cache,a=t||${v},i=n.fijando?n.unidadFija(a):n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture${k}(a,i)}`]),
 ['function Ar(e,t){','function __varias(e,t,n,r){let i=vr[n];void 0===i&&(i=new Int32Array(n),vr[n]=i);for(let a=0;a!==n;++a)i[a]=e.unidadFija(t[a]||r);return i}function Ar(e,t){'],
 ...[['oi','fr'],['si','hr'],['li','_r'],['ci','mr']].map(([f,v])=>[`function ${f}(e,t,n){const r=this.cache,i=t.length,a=Ar(n,i);`,`function ${f}(e,t,n){const r=this.cache,i=t.length,a=n.fijando?__varias(n,t,i,${v}):Ar(n,i);`]),
 // --- 5: datos que se vuelven a subir
 ['function V(t,n,s){let l=e.TEXTURE_2D;','function __cambio(e){return e.colorSpace===gt||p.getPrimaries(p.workingColorSpace)===p.getPrimaries(e.colorSpace)}function V(t,n,s){const S0=t.__repetir;if(void 0!==S0&&null!==S0&&__mismos(S0,t,n)){const a=n.source,o=i.get(a);if(r.bindTexture(e.TEXTURE_2D,t.__webglTexture,e.TEXTURE0+s),a.version!==o.__version){r.activeTexture(e.TEXTURE0+s),'+
  'e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,n.flipY),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,n.premultiplyAlpha),e.pixelStorei(e.UNPACK_ALIGNMENT,n.unpackAlignment),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,S0.conversion),r.texSubImage2D(e.TEXTURE_2D,0,0,0,S0.ancho,S0.alto,S0.formato,S0.tipo,n.image.data),o.__version=a.version,n.onUpdate&&n.onUpdate(n)}return void(t.__version=n.version)}let l=e.TEXTURE_2D;'],
 ['E(n)&&x(l),u.__version=d.version,n.onUpdate&&n.onUpdate(n)}t.__version=n.version}function z(','E(n)&&x(l),u.__version=d.version,n.onUpdate&&n.onUpdate(n)}t.__version=n.version,!0===n.isDataTexture&&(t.__repetir=0===n.mipmaps.length&&!n.generateMipmaps&&n.source.dataReady&&n.image.width<=a.maxTextureSize&&n.image.height<=a.maxTextureSize?'+
  '{gl:t.__webglTexture,fuente:n.source,ancho:n.image.width,alto:n.image.height,formato:o.convert(n.format,n.colorSpace),tipo:o.convert(n.type),conversion:__cambio(n)?e.NONE:e.BROWSER_DEFAULT_WEBGL,llave:t.__cacheKey,a:n.wrapS,b:n.wrapT,c:n.magFilter,d:n.minFilter,e:n.anisotropy,f:n.format,g:n.type,h:n.internalFormat,i:n.colorSpace,j:n.flipY,k:n.premultiplyAlpha,l:n.unpackAlignment}:null)}function z('],
 ['function H(t,n){let r=!1;','function __mismos(e,t,n){const r=n.image;return e.gl===t.__webglTexture&&e.llave===t.__cacheKey&&e.fuente===n.source&&e.ancho===r.width&&e.alto===r.height&&e.a===n.wrapS&&e.b===n.wrapT&&e.c===n.magFilter&&e.d===n.minFilter&&e.e===n.anisotropy&&e.f===n.format&&e.g===n.type&&e.h===n.internalFormat&&e.i===n.colorSpace&&e.j===n.flipY&&e.k===n.premultiplyAlpha&&e.l===n.unpackAlignment&&!n.generateMipmaps&&0===n.mipmaps.length&&0===n.updateRanges.length&&!0===n.source.dataReady}function H(t,n){let r=!1;'],
 // --- 6: tramos
 ['_.renderInstances(f,m,t)}else _.render(f,m)}','_.renderInstances(f,m,t)}else{const e=i.tramosVista;void 0!==e&&null!==e?_.renderMultiDraw(e.inicios,e.cuentas,e.n):_.render(f,m)}}'],
 // --- 7: sombreadores
 ['const S=E+g+s,T=E+v+l,M=gi(i,i.VERTEX_SHADER,S),x=gi(i,i.FRAGMENT_SHADER,T);','const S=E+g+s,T=E+v+l;let M=gi(i,i.VERTEX_SHADER,S),x=gi(i,i.FRAGMENT_SHADER,T);'],
 ['i.deleteShader(M),i.deleteShader(x),A=new _i(i,_)','i.detachShader(_,M),i.detachShader(_,x),i.deleteShader(M),i.deleteShader(x),M=x=t.vertexShader=t.fragmentShader=null,A=new _i(i,_)']
]
export function parchar(texto){
 for(const [antes,despues] of cambios){
  const n=texto.split(antes).length-1
  if(n!==1)throw Error(`three cambió: se esperaba una vez y está ${n}: ${antes.slice(0,80)}`)
  texto=texto.replace(antes,()=>despues)
 }
 return texto
}
export const original=new URL('../node_modules/three/build/three.module.min.js',import.meta.url)
export const destino=new URL('../dist/three.module.min.js',import.meta.url)
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)writeFileSync(destino,parchar(readFileSync(original,'utf8')))
