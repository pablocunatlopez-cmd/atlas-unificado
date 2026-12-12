import type {Brief} from '../studio/scene.js';

export class CloudQueueError extends Error {status:number;constructor(message:string,status?:number);}
export const CONVERSATION_RETENTION_MS:number;
export function cloudJobId(userId:string,requestId:string):Promise<string>;
export function createCloudQueue(db:D1Database,options?:{now?:()=>number;uuid?:()=>string;compileCreative?:(prompt:string,mode:'3d'|'game',options:{plan?:Brief['plan']})=>{brief:Brief;code:string};enrichMessages?:(messages:Array<{role:string;content:string}>,options:{kind:string;internet:boolean})=>Promise<Array<{role:string;content:string}>>}):{
 enqueue(userId:string,input:Record<string,unknown>):Promise<{jobId:string;conversationId:string;status:string}>;
 status():Promise<Record<string,unknown>>;
 conversations(userId:string):Promise<Record<string,unknown>>;
 conversation(userId:string,id:string):Promise<{conversation:{id:string;title:string;updatedAt:string};messages:Array<{id:string;role:string;content:string;createdAt:string}>;memories:Array<{messageId:string;residentId:string;category:string;createdAt:string}>;executionEvents:Array<{jobId:string;status:'completed';model?:string;modelName?:string;liaRuntime?:unknown;liaProvenance?:unknown;worldContext?:unknown;residentAction?:unknown}>;pendingJob?:{id:string;status:string}}>;
 deleteConversation(userId:string,id:string):Promise<{deleted:true;conversationId:string}>;
 conversationExecutionEvents(userId:string,id:string):Promise<{events:Array<Record<string,unknown>>}>;
 getJob(userId:string,id:string):Promise<Record<string,unknown>|null>;
 cancel(userId:string,id:string):Promise<Record<string,unknown>|null>;
 heartbeat(input:Record<string,unknown>):Promise<Record<string,unknown>>;
 claim(input:Record<string,unknown>):Promise<Record<string,unknown>>;
 complete(input:Record<string,unknown>):Promise<Record<string,unknown>>;
 fail(input:Record<string,unknown>):Promise<Record<string,unknown>>;
 observeResidentEvents(telemetry:unknown):Promise<{observed:number}>;
 observeResidentWorldEvents(telemetry:unknown):Promise<{observed:number}>;
 residentMemories(residentId:string):Promise<{residentId:string;memories:Array<{id:string;processId:string;state:string;phase:string|null;text:string;at:string;observedAt:string}>;worldState:Record<string,unknown>}>;
 saveConversationMemory(userId:string,conversationId:string,input:Record<string,unknown>):Promise<Record<string,unknown>>;
 deleteConversationMemory(userId:string,conversationId:string,input:Record<string,unknown>):Promise<Record<string,unknown>>;
 savedVideos(userId:string,offset?:number):Promise<{videos:Array<{id:string;createdAt:string;url:string}>;nextOffset:number|null}>;
 hasSavedVideo(userId:string,id:string):Promise<boolean>;
 expireConversations():Promise<{scanned:number;deleted:number}>;
};
