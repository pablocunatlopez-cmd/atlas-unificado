import {z} from 'zod';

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
