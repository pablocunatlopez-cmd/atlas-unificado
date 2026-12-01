import {body,cloudError,cloudJson,cloudUser,queue} from '@/lib/cloud/http';
export const dynamic='force-dynamic';
export async function POST(request:Request,context:{params:Promise<{id:string}>}){
 try{
  const user=await cloudUser(request),{id}=await context.params,input=await body(request);
  return cloudJson(await queue().saveConversationMemory(user.userId,id,input));
 }catch(error){return cloudError(error);}
}
export async function DELETE(request:Request,context:{params:Promise<{id:string}>}){
 try{
  const user=await cloudUser(request),{id}=await context.params,input=await body(request);
  return cloudJson(await queue().deleteConversationMemory(user.userId,id,input));
 }catch(error){return cloudError(error);}
}
