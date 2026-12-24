import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spiralEvent,spiralRevision} from './atlas-spiral-time.mjs';
import {spiralJournalAppend,spiralJournalImport} from './atlas-spiral-journal.mjs';
test('journal is append-only, ordered, bounded and fingerprinted',()=>{
 const a=spiralEvent({id:'a',time:1,mental:'idea'});
 const b=spiralEvent({id:'b',time:2,physical:'observación'});
 const one=spiralJournalAppend([],a);
 const two=spiralJournalAppend(one.events,b);
 assert.equal(one.events.length,1);
 assert.equal(two.events.length,2);
 assert.equal(two.tangents[0].dt,1);
 assert.notEqual(one.sha256,two.sha256);
 assert.equal(spiralJournalImport(two.events).events.length,2);
 assert.throws(()=>spiralJournalAppend(two.events,a));
 assert.throws(()=>spiralJournalAppend(two.events,spiralEvent({id:'c',time:3}),{maxEvents:2}));
});
test('untrusted journal imports reject malformed and duplicate records',()=>{
 assert.throws(()=>spiralJournalImport([{id:'x',time:1,vertices:null}]));
 const a=spiralEvent({id:'a',time:1});
 assert.throws(()=>spiralJournalImport([a,a]));
});

test('revision links cannot point to missing or future events',()=>{
 const a=spiralEvent({id:'a',time:1,revisionOf:'missing'});
 assert.throws(()=>spiralJournalImport([a]));
 const first=spiralEvent({id:'first',time:1});
 const second=spiralEvent({id:'second',time:2,revisionOf:'first'});
 assert.equal(spiralJournalImport([first,second]).events.length,2);
});

test('a revision preserves its exact parent and evidence across a journal round trip',()=>{
 const other=spiralEvent({id:'a',time:1,evidence:['A']});
 const parent=spiralEvent({id:' a ',time:2,evidence:['B']});
 const child=spiralRevision(parent,{id:'b',time:3,evidence:['C']});
 assert.equal(child.revisionOf,parent.id);
 const journal=spiralJournalAppend([other,parent],child);
 const {events}=spiralJournalImport(JSON.parse(JSON.stringify(journal.events)));
 const source=events.find(event=>event.id===events[2].revisionOf);
 assert.deepEqual(source.evidence,['B']);
 assert.deepEqual(events[2].evidence,['C']);
 assert.doesNotThrow(()=>spiralJournalAppend([parent],child));
});

test('event IDs and revision references must be nonblank strings of at most 100 characters',()=>{
 const event=spiralEvent({id:'a'.repeat(100),time:1});
 for(const id of ['', '  ', 42, 'a'.repeat(101)]){
  assert.throws(()=>spiralEvent({id,time:1}),TypeError);
  assert.throws(()=>spiralEvent({id:'b',time:2,revisionOf:id}),TypeError);
  assert.throws(()=>spiralJournalAppend([],{...event,id}),TypeError);
 }
 assert.equal(spiralRevision(event,{id:'b',time:2}).revisionOf,event.id);
});

test('journal fingerprint covers predictions and outcomes',()=>{
 const a=spiralEvent({id:'a',time:1,prediction:'A',outcome:'observación'});
 const b=spiralEvent({id:'a',time:1,prediction:'B',outcome:'observación'});
 assert.notEqual(spiralJournalAppend([],a).sha256,spiralJournalAppend([],b).sha256);
});
test('import refuses silently incomplete events and forged verification status',()=>{
 const a=spiralEvent({id:'a',time:1});
 assert.throws(()=>spiralJournalImport([{...a,prediction:undefined}]));
 assert.throws(()=>spiralJournalImport([{...a,status:'verified'}]));
});

test('oversized evidence is rejected instead of truncated',()=>{
 assert.throws(()=>spiralEvent({id:'x',time:1,evidence:['a'.repeat(2001)]}));
});
