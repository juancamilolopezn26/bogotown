// Quién sale a la ciclovía: cabeza y cuerpo (dist/calle), prenda de ciclovia_ropa.mjs y en qué anda. `tono` acerca la piel a la de
// la calle bogotana; `craneo` agranda la cabeza de los más chiquitos; `pies` cambia tacones por los tenis de otra persona;
// `pc` sale sólo en computador.
const OSCURO=[0x34373d,0x3a4150,0x2f3136,0x3d4a63,0x36507a],SOBRIO=[0x4f6b56,0x3c4e73,0x7b3440,0x9a9fa4,0x5b5f65,0x8a7a62,0x2d5d8e],LYCRA=[0x34373d,0x2f3136,0x3a4150,0x4a3550,0x2d4a58]
const CORAL=[232,92,70],LIMA=[196,214,62],AZUL=[52,112,196],TURQUESA=[58,168,170],ROSA=[222,96,140],NEGRO=.16,BLANCO=.85
// La maleta va en la parrilla: la persona no lleva otra a la espalda.
const DOMICILIO=[0xd9482f]
const CHAQUETA=[0x23262c,0x2f3d5a,0x6b2d42,0x4b4f57,0x3c4e73,0x7b3440,0x2e6b69,0x9a9fa4]
// Ciclistas y motociclistas del tráfico (dist/pilotosTrafico.js, calle/trafico.bin). Sólo adultos: van entre carros y balas.
// En moto, casco cerrado con visera (`casco:'moto'`); `usos` dice en qué montura salen y `reparto` son los de la maleta.
export const PILOTOS=[
 {clave:'moto1',cabeza:'hombre17',cuerpo:'hombre17',ropa:['calle',{tinte:0}],casco:'moto',usos:['moto']},
 {clave:'moto2',cabeza:'hombre20',cuerpo:'hombre20',ropa:['calle',{zapatos:.3}],tintes:{arriba:CHAQUETA},casco:'moto',usos:['moto']},
 {clave:'moto3',cabeza:'obrero01',cuerpo:'obrero01',ropa:['calle',{tinte:0}],casco:'moto',usos:['moto']},
 {clave:'moto4',cabeza:'mujer07',cuerpo:'mujer07',mujer:1,ropa:['calle',{tinte:0}],casco:'moto',usos:['moto']},
 {clave:'moto5',cabeza:'mujer08',cuerpo:'mujer08',pies:'enfermera01',mujer:1,ropa:['sudadera',{zapatos:.8,claroPantalon:.4}],tintes:{arriba:CHAQUETA,abajo:OSCURO},casco:'moto',usos:['moto']},
 {clave:'domiMoto',cabeza:'hombre17',cuerpo:'hombre17',ropa:['calle',{}],tintes:{arriba:DOMICILIO},casco:'moto',usos:['reparto']},
 {clave:'bici1',cabeza:'hombre07',cuerpo:'hombre07',ropa:['calle',{tinte:0}],usos:['bike']},
 {clave:'bici2',cabeza:'hombre12',cuerpo:'hombre20',tono:[.95,.91,.86],ropa:['calle',{zapatos:.75}],tintes:{arriba:SOBRIO},casco:'bici',usos:['bike']},
 {clave:'bici3',cabeza:'mujer04',cuerpo:'mujer08',pies:'enfermera01',mujer:1,tono:[.95,.9,.84],ropa:['calle',{zapatos:.85}],casco:'bici',usos:['bike']},
 {clave:'bici4',cabeza:'obrero01',cuerpo:'obrero01',ropa:['calle',{tinte:0}],usos:['bike']},
 {clave:'bici5',cabeza:'mujer11',cuerpo:'enfermera01',mujer:1,ropa:['trote',{licra:true,larga:true,zapatos:CORAL}],tintes:{abajo:LYCRA},usos:['bike']},
 {clave:'domiBici',cabeza:'hombre17',cuerpo:'hombre17',ropa:['calle',{}],tintes:{arriba:DOMICILIO},casco:'bici',usos:['repartoBici']}
]
export const FIGURAS=[
 {clave:'ruta1',cabeza:'oficina06',cuerpo:'oficina06',tono:[.95,.91,.86],ropa:['licra',{}],usos:['ruta','mtb']},
 {clave:'ruta2',pc:1,cabeza:'hombre12',cuerpo:'oficina06',ropa:['licra',{larga:true,franja:false,zapatos:.8}],usos:['ruta','patin','mtb']},
 {clave:'ruta3',cabeza:'mujer07',cuerpo:'mujer08',pies:'enfermera01',mujer:1,tono:[.97,.92,.87],ropa:['licra',{manga:.6,zapatos:.85}],usos:['ruta','mtb','patin']},
 {clave:'trote1',cabeza:'hombre20',cuerpo:'oficina06',tono:[.93,.88,.82],ropa:['trote',{larga:true,zapatos:CORAL}],usos:['pie','corre','patin','mtb']},
 {clave:'afro',cabeza:'hombre04',cuerpo:'oficina06',ropa:['trote',{larga:false,corto:.62,zapatos:LIMA}],usos:['pie','corre','mtb','patineta']},
 {clave:'barbado',cabeza:'hombre17',cuerpo:'hombre17',ropa:['trote',{foto:true,zapatos:AZUL}],usos:['pie','corre','urbana','patineta']},
 {clave:'licra1',pc:1,cabeza:'oficina05',cuerpo:'hombre20',ropa:['trote',{licra:true,larga:true,zapatos:BLANCO}],tintes:{abajo:LYCRA},usos:['corre','urbana','mtb','patin']},
 {clave:'canoso',pc:1,cabeza:'hombre03',cuerpo:'oficina06',tono:[.95,.91,.87],ropa:['trote',{larga:true,corto:.78,zapatos:AZUL}],tintes:{arriba:SOBRIO,abajo:OSCURO},usos:['pie','corre','urbana']},
 {clave:'trote2',cabeza:'mujer08',cuerpo:'mujer08',pies:'enfermera01',mujer:1,tono:[.96,.91,.86],ropa:['trote',{licra:true,larga:false,zapatos:ROSA}],tintes:{abajo:LYCRA},usos:['pie','corre','mtb','patin']},
 {clave:'trote3',cabeza:'enfermera01',cuerpo:'enfermera01',mujer:1,ropa:['trote',{licra:true,larga:false,manga:.62,zapatos:TURQUESA}],tintes:{abajo:LYCRA},usos:['pie','corre','urbana']},
 {clave:'trote4',pc:1,cabeza:'mujer11',cuerpo:'enfermera01',mujer:1,ropa:['trote',{larga:false,manga:.55,corto:.6,zapatos:CORAL}],usos:['corre','pie','patin']},
 {clave:'trote5',pc:1,cabeza:'mujer14',cuerpo:'mujer08',pies:'enfermera01',mujer:1,tono:[.96,.92,.87],ropa:['trote',{licra:true,larga:true,zapatos:LIMA}],tintes:{abajo:LYCRA},usos:['corre','pie','urbana']},
 {clave:'mayor1',cabeza:'hombre05',cuerpo:'hombre20',tono:[.93,.88,.83],ropa:['sudadera',{}],tintes:{arriba:SOBRIO,abajo:OSCURO},usos:['pie','urbana']},
 {clave:'mayor2',cabeza:'mujer68',cuerpo:'enfermera01',mujer:1,tono:[.96,.92,.88],ropa:['sudadera',{claroPantalon:.45}],tintes:{arriba:SOBRIO,abajo:OSCURO},usos:['pie'],escala:.95},
 {clave:'papa',pc:1,cabeza:'hombre07',cuerpo:'hombre20',tono:[.97,.93,.88],ropa:['calle',{zapatos:.8}],usos:['pie','urbana']},
 {clave:'universitaria',pc:1,cabeza:'mujer04',cuerpo:'mujer08',pies:'enfermera01',mujer:1,tono:[.95,.9,.84],ropa:['calle',{zapatos:.85}],usos:['pie','urbana']},
 {clave:'nino',cabeza:'nino01',cuerpo:'nino01',nino:1,craneo:1.1,tono:[.95,.9,.84],ropa:['sudadera',{zapatos:AZUL}],usos:['nino']},
 {clave:'nina',cabeza:'nina01',cuerpo:'nina01',mujer:1,nino:1,craneo:1.08,tono:[.95,.9,.84],ropa:['sudadera',{zapatos:ROSA}],usos:['nino','nina']},
 {clave:'chiquito',cabeza:'nino01',cuerpo:'nina01',nino:1,craneo:1.17,tono:[.9,.83,.76],ropa:['sudadera',{zapatos:CORAL}],usos:['nino','nina','silla']},
 {clave:'chiquita',pc:1,cabeza:'nina01',cuerpo:'nino01',mujer:1,nino:1,craneo:1.17,tono:[1,.96,.92],ropa:['sudadera',{claroPantalon:.6}],usos:['nina','silla']}
]
