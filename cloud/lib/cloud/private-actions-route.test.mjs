import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';
import {z} from 'zod';
import * as ownerAuth from './owner-auth.mjs';
import {CloudQueueError} from './queue.mjs';

function route(path,modules){
 const filename=fileURLToPath(new URL(path,import.meta.url));
 const source=ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,exports={};
 vm.runInNewContext(source,{exports,require(name){if(name in modules)return modules[name];throw Error('Unexpected import: '+name);},Response,Request,URL,JSON},{filename});
 return exports;
}
const json=(value,status=200)=>Response.json(value,{status});
const post=(path,input,headers={})=>new Request('https://atlas.test'+path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(input)});

test('research route requires owner or separate scoped service credentials',async()=>{
 const state={user:null,owner:'owner',token:'r'.repeat(32),calls:[]};
 const server=Object.fromEntries(['configureResearch','rollbackResearch','runResearch','linkResearchSchedule'].map(name=>[name,async()=>{state.calls.push(name);return {ok:true};}]));
 const api=route('../../app/api/autonomy/route.ts',{
  zod:{z},'@/app/chatgpt-auth':{getChatGPTUser:async()=>state.user},'@/lib/server-state':{allowedOrigin:request=>request.headers.get('origin')==='https://atlas.test',privateHeaders:{}},
  '@/lib/research/server':{...server,researchPayload:async()=>({ok:true}),researchDossier:async id=>id==='present'?{run:{id},sources:[],missingSources:0}:null},'@/lib/research/topics':{TOPICS:[]},'@/lib/research/web':{PUBLIC_HOSTS:[]},
  '@/lib/cloud/http':{queue:()=>({})},'@/lib/research/contrast':{researchContrast:async()=>null},
  'cloudflare:workers':{env:{get ATLAS_OWNER_USER_ID(){return state.owner;},ATLAS_RESEARCH_SERVICE_TOKEN:state.token}},'@/lib/cloud/owner-auth.mjs':ownerAuth,
 });
 assert.equal((await api.GET(new Request('https://atlas.test/api/autonomy'))).status,403);
 state.user={userId:'visitor'};assert.equal((await api.POST(post('/api/autonomy',{action:'configure',enabled:true,revision:0},{origin:'https://atlas.test'}))).status,403);
 state.user={userId:'owner'};assert.equal((await api.POST(post('/api/autonomy',{action:'configure',enabled:true,revision:0}))).status,403);
 assert.equal((await api.GET(new Request('https://atlas.test/api/autonomy?run=present'))).status,200);
 assert.equal((await api.GET(new Request('https://atlas.test/api/autonomy?run=missing'))).status,404);
 assert.equal((await api.POST(post('/api/autonomy',{action:'configure',enabled:true,revision:0},{origin:'https://atlas.test'}))).status,200);
 state.user=null;const auth={authorization:'Bearer '+state.token};
 assert.equal((await api.GET(new Request('https://atlas.test/api/autonomy?run=present',{headers:auth}))).status,403);
 assert.equal((await api.POST(post('/api/autonomy',{action:'configure',enabled:true,revision:0},auth))).status,403);
 assert.equal((await api.POST(post('/api/autonomy',{action:'run',trigger:'schedule',requestId:'scheduled:one'},auth))).status,200);
 assert.deepEqual(state.calls,['configureResearch','runResearch']);
 state.owner=undefined;state.user={userId:'owner'};assert.equal((await api.GET(new Request('https://atlas.test/api/autonomy'))).status,403);
});

test('only the configured owner may submit a same-origin live-work heartbeat',async()=>{
 const state={user:null,owner:'owner',beats:[]};
 const api=route('../../app/api/cloud/session-heartbeat/route.ts',{
  'next/server':{NextResponse:{json:(value,options)=>Response.json(value,options)}},
  '../../../../lib/session-heartbeat':{SESSION_HEARTBEAT_VERSION:1,parseSessionHeartbeat:value=>value,heartbeatAllowsWork:()=>true},
  '../../../../lib/session-heartbeat-store':{listRecentHeartbeats:()=>[],rememberHeartbeat:beat=>state.beats.push(beat)},
  '../../../../lib/live-cycle-flag':{liveCycleNote:()=>'',readLiveCycleFlag:()=>false},
  '../../../chatgpt-auth':{getChatGPTUser:async()=>state.user},'../../../../lib/server-state':{allowedOrigin:request=>request.headers.get('origin')==='https://atlas.test'},
  '../../../../lib/cloud/owner-auth.mjs':ownerAuth,'cloudflare:workers':{env:{get ATLAS_OWNER_USER_ID(){return state.owner;}}},
 });
 const request=()=>post('/api/cloud/session-heartbeat',{sessionId:'session'},{origin:'https://atlas.test'});
 assert.equal((await api.POST(request())).status,403);state.user={userId:'visitor'};assert.equal((await api.POST(request())).status,403);
 state.user={userId:'owner'};assert.equal((await api.POST(post('/api/cloud/session-heartbeat',{}))).status,403);
 assert.equal((await api.POST(request())).status,200);assert.equal(state.beats.length,1);
 state.owner=undefined;assert.equal((await api.POST(request())).status,403);
});

test('bridge route refuses old non-owner review jobs or missing consent before delivery',async()=>{
 const state={owner:'owner',jobOwner:'owner',live:true,beats:[{allowsWork:true}],failed:0};
 const job={id:'job-review',leaseToken:'lease',kind:'review'};
 const service={claim:async()=>({job}),getJob:async user=>{if(user!==state.jobOwner)throw new CloudQueueError('No encontrado',404);return {};},fail:async()=>{state.failed++;}};
 const api=route('../../app/api/cloud/bridge/route.ts',{
  '@/lib/cloud/http':{body:async request=>request.json(),bridgeAuthorized:async()=>{},cloudError:error=>json({error:error.message},error.status||503),cloudJson:json,queue:()=>service},
  '@/lib/cloud/queue.mjs':{CloudQueueError},'cloudflare:workers':{env:{get ATLAS_OWNER_USER_ID(){return state.owner;}}},
  '@/lib/live-cycle-flag':{readLiveCycleFlag:()=>state.live},'@/lib/session-heartbeat-store':{listRecentHeartbeats:()=>state.beats},
  '@/lib/cloud/owner-auth.mjs':ownerAuth,
 });
 const claim=()=>post('/api/cloud/bridge',{action:'claim'});
 assert.equal((await (await api.POST(claim())).json()).job.id,job.id);
 state.jobOwner='visitor';assert.equal((await (await api.POST(claim())).json()).job,null);
 state.jobOwner='owner';state.beats=[];assert.equal((await (await api.POST(claim())).json()).job,null);
 state.beats=[{allowsWork:true}];state.live=false;assert.equal((await (await api.POST(claim())).json()).job,null);
 state.live=true;state.owner=undefined;assert.equal((await (await api.POST(claim())).json()).job,null);assert.equal(state.failed,4);
});

test('only the owner can enqueue explicit or inferred review requests',async()=>{
  const state={user:'visitor',owner:'owner',enqueued:0};
  const api=route('../../app/api/cloud/chat/route.ts',{
   '@/lib/cloud/http':{cloudUser:async()=>({userId:state.user}),body:async request=>request.json(),cloudJson:json,cloudError:error=>json({error:error.message},503),queue:()=>({enqueue:async()=>{state.enqueued++;return {jobId:'job'};}})},
   '@/lib/studio/scene':{creativeRequest:()=>null},'@/lib/core/atlas-intent.mjs':{requestsAtlasReview:text=>text==='Mejórate'},
   'cloudflare:workers':{env:{get ATLAS_OWNER_USER_ID(){return state.owner;}}},'@/lib/cloud/owner-auth.mjs':ownerAuth,
  });
  assert.equal((await api.POST(post('/api/cloud/chat',{message:'Hola',kind:'review'}))).status,403);
  assert.equal((await api.POST(post('/api/cloud/chat',{message:'Hola',kind:'research'}))).status,403);
  assert.equal((await api.POST(post('/api/cloud/chat',{message:'Mejórate'}))).status,403);
  assert.equal((await api.POST(post('/api/cloud/chat',{message:'Hola'}))).status,202);
  state.user='owner';assert.equal((await api.POST(post('/api/cloud/chat',{message:'Mejórate'}))).status,202);
  state.owner=undefined;assert.equal((await api.POST(post('/api/cloud/chat',{message:'Hola',kind:'review'}))).status,403);
  assert.equal(state.enqueued,2);
});

test('contrast creation and cancellation require the owner and same-origin session',async()=>{
 const state={user:null,owner:'owner',started:0,cancelled:0},service={cancel:async()=>{state.cancelled++;return {status:'cancelled'};}};
 const api=route('../../app/api/autonomy/contrast/route.ts',{
  'cloudflare:workers':{env:{get ATLAS_OWNER_USER_ID(){return state.owner;},DB:{}}},
  '@/lib/cloud/http':{cloudUser:async request=>{if(request.headers.get('origin')!=='https://atlas.test')throw new CloudQueueError('Origen no autorizado',403);if(!state.user)throw new CloudQueueError('Sin sesión',401);return {userId:state.user};},body:async request=>request.json(),cloudJson:json,cloudError:error=>json({error:error.message},error.status||503),queue:()=>service},
  '@/lib/cloud/queue.mjs':{CloudQueueError},'@/lib/cloud/owner-auth.mjs':ownerAuth,
  '@/lib/research/server':{researchDossier:async id=>id==='run'?{run:{id},sources:[],missingSources:0}:null},
  '@/lib/research/contrast':{researchContrast:async()=>({status:'queued',jobId:'job'}),startResearchContrast:async()=>{state.started++;return {status:'queued'};}},
 });
 const request=()=>post('/api/autonomy/contrast',{runId:'run'},{origin:'https://atlas.test'});
 assert.equal((await api.POST(request())).status,401);state.user='other';assert.equal((await api.POST(request())).status,403);
 state.user='owner';assert.equal((await api.POST(post('/api/autonomy/contrast',{runId:'run'}))).status,403);
 assert.equal((await api.POST(request())).status,202);
 assert.equal((await api.DELETE(new Request('https://atlas.test/api/autonomy/contrast?run=run',{method:'DELETE',headers:{origin:'https://atlas.test'}}))).status,200);
 state.owner=undefined;assert.equal((await api.POST(request())).status,403);assert.equal(state.started,1);assert.equal(state.cancelled,1);
});

test('conversation deletion is authenticated, same-origin and limited to the caller-owned conversation',async()=>{
 const state={user:null,deletions:[]};
 const api=route('../../app/api/cloud/conversations/[id]/route.ts',{
  '@/lib/cloud/http':{
   cloudUser:async request=>{if(request&&!['https://atlas.test'].includes(request.headers.get('origin')))throw new CloudQueueError('Origen no autorizado.',403);if(!state.user)throw new CloudQueueError('Inicia sesión.',401);return {userId:state.user};},
   cloudJson:json,cloudError:error=>json({error:error.message},error.status||503),
   queue:()=>({deleteConversation:async(user,id)=>{if(user!=='owner'||id!=='conversation-id')throw new CloudQueueError('Conversación no encontrada.',404);state.deletions.push(id);return {deleted:true,conversationId:id};}}),
  },
 });
 const request=(origin='https://atlas.test')=>new Request('https://atlas.test/api/cloud/conversations/conversation-id',{method:'DELETE',headers:{origin}}),context={params:Promise.resolve({id:'conversation-id'})};
 assert.equal((await api.DELETE(request(),context)).status,401);
 state.user='other';assert.equal((await api.DELETE(request(),context)).status,404);assert.equal(state.deletions.length,0);
 state.user='owner';assert.equal((await api.DELETE(request('https://evil.test'),context)).status,403);
 const response=await api.DELETE(request(),context);
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{deleted:true,conversationId:'conversation-id'});
 assert.deepEqual(state.deletions,['conversation-id']);
});

test('retention route only runs with its independent service token outside a browser',async()=>{
  const state={runs:0},token='t'.repeat(32);
  const api=route('../../app/api/cloud/retention/route.ts',{
   'cloudflare:workers':{env:{ATLAS_RETENTION_TOKEN:token}},
   '@/lib/cloud/http':{cloudJson:json,cloudError:error=>json({error:error.message},503),queue:()=>({expireConversations:async()=>{state.runs++;return {scanned:0,deleted:0};}})},
   '@/lib/cloud/owner-auth.mjs':ownerAuth,
  });
  assert.equal((await api.POST(post('/api/cloud/retention',{}))).status,403);
  assert.equal((await api.POST(post('/api/cloud/retention',{}, {authorization:'Bearer '+token,origin:'https://atlas.test'}))).status,403);
  assert.equal((await api.POST(post('/api/cloud/retention',{}, {authorization:'Bearer '+token}))).status,200);
  assert.equal(state.runs,1);
});
