import test from 'node:test';
import assert from 'node:assert/strict';
import {avatarSketch,DEFAULT_AVATAR_DESIGN,parseAvatarDesign} from '../lib/studio/avatar-design.ts';

test('avatar design survives a JSON round trip and reproduces the same sketch',()=>{
 const original=parseAvatarDesign(DEFAULT_AVATAR_DESIGN);
 const restored=parseAvatarDesign(JSON.parse(JSON.stringify(original)));
 assert.deepEqual(restored,original);
 assert.deepEqual(avatarSketch(restored),avatarSketch(original));
 const changed=parseAvatarDesign({...original,parameters:{...original.parameters,heightMm:300}});
 assert.notDeepEqual(avatarSketch(changed),avatarSketch(original));
});

test('rejects unknown formats, versions, units, invalid dimensions and inconsistent proportions',()=>{
 const base=DEFAULT_AVATAR_DESIGN;
 for(const candidate of [
  {...base,format:'other'}, {...base,version:2}, {...base,units:'in'},
  {...base,extra:true}, {...base,parameters:{...base.parameters,depthMm:NaN}},
  {...base,parameters:{...base.parameters,heightMm:0}},
  {...base,parameters:{...base.parameters,headWidthMm:100}},
  {...base,parameters:{...base.parameters,torsoWidthMm:120}},
 ])assert.throws(()=>parseAvatarDesign(candidate));
});

test('valid extreme proportions produce finite positive sketch parts',()=>{
 const design=parseAvatarDesign({...DEFAULT_AVATAR_DESIGN,parameters:{heightMm:100,headWidthMm:40,torsoWidthMm:45,depthMm:15}});
 const sketch=avatarSketch(design);
 for(const part of [sketch.head,sketch.torso,...sketch.arms,...sketch.legs]){
  assert.ok(Object.values(part).every(Number.isFinite));
  assert.ok(part.width>0&&part.height>0);
 }
});
