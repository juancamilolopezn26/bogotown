// Una persona adentro de un local, colgada de su grupo y lista para posar
// (baile.js). La sombra va en la luz del local, no en el mapa de la ciudad.
import {bailarin} from './baile.js'
export async function personaLocal(T,grupo,clave,u,v,a){
 const {modeloPersona}=await import('./modelosPersonas.js'),modelo=await modeloPersona(clave)
 const raiz=new T.Group(),c=modelo.clone(modelo.scene),esfera=new T.Sphere(new T.Vector3(0,1,0),1.4)
 c.traverse(o=>{if(o.isMesh){o.castShadow=false;if(o.isSkinnedMesh)o.boundingSphere=esfera}})
 raiz.add(c);raiz.position.set(u,0,v);raiz.rotation.y=a;grupo.add(raiz)
 return {raiz,c,modelo,baila:bailarin(T,c)}
}
