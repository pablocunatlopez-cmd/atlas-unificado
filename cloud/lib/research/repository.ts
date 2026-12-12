import {publicFetch,type Fetcher} from './web.ts';

export type RepositoryRevision=
 |{status:'resolved';repository:string;sha:string;url:string;resolvedAt:string}
 |{status:'unavailable';repository:string;reason:string};

export async function resolveRepositoryRevision(raw:string|undefined,fetcher:Fetcher=fetch):Promise<RepositoryRevision|undefined>{
 if(!raw)return undefined;
 let url:URL;
 try{url=new URL(raw);}catch{return undefined;}
 if(url.protocol!=='https:'||url.hostname!=='github.com'||url.username||url.password||url.port)return undefined;
 const parts=url.pathname.split('/').filter(Boolean),owner=parts[0],name=parts[1]?.replace(/\.git$/i,'');
 if(!owner||!name||!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(owner)||!/^[a-z\d_.-]{1,100}$/i.test(name)||name==='.'||name==='..')return undefined;
 const repository=owner+'/'+name,base='https://api.github.com/repos/'+encodeURIComponent(owner)+'/'+encodeURIComponent(name);
 let ref:string;
 if(parts.length===2)ref='';
 else if((parts[2]==='tree'||parts[2]==='blob'||parts[2]==='commit')&&/^[a-f0-9]{40}$/i.test(parts[3]||''))ref=parts[3];
 else return {status:'unavailable',repository,reason:'La URL no identifica un commit completo; usa la raíz del repositorio o una URL con SHA de 40 caracteres.'};
 try{
  if(!ref){
   const metadata=JSON.parse((await publicFetch(base,fetcher)).text) as {full_name?:unknown;default_branch?:unknown};
   if(typeof metadata.full_name!=='string'||metadata.full_name.toLowerCase()!==repository.toLowerCase()||typeof metadata.default_branch!=='string'||!metadata.default_branch||metadata.default_branch.length>255)throw new Error('metadata');
   ref=metadata.default_branch;
  }
  const commit=JSON.parse((await publicFetch(base+'/commits/'+encodeURIComponent(ref),fetcher)).text) as {sha?:unknown};
  if(typeof commit.sha!=='string'||!/^[a-f0-9]{40}$/i.test(commit.sha)||(/^[a-f0-9]{40}$/i.test(ref)&&commit.sha.toLowerCase()!==ref.toLowerCase()))throw new Error('sha');
  const sha=commit.sha.toLowerCase();
  return {status:'resolved',repository,sha,url:'https://github.com/'+encodeURIComponent(owner)+'/'+encodeURIComponent(name)+'/tree/'+sha,resolvedAt:new Date().toISOString()};
 }catch{return {status:'unavailable',repository,reason:'No se pudo resolver el commit mediante la API pública de GitHub.'};}
}
