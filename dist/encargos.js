// Encargos que viven en su propio archivo. Cada uno exporta una lista con la misma forma de
// MISIONES (misiones.js) y se suma aquí con una línea.
//
// Paso con guion: {tipo:'guion', texto, revisar, ...}
//  texto     lo que se lee en el panel: un texto o una función (ctx)
//  empezar   (ctx) al entrar al paso
//  revisar   (ctx,dt) en cada cuadro: true avanza, un texto cancela con ese motivo. No crear objetos aquí.
//  punto     (ctx) {x,z,nombre}, una lista de hasta tres o null: la columna, el minimapa y el plano
//  detalle   (ctx) texto corto junto a la distancia
//  accion    (ctx) {texto,usar} o null: lo que hace la tecla E si no hay con quién hablar. Devolver siempre el mismo objeto.
//  choque    (v,ctx) golpe fuerte del vehículo, v en m/s
//  terminar  (ctx) al salir del paso, se cumpla o no
// En el encargo:
//  cuenta    (pago,ctx) lo que se paga al final
//  acabar    (ctx,logrado) al terminar o cancelar
// ctx: {T,scene,p,altura,say,gente,piso,viajar,hora,ponerHora,datos}. datos es de cada intento; hora() y ponerHora(h)
// leen y cambian la hora del día (0 a 23,5).
import {encargosBarrio} from './encargosBarrio.js'

export const encargos=[
 ...encargosBarrio
]
