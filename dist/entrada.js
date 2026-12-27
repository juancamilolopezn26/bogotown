// Lo que no hace falta para entrar espera aquí a que se quite la pantalla de carga: así no compite por la red con la calle que se va
// a pisar. En las pruebas y en las páginas sin pantalla de carga no espera nada.
let entro=!globalThis.document?.querySelector?.('#loading'),avisar
const llegada=entro?Promise.resolve():new Promise(r=>{avisar=r})
if(!entro)globalThis.addEventListener('juego-listo',()=>{entro=true;avisar()},{once:true})
export const yaEntro=()=>entro
export const alEntrar=()=>llegada
