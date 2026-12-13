'use client';

import {useEffect,useId,useRef,useState} from 'react';
import {ERAS_BUILDERS,erasJobRequest,type ErasBuilder,type ErasTeamReport as Report} from '@/lib/studio/eras-job';
import {ERAS_EPOCHS,type ErasEpochId} from '@/lib/studio/eras-epochs';
import ErasTeamReport from './eras-team-report';
import styles from './eras-demo.module.css';

type Job={id:string;status:string;stage?:string;error?:string;result?:{creative?:{projectId:string;plan?:{variant?:string};team?:Report}}};
const terminal=new Set(['completed','failed','cancelled']);
const stages:Record<string,string>={queued:'Esperando al PC',design:'Bruna · propuesta de diseño con Qwen',architect:'Puesto creativo · plan con Qwen',repair:'Corrigiendo el plan',critic:'Ada · crítica con Qwen',revision:'Revisando el diseño',completed:'Trabajo terminado'};

export default function ErasAssignment({ready,signInPath}:{ready:boolean;signInPath:string}){
 const [idea,setIdea]=useState(''),[resident,setResident]=useState<ErasBuilder>('games-desk'),[job,setJob]=useState<Job|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [epochId,setEpochId]=useState<ErasEpochId|''>('');
 const ideaId=useId(),builderId=useId(),epochInputId=useId(),alive=useRef(true),inFlight=useRef(false),generation=useRef(0),retry=useRef<{key:string;requestId:string}|null>(null);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{
  if(!job||terminal.has(job.status)||busy)return;
  const controller=new AbortController(),ticket=++generation.current,jobId=job.id;let timer:ReturnType<typeof setTimeout>;
  async function poll(){
   try{
    const response=await fetch('/api/cloud/jobs/'+encodeURIComponent(jobId),{cache:'no-store',signal:controller.signal});
    const value=await response.json() as Job;
    if(!response.ok)throw Error(value.error||'No se pudo consultar el encargo.');
    if(!alive.current||controller.signal.aborted||ticket!==generation.current)return;
    setJob(value);setError('');
    if(value.status==='completed'&&!value.result?.creative?.projectId)setError('El trabajo terminó sin devolver un proyecto.');
    if(!terminal.has(value.status))timer=setTimeout(poll,1800);
   }catch(problem){
    if(!alive.current||controller.signal.aborted||ticket!==generation.current)return;
    setError(problem instanceof Error?problem.message:'No se pudo consultar el encargo.');
    timer=setTimeout(poll,5000);
   }
  }
  timer=setTimeout(poll,800);
  return()=>{controller.abort();clearTimeout(timer);};
 },[job?.id,job?.status,busy]);
 async function start(){
  if(!ready||inFlight.current||busy||job&&!terminal.has(job.status))return;
  inFlight.current=true;setBusy(true);setError('');
  try{
   const key=JSON.stringify([idea.trim(),resident,epochId]),requestId=retry.current?.key===key?retry.current.requestId:crypto.randomUUID();
   retry.current={key,requestId};
   const payload=erasJobRequest(idea,resident,requestId,epochId||undefined);
   const response=await fetch('/api/cloud/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
   const value=await response.json() as {jobId?:string;status?:string;error?:string};
   if(!response.ok||!value.jobId||!value.status)throw Error(value.error||'No se pudo enviar el encargo.');
   retry.current=null;
   if(alive.current)setJob({id:value.jobId,status:terminal.has(value.status)?'checking':value.status});
  }catch(problem){if(alive.current)setError(problem instanceof Error?problem.message:'No se pudo enviar el encargo.');}
  finally{inFlight.current=false;if(alive.current)setBusy(false);}
 }
 async function cancel(){
  if(!job||inFlight.current)return;
  inFlight.current=true;generation.current++;setBusy(true);setError('');
  try{
   const response=await fetch('/api/cloud/jobs/'+encodeURIComponent(job.id),{method:'DELETE'});
   const value=await response.json() as Job;
   if(!response.ok)throw Error(value.error||'No se pudo cancelar el encargo.');
   if(alive.current)setJob(value);
  }catch(problem){if(alive.current)setError(problem instanceof Error?problem.message:'No se pudo cancelar el encargo.');}
  finally{inFlight.current=false;if(alive.current)setBusy(false);}
 }
 const running=!!job&&!terminal.has(job.status);
 const epoch=ERAS_EPOCHS.find(item=>item.id===epochId);
 return <section className={styles.assignment} aria-label="Encargar un mundo ERAS">
  <h3>Encargar un mundo a un puesto</h3>
  <p>Bruna propone la forma; el puesto creativo prepara el plan; Ada lo critica y Atlas comprueba su geometría. Las tres propuestas usan el mismo Qwen, no son agentes independientes. Bruna aún no tiene avatar en la casa.</p>
  <p>Al enviar se guarda el encargo en la nube y se envía al PC con las observaciones del puesto y tus recuerdos guardados para él. El resultado se guarda en tus proyectos. Cerrar el oráculo no cancela el trabajo.</p>
  {!ready&&<p><a href={signInPath} target="_top">Inicia sesión para encargar un mundo</a>.</p>}
  <label htmlFor={builderId}>Puesto encargado</label>
  <select id={builderId} value={resident} disabled={busy||running} onChange={event=>{const builder=ERAS_BUILDERS.find(item=>item.id===event.target.value);if(builder)setResident(builder.id);}}>{ERAS_BUILDERS.map(builder=><option key={builder.id} value={builder.id}>{builder.name}</option>)}</select>
  <label htmlFor={epochInputId}>Referencia temporal opcional</label>
  <select id={epochInputId} value={epochId} disabled={busy||running} onChange={event=>{const selected=ERAS_EPOCHS.find(item=>item.id===event.target.value);setEpochId(selected?.id||'');}}><option value="">Sin referencia seleccionada</option>{ERAS_EPOCHS.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select>
  {epoch&&<p>{epoch.time}. {epoch.context} <a href={epoch.url} target="_blank" rel="noopener noreferrer">{epoch.source}</a>. La referencia se envía al equipo; no se consulta automáticamente ni verifica el resultado, que sigue siendo simbólico.</p>}
  <label htmlFor={ideaId}>Qué quieres crear</label>
  <textarea id={ideaId} maxLength={3000} value={idea} disabled={busy||running} onChange={event=>setIdea(event.target.value)} rows={3}/>
  <div className={styles.actions}><button type="button" disabled={!ready||busy||running||!idea.trim()} onClick={()=>void start()}>Enviar encargo a Qwen</button>{running&&<button type="button" disabled={busy} onClick={()=>void cancel()}>Cancelar encargo</button>}</div>
  {job&&<p role="status">{stages[job.stage||job.status]||({checking:'Consultando el trabajo',running:'Trabajo en curso',failed:'El trabajo falló',cancelled:'Encargo cancelado'}[job.status]||job.status)}{job.status==='completed'&&job.result?.creative?.plan?.variant!=='eras'?' · El plan no eligió el escenario ERAS; revísalo antes de usarlo.':''}</p>}
  {job?.status==='completed'&&job.result?.creative?.projectId&&<p><a href={'/taller/?project='+encodeURIComponent(job.result.creative.projectId)} target="_top">Abrir proyecto guardado en el taller</a></p>}
  {job?.status==='completed'&&job.result?.creative?.team&&<ErasTeamReport report={job.result.creative.team}/>}
  {job?.status==='failed'&&job.error&&<p role="alert">{job.error}</p>}
  {error&&<p role="alert">{error}</p>}
 </section>;
}
