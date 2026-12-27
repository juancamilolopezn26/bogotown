// Tablero de dos caras en el andén, junto a quien recibe en un local. Se arma al
// acercarse por primera vez. quien: el de gente.crear. du, dv: a qué distancia
// de esa persona queda. dibujar(g): lo que dice, en un lienzo de 256 × 448.
export function avisoAnden({mundo,p,quien,nombre,dibujar,du=-.85,dv=-1.5,gira=0}){
 let aviso=null
 return ()=>{
  // Sigue el piso de la persona, que se mide cuando carga el andén.
  if(aviso){aviso.visible=quien.g.visible;if(quien.cota==null)aviso.position.y=quien.g.position.y;return}
  if(Math.hypot(quien.x-p.x,quien.z-p.z)>90)return
  const {T,scene}=mundo,c=document.createElement('canvas');c.width=256;c.height=448
  dibujar(c.getContext('2d'))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const cara=new T.MeshBasicMaterial({map}),canto=new T.MeshBasicMaterial({color:0x2a1c18})
  aviso=new T.Mesh(new T.BoxGeometry(.72,1.26,.08).translate(0,.75,0),[canto,canto,canto,canto,cara,cara])
  aviso.name=nombre;aviso.userData.sinPiso=true;aviso.rotation.y=gira
  aviso.position.set(quien.x+du,quien.g.position.y,quien.z+dv);scene.add(aviso)
 }
}
