import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cleanupCloud} from '../scripts/cleanup-cloud.mjs';
const site='https://atlas.example/',token='a'.repeat(32);

test('daily cleanup uses bounded authenticated pages without redirects',async()=>{
 const calls=[],results=[{scanned:50,deleted:49},{scanned:2,deleted:2}];
 const result=await cleanupCloud({site,token,sitesToken:'site-token',request:async(url,options)=>{calls.push({url,options});return Response.json(results.shift());}});
 assert.deepEqual(result,{scanned:52,deleted:51});assert.equal(calls.length,2);
 for(const call of calls){assert.equal(call.url,site+'api/cloud/retention');assert.equal(call.options.redirect,'error');assert.equal(call.options.headers.Authorization,'Bearer '+token);assert.equal(call.options.headers['OAI-Sites-Authorization'],'Bearer site-token');}
});
test('cleanup fails visibly on invalid credentials, target, responses or backlog',async()=>{
 for(const address of ['http://atlas.example/','https://u:p@atlas.example/','https://atlas.example/path','not a url'])await assert.rejects(cleanupCloud({site:address,token}));
 await assert.rejects(cleanupCloud({site,token:'short'}));
 for(const response of [new Response('',{status:403}),new Response('not json'),Response.json({scanned:1,deleted:2})])await assert.rejects(cleanupCloud({site,token,request:async()=>response}));
 await assert.rejects(cleanupCloud({site,token,request:async()=>Response.json({scanned:50,deleted:50})}),/pendientes/);
});
