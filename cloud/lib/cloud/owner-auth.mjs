export function isAtlasOwner(user,ownerId){
 return typeof ownerId==='string'&&ownerId.length>0&&typeof user?.userId==='string'&&user.userId===ownerId;
}

export async function serviceTokenAuthorized(authorization,expected){
 if(typeof expected!=='string'||!/^[A-Za-z0-9_-]{32,200}$/.test(expected))return false;
 const supplied=/^Bearer ([A-Za-z0-9_-]{32,200})$/.exec(authorization||'')?.[1];
 if(!supplied)return false;
 const encode=new TextEncoder();
 const [left,right]=await Promise.all([crypto.subtle.digest('SHA-256',encode.encode(expected)),crypto.subtle.digest('SHA-256',encode.encode(supplied))]);
 const a=new Uint8Array(left),b=new Uint8Array(right);let difference=0;
 for(let i=0;i<a.length;i++)difference|=a[i]^b[i];
 return difference===0;
}

export function researchActionAllowed(owner,service,input){
 return owner===true||(service===true&&(input?.action==='schedule-linked'||(input?.action==='run'&&input.trigger==='schedule'&&!input.query&&!input.url)));
}

export async function reviewDeliveryAllowed(queue,jobId,ownerId,consent){
 if(typeof ownerId!=='string'||!ownerId||consent!==true)return false;
 try{await queue.getJob(ownerId,jobId);return true;}
 catch(error){if(error?.status===404)return false;throw error;}
}
