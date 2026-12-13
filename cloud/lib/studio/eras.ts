export const ERAS_PROMPT='ERAS: videojuego de exploración de la espiral temporal';

export function parseErasSeed(value:string){
 if(!/^\d{1,10}$/.test(value)||Number(value)>4294967295)throw new Error('Introduce una semilla entera entre 0 y 4294967295.');
 return Number(value);
}
