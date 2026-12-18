import {replayErasScene} from './eras-world-events.mjs';
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=1e6);
export function buildErasRevision({base,events=[],claims=[],at=events.length}={}){
 if(!Array.isArray(events)||!Number.isInteger(at)||at<0||at>events.length||!Array.isArray(claims)||claims.length>1000)throw Error('invalid_revision');
 const claimIds=new Set();for(const c of claims){if(!c||typeof c.id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(c.id)||claimIds.has(c.id)||typeof c.statement!=='string'||!c.statement.trim()||!Array.isArray(c.objectIds)||!c.objectIds.every(x=>typeof x==='string')||typeof c.url!=='string'||!c.url.startsWith('https://'))throw Error('invalid_claim');claimIds.add(c.id);}
 const selected=events.slice(0,at);for(const e of selected)if(!e.evidenceRefs?.every(id=>claimIds.has(id)))throw Error('unknown_evidence');
 const scene=replayErasScene(base,selected);if(scene.objects.length>1000)throw Error('too_many_objects');
 const altered=new Set(selected.filter(e=>['add','move'].includes(e.operation)).map(e=>e.objectId));const nodes=[],inventory=[];
 for(const o of scene.objects){const position=o.position??[0,0,0],rotation=o.rotation??[0,0,0],scale=o.scale??[1,1,1];if(![position,rotation,scale].every(vec)||scale.some(n=>n<=0))throw Error('invalid_geometry');
  const related=claims.filter(c=>c.objectIds.includes(o.id));const status=altered.has(o.id)?'creativo':o.status;
  if(status==='documentado')throw Error('documented_geometry_requires_survey');
  inventory.push({id:o.id,status,hidden:o.hidden===true,claims:related.map(c=>({id:c.id,url:c.url,statement:c.statement}))});
  if(!o.hidden)nodes.push({id:o.id,type:'mesh',parent:null,position:[...position],rotation:[...rotation],scale:[...scale],asset:''});
 }
 return {revision:scene.revision,snapshot:{schemaVersion:1,nodes},inventory};
}
export async function showErasRevision(runtime,input){const revision=buildErasRevision(input);await runtime.applyScene(revision.snapshot);return revision;}
// Optional separate benchmark scene; caller owns geometry and material.
export function createErasInstancedCandidate({THREE,revision,geometry,material}){
 const nodes=revision?.snapshot?.nodes,items=revision?.inventory;if(!nodes?.length||!Array.isArray(items)||nodes.some(n=>n.type!=='mesh'||n.parent!==null||n.asset!==''))throw Error('unsupported_batch');
 const map=new Map(items.map(x=>[x.id,x])),records=nodes.map(n=>map.get(n.id));if(records.some(x=>!x||x.hidden))throw Error('invalid_mapping');
 const dummy=new THREE.Object3D(),mesh=new THREE.InstancedMesh(geometry,material,nodes.length);
 try{nodes.forEach((n,i)=>{dummy.position.set(...n.position);dummy.rotation.set(...n.rotation);dummy.scale.set(...n.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();}catch(e){mesh.dispose();throw e;}
 let active=true;return {mesh,inspect(hit){return active&&hit?.object===mesh&&Number.isInteger(hit.instanceId)&&records[hit.instanceId]?structuredClone(records[hit.instanceId]):null;},dispose(){if(active){active=false;mesh.removeFromParent();mesh.dispose();}}};
}
