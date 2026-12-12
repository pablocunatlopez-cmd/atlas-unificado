import {env} from 'cloudflare:workers';
import {body,cloudError,cloudJson,cloudUser,queue} from '@/lib/cloud/http';
import {CloudQueueError} from '@/lib/cloud/queue.mjs';
import {isAtlasOwner} from '@/lib/cloud/owner-auth.mjs';
import {researchDossier} from '@/lib/research/server';
import {researchContrast,startResearchContrast} from '@/lib/research/contrast';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 try{
  const user=await cloudUser(request);
  if(!isAtlasOwner(user,(env as unknown as {ATLAS_OWNER_USER_ID?:string}).ATLAS_OWNER_USER_ID))return cloudJson({error:'Solo la cuenta propietaria puede solicitar contrastes.'},403);
  const input=await body(request,1024);
  if(typeof input.runId!=='string'||(input.retry!==undefined&&typeof input.retry!=='boolean'))throw new CloudQueueError('Solicitud de contraste no válida.');
  const dossier=await researchDossier(input.runId);if(!dossier)throw new CloudQueueError('Expediente no encontrado.',404);
  if(!env.DB)throw new CloudQueueError('El almacenamiento no está disponible.',503);
  return cloudJson(await startResearchContrast(dossier,user.userId,queue(),env.DB,input.retry===true),202);
 }catch(error){return cloudError(error);}
}
export async function DELETE(request:Request){
 try{
  const user=await cloudUser(request);
  if(!isAtlasOwner(user,(env as unknown as {ATLAS_OWNER_USER_ID?:string}).ATLAS_OWNER_USER_ID))return cloudJson({error:'Solo la cuenta propietaria puede detener contrastes.'},403);
  const id=new URL(request.url).searchParams.get('run');
  if(!id)throw new CloudQueueError('Expediente no encontrado.',404);
  const dossier=await researchDossier(id);if(!dossier)throw new CloudQueueError('Expediente no encontrado.',404);
  const service=queue(),state=await researchContrast(dossier,user.userId,service);
  if(!state?.jobId||!['queued','running'].includes(state.status))throw new CloudQueueError('No hay un contraste activo.',409);
  return cloudJson(await service.cancel(user.userId,state.jobId));
 }catch(error){return cloudError(error);}
}
