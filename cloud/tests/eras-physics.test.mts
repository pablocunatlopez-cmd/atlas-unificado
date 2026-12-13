import test from 'node:test';
import assert from 'node:assert/strict';
import {cosmologyAtRedshift,earthOrbit,terrainFlight} from '../lib/studio/eras-physics.ts';

test('flat LCDM gives plausible present age and a younger recombination epoch',()=>{
 const present=cosmologyAtRedshift(0),early=cosmologyAtRedshift(1100);
 assert.ok(present.ageGyr>13.7&&present.ageGyr<13.9);
 assert.ok(early.ageGyr>0.00035&&early.ageGyr<0.0004);
 assert.equal(present.scale,1);assert.equal(present.hubbleKmPerSecondPerMpc,67.4);
 assert.ok(early.hubbleKmPerSecondPerMpc>present.hubbleKmPerSecondPerMpc);
 assert.throws(()=>cosmologyAtRedshift(-1));assert.throws(()=>cosmologyAtRedshift(NaN));
});

test('the Sun-Earth two-body integrator returns near its start after a year',()=>{
 const start=earthOrbit(0),quarter=earthOrbit(365.25636/4),year=earthOrbit(365.25636);
 assert.ok(Math.abs(start.speedKmS-29.8)<0.1);
 assert.ok(Math.abs(quarter.xAu)<0.001&&quarter.yAu>0.999);
 assert.ok(Math.hypot(year.xAu-1,year.yAu)<0.001);
 assert.ok(Math.abs(year.distanceAu-1)<0.00001);
 assert.throws(()=>earthOrbit(731));
});

test('flight hits the sloping terrain under gravity and stays above it before impact',()=>{
 for(const slope of [-0.3,0,0.3]){
  const flight=terrainFlight(12,slope),half=flight.sample(flight.impactSeconds/2);
  assert.ok(half.y>half.ground);
  assert.ok(Math.abs(flight.impact.y-flight.impact.ground)<1e-10);
 }
 assert.throws(()=>terrainFlight(-1,0));assert.throws(()=>terrainFlight(1,Infinity));
});
