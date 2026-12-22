const states=new Set(['operativa','experimental','simulada','no_implementada','desconocida']);
const labels=new Set(['HECHO','INFERENCIA','HIPOTESIS','METAFORA','REFUTADO','DESCONOCIDO']);
const rooms=new Set(['biblioteca','taller','tribunal']);
const id=x=>typeof x==='string'&&/^[a-z][a-z0-9_-]{0,63}$/.test(x);
const text=x=>typeof x==='string'&&x.trim()?x.trim().slice(0,240):null;
const list=(values,max,transform=value=>value)=>{
 if(!Array.isArray(values)||values.length>max)return null;
 const result=[];
 for(let index=0;index<values.length;index++){
  if(!Object.hasOwn(values,index))return null;
  const value=transform(values[index]);
  if(value===null)return null;
  result.push(value);
 }
 return Object.freeze(result);
};
const permissions=x=>list(x,20,value=>id(value)?value:null);
const evidenceIds=x=>list(x,20,value=>id(value)?value:null);
const limitations=x=>list(x,20,text);
const cores=new WeakMap();
const freeze=x=>{
 if(x&&typeof x==='object'){for(const value of Object.values(x))freeze(value);Object.freeze(x);}
 return x;
};

// Only server-owned code may configure this host and its evidence verifier.
export function createLiaCoreHost({verifyEvidence=()=>false,now=Date.now,maxHeartbeatAgeMs=60000}={}){
 if(typeof verifyEvidence!=='function'||typeof now!=='function'||!Number.isSafeInteger(maxHeartbeatAgeMs)||maxHeartbeatAgeMs<0)throw Error('invalid_host');
 const clock=()=>{const t=now();if(!Number.isSafeInteger(t)||t<0)throw Error('invalid_clock');return t;};
 return Object.freeze({createCore({owner,capabilities,events=[]}={}){
  if(!id(owner)||!Array.isArray(capabilities)||capabilities.length>200||!Array.isArray(events)||events.length>5000)throw Error('invalid_input');
  const catalog=new Map();
  for(const c of capabilities){
   if(!c||!id(c.id)||c.id.length>60||catalog.has(c.id)||!states.has(c.status)||c.status==='operativa'||!rooms.has(c.room))throw Error('invalid_capability');
   const functionName=text(c.functionName);const toolId=c.toolId===undefined?null:id(c.toolId)?c.toolId:null;
   const permissionIds=c.permissions===undefined?Object.freeze([]):permissions(c.permissions);
   const evidence=c.evidenceIds===undefined?Object.freeze([]):evidenceIds(c.evidenceIds);
   const limited=c.limitations===undefined?Object.freeze([]):limitations(c.limitations);
   if(toolId===null&&c.toolId!==undefined||permissionIds===null||evidence===null||limited===null||c.functionName!==undefined&&functionName===null||limited.some(value=>value.length===0))throw Error('invalid_capability');
   const entry={id:c.id,room:c.room,status:c.status};
   if(functionName!==null)entry.functionName=functionName;
   if(toolId!==null)entry.toolId=toolId;
   if(permissionIds.length)entry.permissions=permissionIds;
   if(evidence.length)entry.evidenceIds=evidence;
   if(c.lastCheckedAt!==undefined){if(!Number.isSafeInteger(c.lastCheckedAt)||c.lastCheckedAt<0)throw Error('invalid_capability');entry.lastCheckedAt=c.lastCheckedAt;}
   if(limited.length)entry.limitations=limited;
   catalog.set(c.id,entry);
  }
  const seen=new Set(),timeline=[];let last=0;
  for(const e of events){
   if(!e||!id(e.id)||seen.has(e.id)||!Number.isSafeInteger(e.seq)||e.seq<=last||!catalog.has(e.capabilityId)||!states.has(e.status)||!labels.has(e.knowledgeLabel)||!id(e.source)||e.owner!==owner||
     (e.source==='heartbeat'&&(!Number.isSafeInteger(e.observedAt)||e.observedAt<0))||
     (e.status==='operativa'&&!id(e.evidenceId)))throw Error('invalid_event');
   const entry={id:e.id,seq:e.seq,capabilityId:e.capabilityId,status:e.status,knowledgeLabel:e.knowledgeLabel,source:e.source,owner};
   if(e.source==='heartbeat')entry.observedAt=e.observedAt;
   if(e.status==='operativa')entry.evidenceId=e.evidenceId;
   seen.add(entry.id);last=entry.seq;timeline.push(freeze(entry));
  }
  const createdAt=clock();
  for(const e of timeline){
   if(e.source==='heartbeat'&&e.observedAt>createdAt)throw Error('invalid_event');
   if(e.status==='operativa'&&(e.source==='heartbeat'||verifyEvidence(e)!==true))throw Error('unverified_operational_claim');
  }
  const core=Object.freeze({revision:last});
  cores.set(core,{owner,catalog:[...catalog.values()].map(freeze),timeline,clock,maxHeartbeatAgeMs});
  return core;
 }});
}

const defaultHost=createLiaCoreHost();
export function createLiaCore(input){return defaultHost.createCore(input);}

export function projectErasCognitiveWorld(core,{owner}={}){
 const data=cores.get(core);
 if(!data||!id(owner)||owner!==data.owner)throw Error('invalid_projection');
 const now=data.clock();
 const effective=e=>e.source==='heartbeat'&&(e.observedAt>now||now-e.observedAt>data.maxHeartbeatAgeMs)?'desconocida':e.status;
 const statuses=new Map(data.catalog.map(c=>[c.id,c.status]));
 for(const e of data.timeline)statuses.set(e.capabilityId,effective(e));
 const markers=data.catalog.map(c=>{
  const marker={id:c.id,room:c.room,status:statuses.get(c.id)};
  for(const key of ['functionName','toolId','permissions','evidenceIds','lastCheckedAt','limitations'])if(c[key]!==undefined)marker[key]=c[key];
  return marker;
 });
 return freeze({schemaVersion:1,revision:core.revision,rooms:[...new Set(data.catalog.map(c=>c.room))].sort(),markers,events:data.timeline.map(e=>({id:e.id,seq:e.seq,capabilityId:e.capabilityId,status:effective(e),knowledgeLabel:e.knowledgeLabel}))});
}
export function requestCapability(core,{capabilityId,owner}={}){
 if(!cores.has(core)||!id(owner)||owner!==cores.get(core).owner||!id(capabilityId))throw Error('invalid_request');
 return freeze({allowed:false,executed:false,reason:'not_authorized_or_unavailable'});
}
