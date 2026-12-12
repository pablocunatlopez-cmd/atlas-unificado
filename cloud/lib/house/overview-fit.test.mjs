import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../../public/house/vendor/three.module.js';
import {houseOverviewDistance} from '../../public/house/overview-fit.js';
import {ROOMS} from '../../public/house/layout.js';

test('overview keeps the full house within the viewport while orbiting on portrait and landscape screens',()=>{
 for(const aspect of [320/900,390/844,1,1920/1080])for(const angle of [0,.58,Math.PI/2,Math.PI,4.7])for(const elevation of [.4,.68,1.1]){
  const fov=aspect<1?68:46,distance=houseOverviewDistance(aspect,angle,elevation,fov);
  const camera=new THREE.PerspectiveCamera(fov,aspect,.08,Math.max(190,distance+80)),target=new THREE.Vector3(0,.3,-3.6);
  camera.position.set(target.x+Math.sin(angle)*Math.cos(elevation)*distance,target.y+Math.sin(elevation)*distance,target.z+Math.cos(angle)*Math.cos(elevation)*distance);
  camera.lookAt(target);camera.updateMatrixWorld();
  for(const [left,top,right,bottom] of [...ROOMS.map(room=>room.bounds),[-12,8,12,12.8]])for(const x of [left,right])for(const y of [-.5,3.3])for(const z of [top,bottom]){
   const point=new THREE.Vector3(x,y,z).project(camera);
   assert.ok(Math.abs(point.x)<=.950001&&Math.abs(point.y)<=.950001,`clipped at aspect ${aspect}, angle ${angle}, elevation ${elevation}`);
   assert.ok(point.z>=-1&&point.z<=1,'house must stay within the camera clipping planes');
  }
 }
});
