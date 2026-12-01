import {LIA_IDENTITY} from '../../public/house/lia-identity.js';
import {formatResidentObservationContext} from './resident-conversation.mjs';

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

export function prepareLiaRuntimeMessages(messages,original,worldContext){
 if(!worldContext)return messages;
 const suffix='\n\n'+formatResidentObservationContext(worldContext);
 const selected=messages.at(-1).content.length+suffix.length<=6000?messages:original;
 const transport=selected.map(message=>({...message}));
 transport[transport.length-1].content+=suffix;
 while(transport.length>1&&transport.reduce((total,item)=>total+item.content.length,0)>10000)transport.shift();
 while(transport[0]?.role==='assistant')transport.shift();
 return transport;
}

export function attachLiaRuntime(result,{worldContext}={}){
 if(!result||typeof result!=='object')return result;
 return {...result,liaRuntime:liaRuntimeMetadata(),...(worldContext?{worldContext}:{})};
}
