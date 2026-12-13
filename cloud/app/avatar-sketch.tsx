'use client';

import {useState,type ChangeEvent} from 'react';
import {avatarSketch,avatarToGltf,DEFAULT_AVATAR_DESIGN,parseAvatarDesign,type AvatarDesign,type AvatarParameters} from '@/lib/studio/avatar-design';
import {LIA_IDENTITY} from '../public/house/lia-identity.js';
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
 function download(kind:'json'|'gltf'){
  if(!design)return;
  try{
   const data=kind==='json'?design:avatarToGltf(design);
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:kind==='json'?'application/json':'model/gltf+json'}));
   const link=document.createElement('a');link.href=url;link.download=kind==='json'?'lia-avatar-v1.json':'lia-avatar.gltf';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
   setMessage(kind==='json'?'Diseño descargado. Guarda el archivo para retomarlo.':'Prototipo glTF descargado. No está validado para fabricación.');
  }catch(error){setMessage(error instanceof Error?error.message:'No se pudo exportar el diseño.');}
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
   <p>Explora proporciones y exporta un prototipo 3D de cajas. El dibujo frontal es esquemático y redondeado; el glTF usa cajas rectas. No es CAD ni una pieza para imprimir.</p></div>
  <details><summary>La espiral y los tres vértices</summary>
   <p>La espiral representa la comprensión: el tiempo es su tangente local, sus ramas nacen tangencialmente y los intervalos entre sucesos forman el tiempo en este modelo conceptual.</p>
   <ul>{LIA_IDENTITY.vertices.map(vertex=><li key={vertex.id}><strong>{vertex.component} · {vertex.domain}:</strong> {vertex.meaning}.</li>)}</ul>
   <p>El glTF incluye este contexto como metadatos; no implementa por sí solo memoria, procesos ni una simulación temporal.</p>
  </details>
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
    <p>La profundidad se aplica al glTF exportado; aquí se muestra la vista frontal.</p>
   </div>
  </div>
  {problem&&<p className={styles.error} role="alert">{problem}</p>}
  <div className={styles.actions}><button type="button" onClick={()=>download('json')} disabled={!design}>Descargar diseño JSON</button><button type="button" onClick={()=>download('gltf')} disabled={!design}>Exportar prototipo glTF</button><label className={styles.upload}>Abrir diseño JSON<input type="file" accept=".json,application/json" onChange={open}/></label></div>
  {message&&<p role="status">{message}</p>}
  <p className={styles.note}>El glTF contiene piezas separadas sin articulaciones ni uniones; no genera STL ni conecta impresoras. El diseño no se guarda automáticamente: descarga el JSON antes de cerrar o abrir otro diseño.</p>
 </section>;
}
