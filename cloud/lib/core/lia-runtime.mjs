import {LIA_IDENTITY} from '../../public/house/lia-identity.js';

export const LIA_RUNTIME_VERSION='1.0';

export function liaRuntimeMetadata(){
 return Object.freeze({
  version:LIA_RUNTIME_VERSION,
  name:LIA_IDENTITY.name,
  role:LIA_IDENTITY.role,
  wholeSystem:LIA_IDENTITY.wholeSystem===true,
  system:LIA_IDENTITY.system,
  vertices:Object.freeze(LIA_IDENTITY.vertices.map(vertex=>Object.freeze({
   id:vertex.id,component:vertex.component,domain:vertex.domain,meaning:vertex.meaning
  }))),
  epistemicRule:'unknown-is-not-proof',
  consciousnessClaim:false,
  autonomousActionClaim:false
 });
}

export function attachLiaRuntime(result,{worldContext}={}){
 if(!result||typeof result!=='object')return result;
 return {...result,liaRuntime:liaRuntimeMetadata(),...(worldContext?{worldContext}:{})};
}
