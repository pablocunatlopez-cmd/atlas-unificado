'use client';

import {useEffect,useRef,useState} from 'react';
import styles from './eras-demo.module.css';

export default function ErasDemo(){
 const [preview,setPreview]=useState(''),[error,setError]=useState('');
 const alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 async function open(){
  setError('');
  try{
   const {generateProject}=await import('@/lib/studio/generator');
   const result=generateProject('ERAS: videojuego de exploración de la espiral temporal','game',{seed:17});
   if(alive.current)setPreview(result.code);
  }catch(problem){if(alive.current)setError(problem instanceof Error?problem.message:'No se pudo abrir ERAS.');}
 }
 return <section className={styles.card} aria-labelledby="eras-demo-title">
  <h2 id="eras-demo-title">ERAS · explorador temporal</h2>
  <p>Recorre pasado, presente y un futuro posible. Es un mundo simbólico: no reconstruye hechos ni predice el futuro. Esta demo reproducible no necesita cuenta ni Qwen.</p>
  {!preview?<button type="button" onClick={()=>void open()}>Jugar demo ERAS</button>:<>
   <iframe className={styles.preview} title="Demo ERAS: recorrido temporal simbólico" sandbox="allow-scripts" srcDoc={preview}/>
   <button type="button" onClick={()=>setPreview('')}>Cerrar demo ERAS</button>
  </>}
  {error&&<p role="alert">{error}</p>}
 </section>;
}
