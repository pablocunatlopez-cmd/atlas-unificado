const states=new Set(['operativa','experimental','simulada','no_implementada','desconocida']);
const labels=new Set(['HECHO','INFERENCIA','HIPOTESIS','METAFORA','REFUTADO','DESCONOCIDO']);
const id=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(x);
export function createLiaCore({capabilities,events=[]}){
 if(!Array.isArray(capabilities)||capabilities.length>200||!Array.isArray(events)||events.length>5000)throw Error('invalid_input');
 const catalog=new Map();for(const c of capabilities){if(!c||!id(c.id)||catalog.has(c.id)||!states.has(c.status)||!id(c.room))throw Error('invalid_capability');catalog.set(c.id,{id:c.id,room:c.room,status:c.status});}
 const seen=new Set();let last=-1;const timeline=[];
 for(const e of events){if(!e||!id(e.id)||seen.has(e.id)||!Number.isSafeInteger(e.seq)||e.seq<=last||!catalog.has(e.capabilityId)||!states.has(e.status)||!labels.has(e.knowledgeLabel)||!id(e.source)||!id(e.owner))throw Error('invalid_event');if(e.status==='operativa'&&e.source!=='verified_test')throw Error('unverified_operational_claim');seen.add(e.id);last=e.seq;catalog.get(e.capabilityId).status=e.status;timeline.push({id:e.id,seq:e.seq,capabilityId:e.capabilityId,status:e.status,knowledgeLabel:e.knowledgeLabel,source:e.source,owner:e.owner});}
 return {revision:timeline.length,capabilities:[...catalog.values()],events:timeline};
}
export function projectErasCognitiveWorld(core,{owner}={}){
 if(!core||!Array.isArray(core.capabilities)||!id(owner))throw Error('invalid_projection');
 return {schemaVersion:1,revision:core.revision,rooms:[...new Set(core.capabilities.map(c=>c.room))].sort(),markers:core.capabilities.map(c=>({id:c.id,room:c.room,status:c.status})),events:core.events.filter(e=>e.owner===owner).map(e=>({id:e.id,seq:e.seq,capabilityId:e.capabilityId,status:e.status,knowledgeLabel:e.knowledgeLabel}))};
}
export function requestCapability(core,{capabilityId,owner,approved=false}={}){
 if(!id(owner)||!id(capabilityId))throw Error('invalid_request');const c=core?.capabilities?.find(c=>c.id===capabilityId);if(!c||c.status!=='operativa'||approved!==true)return {allowed:false,executed:false,reason:'not_authorized_or_unavailable'};return {allowed:true,executed:false,reason:'executor_not_connected'};
}
