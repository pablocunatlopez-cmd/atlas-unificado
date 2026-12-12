import {pathToFileURL} from 'node:url';
export async function cleanupCloud({site,token,sitesToken,request=fetch}){
 if(!site||!token||!/^[A-Za-z0-9_-]{32,200}$/.test(token))throw Error('Faltan el origen o la credencial de limpieza.');
 let url;
 try{url=new URL(site);}catch{throw Error('El origen de limpieza no es una URL válida.');}
 if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('El origen de limpieza debe ser HTTPS y no contener rutas ni credenciales.');
 let scanned=0,deleted=0;
 for(let page=0;page<20;page++){
  const response=await request(url.origin+'/api/cloud/retention',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,...(sitesToken?{'OAI-Sites-Authorization':'Bearer '+sitesToken}:{})},signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw Error('La limpieza fue rechazada (HTTP '+response.status+').');
  let result;
  try{result=await response.json();}catch{throw Error('La limpieza devolvió una respuesta inválida.');}
  if(!Number.isInteger(result.scanned)||result.scanned<0||result.scanned>50||!Number.isInteger(result.deleted)||result.deleted<0||result.deleted>result.scanned)throw Error('La limpieza devolvió un resultado inválido.');
  scanned+=result.scanned;deleted+=result.deleted;
  if(result.scanned<50)return {scanned,deleted};
 }
 throw Error('Quedan posibles conversaciones pendientes; repite la limpieza.');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const result=await cleanupCloud({site:process.env.ATLAS_CLOUD_SITE_URL,token:process.env.ATLAS_RETENTION_TOKEN,sitesToken:process.env.ATLAS_SITES_AUTH});
 console.log('Conversaciones revisadas:',result.scanned,'borradas:',result.deleted);
}
