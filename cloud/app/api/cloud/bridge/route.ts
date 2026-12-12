import {body,bridgeAuthorized,cloudError,cloudJson,queue} from '@/lib/cloud/http';
import {CloudQueueError} from '@/lib/cloud/queue.mjs';
import {env} from 'cloudflare:workers';
import {readLiveCycleFlag} from '@/lib/live-cycle-flag';
import {listRecentHeartbeats} from '@/lib/session-heartbeat-store';
import {reviewDeliveryAllowed} from '@/lib/cloud/owner-auth.mjs';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 try{
  await bridgeAuthorized(request);const input=await body(request,80000),service=queue();
  switch(input.action){
   case 'heartbeat':return cloudJson(await service.heartbeat(input));
   case 'claim':{
    const claimed=await service.claim(input);
    const job=claimed.job;
    if(job&&typeof job==='object'&&'kind' in job&&(job.kind==='review'||job.kind==='research')){
     if(!('id' in job)||typeof job.id!=='string'||!('leaseToken' in job)||typeof job.leaseToken!=='string')throw new CloudQueueError('Reserva de revisión inválida.',503);
     const owner=(env as unknown as {ATLAS_OWNER_USER_ID?:string}).ATLAS_OWNER_USER_ID;
     const optedIn=job.kind==='research'||(readLiveCycleFlag(env as unknown as Record<string,unknown>)&&listRecentHeartbeats().some(beat=>beat.allowsWork));
     if(!await reviewDeliveryAllowed(service,job.id,owner,optedIn)){await service.fail({jobId:job.id,leaseToken:job.leaseToken,error:'Revisión no autorizada o sin consentimiento activo del propietario.'});return cloudJson({job:null});}
    }
    return cloudJson(claimed);
   }
   case 'complete':{
    const video=(input.result as {video?:{artifactId?:string}}|undefined)?.video;
    if(video){
     if(!env.BUCKET||video.artifactId!==input.jobId||typeof input.jobId!=='string'||!/^job-[a-f0-9]{64}$/.test(input.jobId))throw new CloudQueueError('El MP4 no se ha guardado correctamente.',409);
     const object=await env.BUCKET.head('videos/'+input.jobId);
     if(!object||object.customMetadata?.leaseToken!==input.leaseToken)throw new CloudQueueError('El MP4 no pertenece a la reserva actual.',409);
    }
    return cloudJson(await service.complete(input));
   }
   case 'fail':return cloudJson(await service.fail(input));
   default:throw new CloudQueueError('Acción del puente no reconocida.');
  }
 }catch(error){return cloudError(error);}
}
