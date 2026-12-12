import {LIA_IDENTITY} from '../cloud/public/house/lia-identity.js';

/**
 * Read-only provenance view for retrieved chat sources.
 * Never treats a snippet, a model answer or a supplied citation as verified truth.
 */
export function classifyLiaChatSources({sources=[],webRead=false,webSourceUrls=[],sharedSession=false}={}){
 if(!Array.isArray(sources)||sources.length>16||!Array.isArray(webSourceUrls)||webSourceUrls.length>16)throw Error('Invalid source list');
 const readUrls=new Set(webSourceUrls.filter(url=>typeof url==='string'));
 const items=sources.map((source,index)=>{
  if(!source||typeof source!=='object'||Array.isArray(source))
   throw Error('Invalid source');
  const url=typeof source.url==='string'?source.url:'';
  const publicWeb=/^https?:\/\//i.test(url);
  const actuallyRead=publicWeb&&webRead&&readUrls.has(url);
  const vertex=actuallyRead?'physical':'mental';
  const definition=LIA_IDENTITY.vertices.find(v=>v.id===vertex);
  return Object.freeze({
   index,vertex,component:definition.component,
   provenance:publicWeb?(actuallyRead?'retrieved_web_unverified':'web_reference_unread'):'local_retrieval_unverified',
   evidenceVerified:false,
   // Do not echo private paths, content, source text or user identifiers.
   privateScope:sharedSession?'shared_isolated':'owner'
  });
 });
 return Object.freeze({identity:LIA_IDENTITY.name,items:Object.freeze(items),
  unknownVertex:'event',unknownComponent:'Constelación',
  absenceOfEvidenceIsNotFalsity:true,truthVerified:false});
}

// Only the bounded classification, never source text, URLs or private scope,
// may cross the shared-session bridge.
export function sanitizeSharedLiaProvenance(value){
 if(!value||typeof value!=='object'||value.identity!==LIA_IDENTITY.name||
  value.unknownVertex!=='event'||value.unknownComponent!=='Constelación'||
  value.absenceOfEvidenceIsNotFalsity!==true||value.truthVerified!==false||
  !Array.isArray(value.items)||value.items.length>16)throw Error('Procedencia compartida inválida.');
 const items=value.items.map((item,index)=>{
  const mental=item?.vertex==='mental'&&item.component==='Atlas'&&['local_retrieval_unverified','web_reference_unread'].includes(item.provenance);
  const physical=item?.vertex==='physical'&&item.component==='Ion'&&item.provenance==='retrieved_web_unverified';
  if(item?.index!==index||(!mental&&!physical)||item.evidenceVerified!==false||item.privateScope!=='shared_isolated')throw Error('Procedencia compartida inválida.');
  return {index,vertex:item.vertex,component:item.component,provenance:item.provenance,evidenceVerified:false,privateScope:'shared_isolated'};
 });
 return {identity:LIA_IDENTITY.name,items,unknownVertex:'event',unknownComponent:'Constelación',absenceOfEvidenceIsNotFalsity:true,truthVerified:false};
}
