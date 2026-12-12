import {env} from 'cloudflare:workers';
import {cloudError,cloudJson,queue} from '@/lib/cloud/http';
import {serviceTokenAuthorized} from '@/lib/cloud/owner-auth.mjs';
export const dynamic='force-dynamic';
export async function POST(request:Request){
 const token=(env as unknown as {ATLAS_RETENTION_TOKEN?:string}).ATLAS_RETENTION_TOKEN;
 if(request.headers.has('origin')||request.headers.has('sec-fetch-site')||!await serviceTokenAuthorized(request.headers.get('authorization'),token))return cloudJson({error:'Limpieza no autorizada.'},403);
 try{return cloudJson(await queue().expireConversations());}catch(error){return cloudError(error);}
}
