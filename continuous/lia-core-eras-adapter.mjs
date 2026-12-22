// Deterministic, read-only visualization adapter for ERAS schemaVersion 1.
const rooms=['biblioteca','taller','tribunal'];
const positions={biblioteca:[-8,0,0],taller:[0,0,0],tribunal:[8,0,0]};
const statuses=new Set(['operativa','experimental','simulada','no_implementada','desconocida']);
const labels=new Set(['HECHO','INFERENCIA','HIPOTESIS','METAFORA','REFUTADO','DESCONOCIDO']);
const id=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(x);
const text=x=>typeof x==='string'&&x.trim()&&x.trim().length<=240?x.trim():null;
const denseEvery=(values,validate)=>{
 if(!Array.isArray(values))return false;
 for(let index=0;index<values.length;index++)if(!Object.hasOwn(values,index)||!validate(values[index],index))return false;
 return true;
};
const boundedIds=x=>Array.isArray(x)&&x.length<=20&&denseEvery(x,id);
const boundedText=x=>Array.isArray(x)&&x.length<=20&&denseEvery(x,value=>text(value)!==null);
const freeze=x=>{if(x&&typeof x==='object'){for(const value of Object.values(x))freeze(value);Object.freeze(x);}return x;};
export function cognitiveWorldToErasScene(projection){
 if(!projection||projection.schemaVersion!==1||!Array.isArray(projection.markers)||projection.markers.length>200||!Array.isArray(projection.rooms)||!Array.isArray(projection.events)||projection.events.length>5000||!Number.isSafeInteger(projection.revision)||projection.revision<0)throw Error('invalid_projection');
 const seen=new Set(),nodes=[];for(const m of projection.markers){
  if(!m||!id(m.id)||m.id.length>60||seen.has(m.id)||!rooms.includes(m.room)||!statuses.has(m.status))throw Error('invalid_marker');
  if(m.functionName!==undefined&&text(m.functionName)===null||m.toolId!==undefined&&!id(m.toolId)||m.permissions!==undefined&&!boundedIds(m.permissions)||m.evidenceIds!==undefined&&!boundedIds(m.evidenceIds)||m.lastCheckedAt!==undefined&&(!Number.isSafeInteger(m.lastCheckedAt)||m.lastCheckedAt<0)||m.limitations!==undefined&&!boundedText(m.limitations))throw Error('invalid_marker');
  seen.add(m.id);const [x,y,z]=positions[m.room];const offset=nodes.filter(n=>n.room===m.room).length;
  const nodeId=`cap_${m.id}`;
  const inventory={id:m.id,nodeId,room:m.room,status:m.status};
  for(const key of ['functionName','toolId','permissions','evidenceIds','lastCheckedAt','limitations'])if(m[key]!==undefined)inventory[key]=Array.isArray(m[key])?[...m[key]]:m[key];
  nodes.push({id:nodeId,type:'mesh',parent:null,position:[x+(offset%5)*1.5,y+1+Math.floor(offset/5)*1.5,z],rotation:[0,0,0],scale:[1,1,1],asset:'' ,room:m.room,status:m.status,inventory});
 }
 const actualRooms=[...new Set(nodes.map(n=>n.room))].sort();
 if(projection.rooms.length!==actualRooms.length||!denseEvery(projection.rooms,(room,i)=>room===actualRooms[i]))throw Error('invalid_projection');
 const eventIds=new Set(),latestStatus=new Map();let last=0;
 for(const e of projection.events){
  if(!e||!id(e.id)||eventIds.has(e.id)||!Number.isSafeInteger(e.seq)||e.seq<=last||e.seq>projection.revision||!seen.has(e.capabilityId)||!statuses.has(e.status)||!labels.has(e.knowledgeLabel))throw Error('invalid_projection');
  eventIds.add(e.id);latestStatus.set(e.capabilityId,e.status);last=e.seq;
 }
 if(last!==projection.revision)throw Error('invalid_projection');
 // Consistency only: the adapter cannot independently verify evidence or authenticate a projection.
 for(const node of nodes){
  const latest=latestStatus.get(node.inventory.id);
  if(latest!==undefined?latest!==node.status:node.status==='operativa')throw Error('invalid_projection');
 }
 // Renderer accepts only known node fields; metadata stays in a separate lookup.
 return freeze({revision:projection.revision,snapshot:{schemaVersion:1,nodes:nodes.map(({room,status,inventory,...node})=>node)},inventory:nodes.map(({inventory})=>inventory)});
}
