import {cloudError,cloudJson,cloudUser,queue} from '@/lib/cloud/http';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{const user=await cloudUser(),raw=new URL(request.url).searchParams.get('offset');if(raw!==null&&!/^\d{1,7}$/.test(raw))return cloudJson({error:'Página de vídeos no válida.'},400);return cloudJson(await queue().savedVideos(user.userId,raw===null?0:Number(raw)));}catch(error){return cloudError(error);}}
