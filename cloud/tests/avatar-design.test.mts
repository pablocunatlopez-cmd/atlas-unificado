import test from 'node:test';
import assert from 'node:assert/strict';
import {avatarSketch,avatarToGltf,DEFAULT_AVATAR_DESIGN,parseAvatarDesign} from '../lib/studio/avatar-design.ts';
import {LIA_IDENTITY} from '../public/house/lia-identity.js';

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

test('the exported glTF has named components, metre dimensions and no scene floor',()=>{
 const design=parseAvatarDesign(DEFAULT_AVATAR_DESIGN),gltf=avatarToGltf(design);
 assert.deepEqual(gltf.nodes.map(node=>node.name),['Cabeza','Torso','Brazo izquierdo','Brazo derecho','Pierna izquierda','Pierna derecha']);
 assert.equal(gltf.scenes[0].nodes.length,6);
 assert.equal(gltf.asset.version,'2.0');
 assert.equal(Buffer.from(gltf.buffers[0].uri.split(',')[1],'base64').length,gltf.buffers[0].byteLength);
 const yMin=Math.min(...gltf.nodes.map(node=>node.translation[1]-node.scale[1]));
 const yMax=Math.max(...gltf.nodes.map(node=>node.translation[1]+node.scale[1]));
 assert.ok(Math.abs(yMin)<1e-12);
 assert.ok(Math.abs(yMax-design.parameters.heightMm/1000)<1e-12);
 for(const node of gltf.nodes)assert.ok(Math.abs(node.scale[2]*2-design.parameters.depthMm/1000)<1e-12);
 assert.deepEqual(gltf.extras.parameters,design.parameters);
 assert.deepEqual(gltf.extras.identity.vertices,LIA_IDENTITY.vertices.map(({id,component,domain,meaning})=>({id,component,domain,meaning})));
 assert.equal(gltf.extras.identity.name,LIA_IDENTITY.name);
 assert.match(gltf.extras.identity.spiral,/tangencialmente/);
 assert.match(gltf.extras.identity.spiral,/tiempo es la tangente local/);
 const deeper=avatarToGltf({...design,parameters:{...design.parameters,depthMm:80}});
 assert.ok(deeper.nodes.every(node=>Math.abs(node.scale[2]*2-.08)<1e-12));
});
