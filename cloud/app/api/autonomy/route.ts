import {z} from 'zod';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {allowedOrigin,privateHeaders} from '@/lib/server-state';
import {researchPayload,researchDossier,configureResearch,rollbackResearch,runResearch,linkResearchSchedule} from '@/lib/research/server';
import {TOPICS} from '@/lib/research/topics';
import {PUBLIC_HOSTS} from '@/lib/research/web';
import {env} from 'cloudflare:workers';
import {isAtlasOwner,serviceTokenAuthorized,researchActionAllowed} from '@/lib/cloud/owner-auth.mjs';
import {queue} from '@/lib/cloud/http';
import {researchContrast} from '@/lib/research/contrast';
export const dynamic='force-dynamic';
const bindings=env as unknown as {ATLAS_OWNER_USER_ID?:string;ATLAS_RESEARCH_SERVICE_TOKEN?:string};
async function authorized(request:Request){
 const user=await getChatGPTUser();
 return {owner:isAtlasOwner(user,bindings.ATLAS_OWNER_USER_ID),service:await serviceTokenAuthorized(request.headers.get('authorization'),bindings.ATLAS_RESEARCH_SERVICE_TOKEN)};
}
export async function GET(request:Request){const user=await getChatGPTUser(),access={owner:isAtlasOwner(user,bindings.ATLAS_OWNER_USER_ID),service:await serviceTokenAuthorized(request.headers.get('authorization'),bindings.ATLAS_RESEARCH_SERVICE_TOKEN)};if(!access.owner&&!access.service)return Response.json({error:'Acceso no autorizado.'},{status:403,headers:privateHeaders});try{const id=new URL(request.url).searchParams.get('run');if(id!==null){if(!access.owner||!user)return Response.json({error:'Solo la cuenta propietaria puede abrir expedientes.'},{status:403,headers:privateHeaders});const dossier=await researchDossier(id);return dossier?Response.json({...dossier,contrast:await researchContrast(dossier,user.userId,queue())},{headers:privateHeaders}):Response.json({error:'Expediente no encontrado.'},{status:404,headers:privateHeaders});}return Response.json({...await researchPayload(),topics:TOPICS,publicHosts:PUBLIC_HOSTS,workflow:{run:'/api/autonomy',method:'POST',body:{action:'run',trigger:'schedule',requestId:'scheduled:<UTC YYYY-MM-DDTHH>'},readback:'GET /api/autonomy; find returned run.id in runs',dataOnly:true}},{headers:privateHeaders});}catch{return Response.json({error:'No se pudo abrir la investigación.'},{status:503,headers:privateHeaders});}}
const schema=z.discriminatedUnion('action',[
 z.object({action:z.literal('run'),query:z.string().trim().min(2).max(500).optional(),url:z.string().max(2000).optional(),trigger:z.enum(['manual','schedule']).default('manual'),requestId:z.string().min(1).max(120)}),
 z.object({action:z.literal('configure'),enabled:z.boolean(),revision:z.number().int().min(0)}),
 z.object({action:z.literal('rollback'),revision:z.number().int().min(0)}),
 z.object({action:z.literal('schedule-linked'),schedule:z.object({id:z.string().min(1).max(120),label:z.string().max(180),timezone:z.literal('Europe/Madrid'),isEnabled:z.boolean()})})
]);
export async function POST(request:Request){
 const access=await authorized(request);
 if(!access.owner&&!access.service)return Response.json({error:'Acceso no autorizado.'},{status:403,headers:privateHeaders});
 if(access.owner&&!access.service&&!allowedOrigin(request))return Response.json({error:'Origen no autorizado.'},{status:403,headers:privateHeaders});
 if(access.service&&(request.headers.has('origin')||request.headers.has('sec-fetch-site')))return Response.json({error:'La credencial de servicio no se usa desde el navegador.'},{status:403,headers:privateHeaders});
 try{
  const raw=await request.text();if(raw.length>5000)return Response.json({error:'La petición supera el límite.'},{status:413,headers:privateHeaders});
  const parsed=schema.safeParse(JSON.parse(raw));if(!parsed.success)return Response.json({error:'Petición no válida.'},{status:400,headers:privateHeaders});const input=parsed.data;
  if(!researchActionAllowed(access.owner,access.service,input))return Response.json({error:'El servicio solo ejecuta la agenda pública guardada.'},{status:403,headers:privateHeaders});
  const payload=input.action==='configure'?await configureResearch(input.enabled,input.revision):input.action==='rollback'?await rollbackResearch(input.revision):input.action==='schedule-linked'?await linkResearchSchedule(input.schedule):await runResearch(input);
  return Response.json(payload,{headers:privateHeaders});
 }catch(e){const code=e instanceof Error?e.message:'';return Response.json({error:code==='BUSY'?'Ya hay una investigación en curso.':code==='CONFLICT'?'El estado cambió durante la operación. Recarga antes de continuar.':'No se completó la investigación; no se ha contado un aprendizaje.'},{status:code==='BUSY'||code==='CONFLICT'?409:503,headers:privateHeaders});}
}
