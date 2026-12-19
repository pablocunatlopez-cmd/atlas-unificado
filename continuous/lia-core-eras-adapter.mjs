// Deterministic, read-only visualization adapter for ERAS schemaVersion 1.
const rooms=['biblioteca','taller','tribunal'];
const positions={biblioteca:[-8,0,0],taller:[0,0,0],tribunal:[8,0,0]};
const statuses=new Set(['operativa','experimental','simulada','no_implementada','desconocida']);
const labels=new Set(['HECHO','INFERENCIA','HIPOTESIS','METAFORA','REFUTADO','DESCONOCIDO']);
const id=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(x);
const freeze=x=>{if(x&&typeof x==='object'){for(const value of Object.values(x))freeze(value);Object.freeze(x);}return x;};
export function cognitiveWorldToErasScene(projection){
 if(!projection||projection.schemaVersion!==1||!Array.isArray(projection.markers)||projection.markers.length>200||!Array.isArray(projection.rooms)||!Array.isArray(projection.events)||projection.events.length>5000||!Number.isSafeInteger(projection.revision)||projection.revision<0)throw Error('invalid_projection');
 const seen=new Set(),nodes=[];for(const m of projection.markers){
  if(!m||!id(m.id)||m.id.length>60||seen.has(m.id)||!rooms.includes(m.room)||!statuses.has(m.status))throw Error('invalid_marker');
  seen.add(m.id);const [x,y,z]=positions[m.room];const offset=nodes.filter(n=>n.room===m.room).length;
  nodes.push({id:`cap_${m.id}`,type:'mesh',parent:null,position:[x+(offset%5)*1.5,y+1+Math.floor(offset/5)*1.5,z],rotation:[0,0,0],scale:[1,1,1],asset:'' ,room:m.room,status:m.status});
 }
 const actualRooms=[...new Set(nodes.map(n=>n.room))].sort();
 if(projection.rooms.length!==actualRooms.length||projection.rooms.some((room,i)=>room!==actualRooms[i]))throw Error('invalid_projection');
 const eventIds=new Set();let last=0;
 for(const e of projection.events){
  if(!e||!id(e.id)||eventIds.has(e.id)||!Number.isSafeInteger(e.seq)||e.seq<=last||e.seq>projection.revision||!seen.has(e.capabilityId)||!statuses.has(e.status)||!labels.has(e.knowledgeLabel))throw Error('invalid_projection');
  eventIds.add(e.id);last=e.seq;
 }
 if(last!==projection.revision)throw Error('invalid_projection');
 // Renderer accepts only known node fields; metadata stays in a separate lookup.
 return freeze({revision:projection.revision,snapshot:{schemaVersion:1,nodes:nodes.map(({room,status,...node})=>node)},inventory:nodes.map(({id,room,status})=>({id,room,status}))});
}
