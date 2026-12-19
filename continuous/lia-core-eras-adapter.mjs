// Deterministic, read-only visualization adapter for ERAS schemaVersion 1.
const rooms=['biblioteca','taller','tribunal'];
const positions={biblioteca:[-8,0,0],taller:[0,0,0],tribunal:[8,0,0]};
const statuses=new Set(['operativa','experimental','simulada','no_implementada','desconocida']);
export function cognitiveWorldToErasScene(projection){
 if(!projection||projection.schemaVersion!==1||!Array.isArray(projection.markers)||projection.markers.length>200||!Number.isSafeInteger(projection.revision)||projection.revision<0)throw Error('invalid_projection');
 const seen=new Set(),nodes=[];for(const [i,m] of projection.markers.entries()){
  if(!m||typeof m.id!=='string'||!/^[a-z][a-z0-9_-]{0,63}$/.test(m.id)||seen.has(m.id)||!rooms.includes(m.room)||!statuses.has(m.status))throw Error('invalid_marker');
  seen.add(m.id);const [x,y,z]=positions[m.room];const offset=nodes.filter(n=>n.room===m.room).length;
  nodes.push({id:`cap_${m.id}`,type:'mesh',parent:null,position:[x+(offset%5)*1.5,y+1+Math.floor(offset/5)*1.5,z],rotation:[0,0,0],scale:[1,1,1],asset:'' ,room:m.room,status:m.status});
 }
 // Renderer accepts only known node fields; metadata stays in a separate lookup.
 return {revision:projection.revision,snapshot:{schemaVersion:1,nodes:nodes.map(({room,status,...node})=>node)},inventory:nodes.map(({id,room,status})=>({id,room,status}))};
}
