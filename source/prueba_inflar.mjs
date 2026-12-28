// node source/prueba_inflar.mjs
// Abrir un gzip devolviendo cada pedazo: mismos bytes que gunzip, y un archivo cortado o dañado sigue siendo un error.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {inflar} from '../dist/inflar.js'
const propio=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),igual=async b=>{const x=await inflar(propio(b)),y=gunzipSync(b);assert.equal(x.byteLength,y.length);assert.ok(Buffer.from(x).equals(y))}
for(const f of ['edificios/2_4.bin','calle/perro.bin','calle/gente/mujer07.bin','autos/cerca/swift.bin']){const b=readFileSync(new URL('../dist/'+f,import.meta.url));if(b[0]===31)await igual(b)}
await igual(gzipSync(Buffer.alloc(0)));await igual(gzipSync(Buffer.from('ñandú')))
const b=gzipSync(readFileSync(new URL(import.meta.url)))
await assert.rejects(inflar(propio(b.subarray(0,b.length-40))));{const c=Buffer.from(b);c[c.length>>1]^=255;await assert.rejects(inflar(propio(c)))}
// Uno cortado trae cualquier tamaño en sus últimos bytes: no se reserva eso. Y uno más grande que la reserva abre igual.
{
 const pedidos=[],Bytes=globalThis.Uint8Array,cortado=propio(readFileSync(new URL('../dist/edificios/2_4.bin',import.meta.url)).subarray(0,-40)),fin=new DataView(cortado).getUint32(cortado.byteLength-4,true)
 assert.ok(fin>1e9);globalThis.Uint8Array=new Proxy(Bytes,{construct(C,a,N){if(typeof a[0]==='number')pedidos.push(a[0]);return Reflect.construct(C,a,N===globalThis.Uint8Array?C:N)}})
 try{await assert.rejects(inflar(cortado));assert.ok(pedidos.length&&Math.max(...pedidos)<32e6,'pidió '+Math.max(...pedidos))}finally{globalThis.Uint8Array=Bytes}
 const grande=Buffer.alloc(21e6);for(let i=0;i<grande.length;i+=997)grande[i]=i;await igual(gzipSync(grande,{level:1}))
}
// Los pedazos se devuelven: ninguno queda con sus bytes.
{
 const vistos=[],{getReader}=ReadableStream.prototype
 ReadableStream.prototype.getReader=function(...a){const l=getReader.apply(this,a),{read}=l;l.read=async()=>{const r=await read.call(l);if(r.value)vistos.push(r.value);return r};return l}
 try{await inflar(propio(gzipSync(Buffer.alloc(3e6,7))))}finally{ReadableStream.prototype.getReader=getReader}
 assert.ok(vistos.length>10&&vistos.every(v=>!v.byteLength))
}
console.log('Archivos abiertos sin dejar pedazos.')
