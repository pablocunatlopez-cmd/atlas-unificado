const ID=/^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const states=new Set(['documentado','inferido','creativo']);
const operations=new Set(['add','move','hide','restore']);
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e6);
export function replayErasScene(base,events=[]){
 if(!base||!ID.test(base.id)||!Number.isSafeInteger(base.revision)||base.revision<0||!Array.isArray(base.objects)||!Array.isArray(events)||events.length>2000)throw Error('invalid_scene');
 const objects=new Map(),seen=new Set();
 for(const o of base.objects){if(!o||!ID.test(o.id)||objects.has(o.id)||!states.has(o.status))throw Error('invalid_object');objects.set(o.id,structuredClone(o));}
 let revision=base.revision;
 for(const e of events){
  if(!e||!ID.test(e.eventId)||seen.has(e.eventId)||e.sceneId!==base.id||e.baseRevision!==revision||!operations.has(e.operation)||!ID.test(e.objectId)||!Array.isArray(e.evidenceRefs)||!e.evidenceRefs.every(x=>ID.test(x)))throw Error('invalid_event');
  seen.add(e.eventId);const o=objects.get(e.objectId);
  if(e.operation==='add'){if(o||!e.object||e.object.id!==e.objectId||!states.has(e.object.status))throw Error('invalid_add');objects.set(e.objectId,structuredClone(e.object));}
  else{if(!o)throw Error('missing_object');if(e.operation==='move'){if(!vec(e.position))throw Error('invalid_position');o.position=[...e.position];}else o.hidden=e.operation==='hide';}
  revision++;
 }
 return {id:base.id,revision,objects:[...objects.values()]};
}
