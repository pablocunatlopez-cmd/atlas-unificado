export type ErasRole={
 id:string;
 name:string;
 responsibility:string;
 deliverable:string;
 status:'puesto existente'|'función Qwen sin avatar'|'perfil propuesto';
 residentId?:string;
};

export const ERAS_TEAM:readonly ErasRole[]=[
 {id:'lia',name:'Lía · coordinación',responsibility:'Recoger el propósito y las decisiones de la persona.',deliverable:'Objetivo y límites del mundo a revisar.',status:'puesto existente',residentId:'salon-centre'},
 {id:'bruna',name:'Bruna · forma y diseño',responsibility:'Función inspirada en el método de Leonardo da Vinci: relacionar forma y función.',deliverable:'Concepto y dudas generados por Qwen al solicitar el equipo.',status:'función Qwen sin avatar'},
 {id:'talo',name:'Talo · construcción',responsibility:'Preparar planes y geometría del mundo con el taller existente.',deliverable:'Plan procedural y escena generada.',status:'puesto existente',residentId:'games-desk'},
 {id:'zuri',name:'Zuri · maquetas',responsibility:'Representar la creación y los prototipos del taller.',deliverable:'Maqueta procedural con las comprobaciones disponibles.',status:'puesto existente',residentId:'games-maquette'},
 {id:'vera',name:'Vera · fuentes',responsibility:'Aportar fuentes para distinguir referencias de ideas imaginadas.',deliverable:'Referencias y cuestiones por contrastar.',status:'puesto existente',residentId:'lab-desk'},
 {id:'ada',name:'Ada · contraste',responsibility:'Representar la revisión de candidatas y sus límites.',deliverable:'Observaciones y problemas que requieren comprobación.',status:'puesto existente',residentId:'refutation-candidate'},
 {id:'nora',name:'Nora · memoria',responsibility:'Representar la observación y continuidad del trabajo.',deliverable:'Resultados observados disponibles, no un expediente automático de ERAS.',status:'puesto existente',residentId:'mind-desk'},
 {id:'ion',name:'Ion · herramientas',responsibility:'Representar el uso de funciones de software autorizadas.',deliverable:'Acciones de software disponibles; sin control de Blender ni Vulkan.',status:'puesto existente',residentId:'body-console'},
];
