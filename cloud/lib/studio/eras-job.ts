export const ERAS_BUILDERS=[
 {id:'games-desk',name:'Talo · constructor'},
 {id:'games-maquette',name:'Zuri · maquetas'},
] as const;
export type ErasBuilder=typeof ERAS_BUILDERS[number]['id'];
export type ErasTeamReport={version:1;design:{concept:string;unknowns:string[]};critique:{ok:boolean;issues:string[];suggestion:string};revised:boolean};

export function erasJobRequest(idea:string,residentId:ErasBuilder,requestId:string){
 const text=idea.trim();
 if(!text||text.length>3000)throw new Error('Describe el encargo en 1–3000 caracteres.');
 if(!ERAS_BUILDERS.some(builder=>builder.id===residentId))throw new Error('Puesto creativo no disponible.');
 return {message:`ERAS: crea un videojuego de exploración de la espiral temporal. Usa el escenario eras, con pasado y presente simbólicos y un futuro posible; mantén libre el camino central. Encargo: ${text}`,kind:'game' as const,worldResidentId:residentId,erasTeam:true,requestId};
}
