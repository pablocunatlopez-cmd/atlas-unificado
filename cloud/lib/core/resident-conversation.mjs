import {WORKSTATIONS} from '../../public/house/residents.js';

const phases=new Set(['observe','understand','connect','apply','refute','retain']);

// This is an editable user draft, not authenticated evidence for the model.
export function residentConversationDraft(residentId,memories){
 const resident=WORKSTATIONS.find(item=>item.id===residentId);
 if(!resident||!Array.isArray(memories))throw new TypeError('Habitante o memoria no válidos.');
 const observations=[];
 for(const memory of memories){
  if(observations.length===3)break;
  if(!memory||!resident.processIds.includes(memory.processId)||!['passed','failed'].includes(memory.state)||
   (memory.phase!==null&&!phases.has(memory.phase))||typeof memory.at!=='string')continue;
  const at=Date.parse(memory.at);
  if(!Number.isFinite(at))continue;
  const prefix=[resident.id,memory.processId,memory.state,memory.phase||'none'].join(':')+':';
  if(typeof memory.id!=='string'||!memory.id.startsWith(prefix)||!/^\d+$/.test(memory.id.slice(prefix.length)))continue;
  observations.push({referencia:memory.id,proceso:memory.processId,resultado:memory.state,fase:memory.phase,fecha:new Date(at).toISOString()});
 }
 return `Quiero hablar sobre ${resident.name} (${resident.id}), una representación de la casa de Atlas.\n`+
  `Estos datos son una copia editable aportada por el usuario de observaciones reportadas por el coordinador, no hechos verificados ni una prueba de conciencia o actividad independiente. No infieras el estado actual a partir de registros históricos.\n`+
  `Observaciones registradas: ${JSON.stringify(observations)}\n`+
  (observations.length?'Ayúdame a interpretarlas distinguiendo lo reportado, las hipótesis y lo desconocido.':'No se han proporcionado observaciones válidas; indica que no lo sabes.');
}
