'use client';

import {useEffect,useId,useRef,useState} from 'react';
import {ERAS_PROMPT,parseErasSeed} from '@/lib/studio/eras';
import {ERAS_TEAM} from '@/lib/studio/eras-team';
import ErasAssignment from './eras-assignment';
import ErasPhysics from './eras-physics';
import styles from './eras-demo.module.css';

export default function ErasDemo({onVisitResident,assignment}:{onVisitResident?:(id:string)=>void;assignment?:{ready:boolean;signInPath:string}}={}){
 const [preview,setPreview]=useState(''),[error,setError]=useState(''),[seed,setSeed]=useState('17'),[activeSeed,setActiveSeed]=useState<number|null>(null);
 const seedId=useId();
 const alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 async function open(){
  setError('');
  try{
   const value=parseErasSeed(seed);
   const {generateProject}=await import('@/lib/studio/generator');
   const result=generateProject(ERAS_PROMPT,'game',{seed:value});
   if(alive.current){setActiveSeed(value);setPreview(result.code);}
  }catch(problem){if(alive.current)setError(problem instanceof Error?problem.message:'No se pudo abrir ERAS.');}
 }
 async function exportScene(){
  if(activeSeed===null)return;
  setError('');
  try{
   const [{parseBrief,buildScene},{sceneToGltf}]=await Promise.all([import('@/lib/studio/scene'),import('@/lib/studio/gltf')]);
   const scene=buildScene(parseBrief(ERAS_PROMPT,'game',activeSeed));
   if(!alive.current)return;
   const url=URL.createObjectURL(new Blob([JSON.stringify(sceneToGltf(scene))],{type:'model/gltf+json'}));
   const link=document.createElement('a');link.href=url;link.download=`eras-${activeSeed}.gltf`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(problem){if(alive.current)setError(problem instanceof Error?problem.message:'No se pudo exportar la escena.');}
 }
 return <section className={styles.card} aria-labelledby="eras-demo-title">
  <h2 id="eras-demo-title">Oráculo ERAS · explorador temporal</h2>
  <p>Recorre pasado, presente y un futuro posible. Son escenarios simbólicos: no reconstruyen hechos ni predicen el futuro. No necesitan cuenta ni Qwen.</p>
  {!preview&&<><label htmlFor={seedId}>Semilla del mundo</label><input id={seedId} inputMode="numeric" value={seed} onChange={event=>setSeed(event.target.value)} maxLength={10}/><p>La misma semilla reproduce el escenario. Las variantes son geométricas y no se guardan automáticamente.</p></>}
  {!preview?<button type="button" onClick={()=>void open()}>Jugar demo ERAS</button>:<>
   <p>Mundo {activeSeed} · la cámara representa tu recorrido. Salta con Espacio o con el botón: el salto usa gravedad terrestre y contacto con el suelo plano, sin simular colisiones verticales con objetos.</p>
   <iframe className={styles.preview} title="Demo ERAS: recorrido temporal simbólico" sandbox="allow-scripts" srcDoc={preview}/>
   <div className={styles.actions}><button type="button" onClick={()=>setPreview('')}>Elegir otro mundo</button><button type="button" onClick={()=>void exportScene()}>Descargar escena para Blender (.gltf)</button></div>
   <p>El glTF contiene la geometría, no los controles ni la lógica del juego. Importar los cambios a Atlas todavía no está disponible.</p>
  </>}
  {error&&<p role="alert">{error}</p>}
  <ErasPhysics/>
  <details className={styles.team}>
   <summary>Equipo y funciones de ERAS</summary>
   <p>Los puestos existentes reflejan procesos compartidos, no trabajadores independientes. En un encargo, Bruna propone un concepto, Talo o Zuri preparan el plan y Ada lo critica con el mismo Qwen. Los demás roles aún no participan automáticamente.</p>
   <ul>{ERAS_TEAM.map(role=>{const residentId=role.residentId;return <li key={role.id}>
    <strong>{role.name}</strong> <span>· {role.status}</span>
    <p>{role.responsibility} {role.deliverable}</p>
    {residentId&&onVisitResident&&<button type="button" aria-label={`Visitar puesto de ${role.name} en la casa`} onClick={()=>onVisitResident(residentId)}>Visitar puesto en la casa</button>}
   </li>;})}</ul>
   <p>Blender, WebGL y posibles tecnologías futuras son herramientas para crear, no personajes. No hay control de Blender ni renderer Vulkan integrado.</p>
  </details>
  {assignment&&<ErasAssignment {...assignment}/>}
 </section>;
}
