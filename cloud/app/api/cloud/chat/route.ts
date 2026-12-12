import {body,cloudError,cloudJson,cloudUser,queue} from '@/lib/cloud/http';
import {creativeRequest} from '@/lib/studio/scene';
import {requestsAtlasReview} from '@/lib/core/atlas-intent.mjs';
import {env} from 'cloudflare:workers';
import {isAtlasOwner} from '@/lib/cloud/owner-auth.mjs';
export const dynamic='force-dynamic';
export async function POST(request:Request){try{const user=await cloudUser(request),input=await body(request);if(input.kind==='research')return cloudJson({error:'Usa el expediente para solicitar un contraste.'},403);if(input.kind===undefined&&typeof input.message==='string'){const mode=creativeRequest(input.message),text=input.message.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(requestsAtlasReview(input.message))input.kind='review';else if(/\b(crea|crear|genera|generar|haz|produce)\b/.test(text)&&/\b(video|clip|pelicula)\b/.test(text))input.kind='video';else if(mode==='3d'||mode==='game')input.kind=mode==='game'?'game':'world';}if(input.kind==='review'&&!isAtlasOwner(user,(env as unknown as {ATLAS_OWNER_USER_ID?:string}).ATLAS_OWNER_USER_ID))return cloudJson({error:'Solo la cuenta propietaria puede solicitar revisiones.'},403);return cloudJson(await queue().enqueue(user.userId,input),202);}catch(error){return cloudError(error);}}
