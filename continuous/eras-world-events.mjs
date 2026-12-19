const ID=/^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const validId=x=>typeof x==='string'&&ID.test(x);
const states=new Set(['documentado','inferido','creativo']);
const operations=new Set(['add','move','hide','restore']);
const vec=v=>Array.isArray(v)&&v.length===3&&Array.from(v).every(n=>Number.isFinite(n)&&Math.abs(n)<=1e6);
const validRefs=refs=>{if(!Array.isArray(refs))return false;for(const ref of refs)if(!validId(ref))return false;return true;};
export function replayErasScene(base,events=[]){
 if(!base||!validId(base.id)||!Number.isSafeInteger(base.revision)||base.revision<0||!Array.isArray(base.objects)||!Array.isArray(events)||events.length>2000)throw Error('invalid_scene');
 const objects=new Map(),seen=new Set();
 for(const o of base.objects){if(!o||!validId(o.id)||objects.has(o.id)||!states.has(o.status))throw Error('invalid_object');objects.set(o.id,structuredClone(o));}
 let revision=base.revision;
 for(const e of events){
  if(!e||!validId(e.eventId)||seen.has(e.eventId)||e.sceneId!==base.id||e.baseRevision!==revision||revision===Number.MAX_SAFE_INTEGER||!operations.has(e.operation)||!validId(e.objectId)||!validRefs(e.evidenceRefs))throw Error('invalid_event');
  seen.add(e.eventId);const o=objects.get(e.objectId);
  if(e.operation==='add'){if(o||!e.object||e.object.id!==e.objectId||!states.has(e.object.status))throw Error('invalid_add');objects.set(e.objectId,structuredClone(e.object));}
  else{if(!o)throw Error('missing_object');if(e.operation==='move'){if(!vec(e.position))throw Error('invalid_position');o.position=[...e.position];}else o.hidden=e.operation==='hide';}
  revision++;
 }
 return {id:base.id,revision,objects:[...objects.values()]};
}
