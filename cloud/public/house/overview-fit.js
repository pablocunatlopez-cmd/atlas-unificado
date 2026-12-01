import {ROOMS} from './layout.js';

const TARGET=[0,.3,-3.6];
const MARGIN=.95;
const BOUNDS=[...ROOMS.map(room=>room.bounds),[-12,8,12,12.8]];

export function houseOverviewDistance(aspect,angle,elevation,fov=46){
 if(!Number.isFinite(aspect)||aspect<=0||!Number.isFinite(angle)||!Number.isFinite(elevation)||!Number.isFinite(fov)||fov<=0||fov>=180)return 42;
 const tanVertical=Math.tan(fov*Math.PI/360);
 const sin=Math.sin(angle),cos=Math.cos(angle),rise=Math.sin(elevation),level=Math.cos(elevation);
 let distance=42;
 for(const [left,top,right,bottom] of BOUNDS)for(const x of [left,right])for(const y of [-.5,3.3])for(const z of [top,bottom]){
  const dx=x-TARGET[0],dy=y-TARGET[1],dz=z-TARGET[2];
  const depth=dx*sin*level+dy*rise+dz*cos*level;
  const horizontal=dx*cos-dz*sin;
  const vertical=-dx*sin*rise+dy*level-dz*cos*rise;
  distance=Math.max(distance,depth+Math.abs(horizontal)/(tanVertical*aspect*MARGIN),depth+Math.abs(vertical)/(tanVertical*MARGIN));
 }
 return distance;
}
