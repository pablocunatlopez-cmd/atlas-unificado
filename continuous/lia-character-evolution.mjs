import {RESIDENTS} from '../cloud/public/house/residents.js';
import {modelBranches} from './lia-neural-branches.mjs';
import {atlasReviewPlan} from './atlas-evaluation-gate.mjs';
import {spiralEvent,spiralRevision,spiralTimeline} from './atlas-spiral-time.mjs';

const targets=Object.freeze({
 'salon-centre':['continuous/chat.mjs','continuous/local-inference-router.mjs'],
 'mind-desk':['continuous/neural-hybrid-retrieval.mjs','cloud/lib/core/resident-memory.mjs'],
 'lab-desk':['continuous/docs-evidence.mjs','continuous/neural-hybrid-retrieval.mjs'],
 'sky-agents':['continuous/coding-collaborators.mjs','continuous/atlas-coding-cycle.mjs'],
 'sky-sources':['continuous/agent-research.mjs','continuous/docs-evidence.mjs'],
 'games-desk':['continuous/atlas-eras-runtime.mjs','continuous/eras-validated-renderer.mjs'],
 'games-maquette':['continuous/eras-three-adapter.mjs'],
 'refutation-candidate':['continuous/atlas-evaluation-gate.mjs','continuous/atlas-verified-evidence-gate.mjs'],
 'refutation-control':['continuous/qwen-evolution.mjs'],
 'language-symbol':['continuous/lor-omega.mjs'],
 'cinema-projector':['continuous/atlas-video-tools.mjs']
});
const deepFreeze=value=>{if(value&&typeof value==='object'){for(const item of Object.values(value))deepFreeze(item);Object.freeze(value);}return value;};
const lookup=new Map(RESIDENTS.map(resident=>[resident.id,resident]));
const candidateByCharacter=new Map(Object.entries(modelBranches).map(([id,branches])=>{
 const resident=lookup.get(id);
 if(!resident||resident.cosmetic||!Array.isArray(branches)||!branches.length)throw Error('invalid_character_registry');
 const names=new Set();
 const entries=branches.map((branch,index)=>{
  if(!branch||typeof branch.branch!=='string'||!branch.branch.trim()||names.has(branch.branch)||typeof branch.model!=='string'||!branch.model.trim()||typeof branch.test!=='string'||!branch.test.trim()||typeof branch.url!=='string'||!/^https:\/\/(?:github\.com|huggingface\.co)\//.test(branch.url))throw Error('invalid_model_branch');
  names.add(branch.branch);
  return deepFreeze({id:id+'-'+(index+1),name:branch.branch,model:branch.model,reference:branch.url,acceptance:branch.test,state:'candidate',installed:false,evidenceVerified:false});
 });
 return [id,deepFreeze(entries)];
}));
/** Pure projection, not a neural network and not an execution registry. */
export function liaCharacterForest(){
 return deepFreeze(RESIDENTS.map(r=>({id:r.id,name:r.name,room:r.room,role:r.role,processIds:[...r.processIds],cosmetic:r.cosmetic,branches:[...(candidateByCharacter.get(r.id)||[])],independentModel:false})));
}
const proposalStore=new WeakSet();
function freezeProposal(value){const p=deepFreeze(value);proposalStore.add(p);return p;}
/** Start a spiral using the canonical roster; no arbitrary target, model or permissions from a caller. */
export function proposeLiaCharacterSpiral({characterId,branchId,id,time}={}){
 const character=lookup.get(characterId),branch=candidateByCharacter.get(characterId)?.find(b=>b.id===branchId);
 if(!character||character.cosmetic||!branch||typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,60}$/.test(id))throw Error('invalid_spiral_proposal');
 const goal='Evaluar '+branch.model+' para '+branch.name;
 const observation=spiralEvent({id,time,mental:goal,prediction:branch.acceptance,physical:'Pendiente: no se ha ejecutado el modelo ni las pruebas',unknown:'Qué evidencia podría refutar la mejora',evidence:[branch.reference]});
 return freezeProposal({
  schemaVersion:1,character:characterId,branch:branch.id,model:branch.model,reference:branch.reference,acceptance:branch.acceptance,
  execution:'not-started',state:'proposed',humanReviewRequired:true,autoPromote:false,executionAuthorized:false,
  targets:[...(targets[characterId]||['docs/LIA_CORE_ERAS_MVP.md'])],
  roles:Object.freeze({mental:'atlas',physical:'ion',unexpected:'suceso',counterweight:'refutation-candidate',decision:'human-review'}),
  plan:atlasReviewPlan({id,goal,capabilities:character.processIds}),events:[observation]
 });
}
export function reviseLiaCharacterSpiral(proposal,{id,time,unexpected,evidence=[]}={}){
 if(!proposalStore.has(proposal)||proposal.events.length>=100||typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,60}$/.test(id)||typeof unexpected!=='string'||!unexpected.trim()||unexpected.length>2000)throw Error('invalid_spiral_revision');
 const revision=spiralRevision(proposal.events.at(-1),{id,time,unknown:unexpected,evidence});
 const events=[...proposal.events,revision];spiralTimeline(events);
 return freezeProposal({...proposal,events,state:'proposed',autoPromote:false,executionAuthorized:false});
}
/** Portable work request only. Imported receipts must be authenticated and checked by the existing server evidence gates. */
export function exportLiaCharacterSpiral(proposal){
 if(!proposalStore.has(proposal))throw Error('invalid_spiral_proposal');
 return deepFreeze({...proposal,timeline:spiralTimeline(proposal.events),verification:'requires_trusted_host_and_ci',format:'lia-character-spiral-v1'});
}
