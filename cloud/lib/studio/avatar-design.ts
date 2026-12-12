import {z} from 'zod';
import {sceneToGltf} from './gltf.ts';
import {buildScene,parseBrief,type SceneObject} from './scene.ts';
import {LIA_IDENTITY} from '../../public/house/lia-identity.js';

const parametersSchema=z.object({
 heightMm:z.number().finite().min(100).max(500),
 headWidthMm:z.number().finite().min(30).max(180),
 torsoWidthMm:z.number().finite().min(30).max(200),
 depthMm:z.number().finite().min(15).max(100),
}).strict();

export const avatarDesignSchema=z.object({
 format:z.literal('atlas-lia-avatar'),
 version:z.literal(1),
 units:z.literal('mm'),
 parameters:parametersSchema,
}).strict().superRefine(({parameters},context)=>{
 if(parameters.headWidthMm>parameters.heightMm*.4)context.addIssue({code:'custom',path:['parameters','headWidthMm'],message:'El ancho de la cabeza no puede superar el 40 % de la altura.'});
 if(parameters.torsoWidthMm>parameters.heightMm*.45)context.addIssue({code:'custom',path:['parameters','torsoWidthMm'],message:'El ancho del torso no puede superar el 45 % de la altura.'});
});

export type AvatarDesign=z.infer<typeof avatarDesignSchema>;
export type AvatarParameters=AvatarDesign['parameters'];
export const DEFAULT_AVATAR_DESIGN:AvatarDesign={
 format:'atlas-lia-avatar',version:1,units:'mm',
 parameters:{heightMm:240,headWidthMm:75,torsoWidthMm:85,depthMm:40},
};

export function parseAvatarDesign(value:unknown):AvatarDesign{
 const result=avatarDesignSchema.safeParse(value);
 if(!result.success){
  const custom=result.error.issues.find(issue=>issue.code==='custom');
  throw new Error(custom?.message||'Diseño no válido: comprueba el formato, la versión, las unidades y los límites de las medidas.');
 }
 return result.data;
}

export function avatarSketch(design:AvatarDesign){
 const {heightMm:h,headWidthMm:head,torsoWidthMm:torso}=parseAvatarDesign(design).parameters;
 const arm=h*.09,gap=h*.04,bodyTop=head+gap,bodyHeight=h*.3,legTop=bodyTop+bodyHeight,legWidth=torso*.27;
 const extent=Math.max(head/2,torso/2+arm)+h*.08;
 return {
  viewBox:`${-extent} ${-h*.05} ${extent*2} ${h*1.1}`,
  head:{x:-head/2,y:0,width:head,height:head},
  torso:{x:-torso/2,y:bodyTop,width:torso,height:bodyHeight},
  arms:[
   {x:-torso/2-arm,y:bodyTop,width:arm,height:bodyHeight*.85},
   {x:torso/2,y:bodyTop,width:arm,height:bodyHeight*.85},
  ],
  legs:[
   {x:-torso*.35,y:legTop,width:legWidth,height:h-legTop},
   {x:torso*.35-legWidth,y:legTop,width:legWidth,height:h-legTop},
  ],
 };
}

export function avatarToGltf(design:AvatarDesign){
 const parsed=parseAvatarDesign(design),sketch=avatarSketch(parsed);
 const parts=[
  {name:'Cabeza',rect:sketch.head,material:0},
  {name:'Torso',rect:sketch.torso,material:1},
  {name:'Brazo izquierdo',rect:sketch.arms[0],material:2},
  {name:'Brazo derecho',rect:sketch.arms[1],material:2},
  {name:'Pierna izquierda',rect:sketch.legs[0],material:2},
  {name:'Pierna derecha',rect:sketch.legs[1],material:2},
 ];
 const h=parsed.parameters.heightMm,depth=parsed.parameters.depthMm;
 const objects:SceneObject[]=parts.map(({rect,material})=>({
  type:'box',position:[(rect.x+rect.width/2)/1000,(h-rect.y-rect.height/2)/1000,0],
  size:[rect.width/2000,rect.height/2000,depth/2000],material,yaw:0,
 }));
 const scene=buildScene(parseBrief('Avatar Lía','3d',0));
 scene.objects=objects;
 scene.materials=[
  {color:[.82,.64,.45],roughness:.7,metalness:0,emission:0},
  {color:[.30,.55,.44],roughness:.7,metalness:0,emission:0},
  {color:[.48,.68,.59],roughness:.7,metalness:0,emission:0},
 ];
 const gltf=sceneToGltf(scene,{includeFloor:false});
 gltf.nodes.forEach((node,index)=>{node.name=parts[index].name;});
 return {...gltf,extras:{
  format:'atlas-lia-avatar',version:parsed.version,sourceUnits:parsed.units,
  parameters:parsed.parameters,
  identity:{name:LIA_IDENTITY.name,system:LIA_IDENTITY.system,
   vertices:LIA_IDENTITY.vertices.map(({id,component,domain,meaning})=>({id,component,domain,meaning})),
   spiral:'Marco conceptual de comprensión: el tiempo es la tangente local de la espiral; sus ramas nacen tangencialmente y los intervalos entre sucesos representan el tiempo en el modelo.'},
  note:'Prototipo visual de cajas en metros; no es CAD ni una pieza validada para impresión.',
 }};
}
