'use client';

import {useState,type ChangeEvent} from 'react';
import {avatarSketch,DEFAULT_AVATAR_DESIGN,parseAvatarDesign,type AvatarDesign,type AvatarParameters} from '@/lib/studio/avatar-design';
import styles from './avatar-sketch.module.css';

const fields:{key:keyof AvatarParameters;label:string;min:number;max:number}[]=[
 {key:'heightMm',label:'Altura total',min:100,max:500},
 {key:'headWidthMm',label:'Ancho de cabeza',min:30,max:180},
 {key:'torsoWidthMm',label:'Ancho de torso',min:30,max:200},
 {key:'depthMm',label:'Profundidad prevista',min:15,max:100},
];
type Draft=Record<keyof AvatarParameters,string>;
const toDraft=(parameters:AvatarParameters):Draft=>({
 heightMm:String(parameters.heightMm),headWidthMm:String(parameters.headWidthMm),
 torsoWidthMm:String(parameters.torsoWidthMm),depthMm:String(parameters.depthMm),
});

export default function AvatarSketch(){
 const [draft,setDraft]=useState<Draft>(()=>toDraft(DEFAULT_AVATAR_DESIGN.parameters));
 const [message,setMessage]=useState('');
 let design:AvatarDesign|null=null,problem='';
 try{
  const values=Object.fromEntries(fields.map(({key})=>[key,draft[key].trim()===''?NaN:Number(draft[key])]));
  design=parseAvatarDesign({...DEFAULT_AVATAR_DESIGN,parameters:values});
 }catch(error){problem=error instanceof Error?error.message:'Diseño no válido.';}
 const sketch=design?avatarSketch(design):null;
 function download(){
  if(!design)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(design,null,2)+'\n'],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='lia-avatar-v1.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  setMessage('Diseño descargado. Guarda el archivo para retomarlo.');
 }
 async function open(event:ChangeEvent<HTMLInputElement>){
  const file=event.target.files?.[0];event.target.value='';
  if(!file)return;
  if(file.size>16384){setMessage('El archivo supera el límite de 16 KB.');return;}
  try{
   const loaded=parseAvatarDesign(JSON.parse(await file.text()) as unknown);
   setDraft(toDraft(loaded.parameters));setMessage('Diseño cargado en este navegador; no se ha enviado al servidor.');
  }catch(error){setMessage(error instanceof SyntaxError?'El archivo no contiene JSON válido.':error instanceof Error?error.message:'No se pudo leer el diseño.');}
 }
 return <section className={styles.card} aria-labelledby="avatar-sketch-title">
  <div><span className={styles.kicker}>LÍA · EXPERIMENTO LOCAL</span><h2 id="avatar-sketch-title">Boceto paramétrico</h2>
   <p>Explora proporciones y guarda un diseño versionado. Es un dibujo 2D, no una pieza CAD ni un modelo para imprimir.</p></div>
  <div className={styles.workspace}>
   <div className={styles.preview}>
    {sketch?<svg viewBox={sketch.viewBox} role="img" aria-label="Boceto frontal esquemático del avatar de Lía">
     <rect {...sketch.head} rx={sketch.head.width*.42} className={styles.head}/>
     <rect {...sketch.torso} rx={sketch.torso.width*.2} className={styles.body}/>
     {sketch.arms.map((part,index)=><rect key={'arm'+index} {...part} rx={part.width/2} className={styles.limb}/>)}
     {sketch.legs.map((part,index)=><rect key={'leg'+index} {...part} rx={part.width/2} className={styles.limb}/>)}
    </svg>:<p>Corrige las medidas para ver el boceto.</p>}
   </div>
   <div className={styles.controls}>
    {fields.map(({key,label,min,max})=><label key={key}>{label} <small>(mm)</small><input type="number" min={min} max={max} step="1" value={draft[key]} onChange={event=>{setDraft(previous=>({...previous,[key]:event.target.value}));setMessage('');}}/></label>)}
    <p>La profundidad se conserva en el diseño; no aparece en esta vista frontal.</p>
   </div>
  </div>
  {problem&&<p className={styles.error} role="alert">{problem}</p>}
  <div className={styles.actions}><button type="button" onClick={download} disabled={!design}>Descargar diseño JSON</button><label className={styles.upload}>Abrir diseño JSON<input type="file" accept=".json,application/json" onChange={open}/></label></div>
  {message&&<p role="status">{message}</p>}
  <p className={styles.note}>No genera STL ni conecta impresoras. No se guarda automáticamente: descarga una copia antes de cerrar o abrir otro diseño.</p>
 </section>;
}
