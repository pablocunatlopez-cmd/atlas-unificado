import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isAtlasOwner,serviceTokenAuthorized,researchActionAllowed} from './owner-auth.mjs';

test('owner authorization requires an explicitly configured exact user id',()=>{
 assert.equal(isAtlasOwner({userId:'owner'},'owner'),true);
 for(const [user,owner] of [[null,'owner'],[{userId:'visitor'},'owner'],[{userId:''},''],[{userId:'owner'},undefined]])assert.equal(isAtlasOwner(user,owner),false);
});

test('research service is restricted to the saved schedule and link metadata',()=>{
 assert.equal(researchActionAllowed(true,false,{action:'configure'}),true);
 assert.equal(researchActionAllowed(false,true,{action:'run',trigger:'schedule'}),true);
 assert.equal(researchActionAllowed(false,true,{action:'schedule-linked'}),true);
 for(const input of [{action:'configure'},{action:'rollback'},{action:'run',trigger:'manual'},{action:'run',trigger:'schedule',query:'custom'},{action:'run',trigger:'schedule',url:'https://example.org'}])assert.equal(researchActionAllowed(false,true,input),false);
 assert.equal(researchActionAllowed(false,false,{action:'run',trigger:'schedule'}),false);
});

test('research service authentication fails closed without its separate token',async()=>{
 const token='a'.repeat(32);
 assert.equal(await serviceTokenAuthorized('Bearer '+token,token),true);
 for(const [header,expected] of [['Bearer '+token,undefined],['Bearer '+token,'short'],['Bearer '+'b'.repeat(32),token],['Bearer '+token+'!',token],['',token]])assert.equal(await serviceTokenAuthorized(header,expected),false);
});
