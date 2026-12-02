'use client';
import {useEffect,useMemo,useState} from 'react';
import {initialLiaPerspective,transitionLiaPerspective,liaPerspectiveLevels} from '../../continuous/lia-perspective-state.mjs';
import LiaAvatar from './lia-avatar';
type Level={depth:number;label:string;focus:string};
type Conversation={id:string;title:string};
type KnowledgeRecord={claim:string;recordId:string;state:string;recordedStatus:string;hasRecordedToolEvidence:boolean;factualAccuracyVerified:boolean;explanation:string};
type TimelineRecord={id:string;jobId:string;claim:string;status:string;time:string|null;priorRecordId:string|null;statusChanged:boolean;comparison:string;factualAccuracyVerified:boolean;changeExplanation:string;newEvidenceReferences:string[];recordedConclusion:string};
type Hypothesis={id:string;claim:string;status:string;origin:string;evidence:Array<{type:string;reference:string;verified:boolean}>;revisionOf:string|null;conclusion:string;factualAccuracyVerified:boolean};
type TransitionJournalRecord={id:string;hypothesisId:string;timestamp:string|null;hash:string;previousHash:string|null;integrityVerifiedInCloud:boolean;transition:{previousStatus:string;nextStatus:string;rule:string;check:{kind:string;outcome:string;reference:string;executed:boolean}}};
type ExecutionEvent={id:string;kind:string;status:string;stage:string|null;updatedAt:string;checks:{answerStored:boolean;modelReported:string|null};verifiedExecution:boolean;hypothesis:null;revision:null;worldContext?:{residentId:string;residentName:string;observations:Array<{referencia:string;fecha:string}>;worldState?:{status:string;observedAt:string|null;processes:Array<{processId:string;state:string;phase:string|null}>;events:Array<{id:string;previousState:string|null;state:string;telemetryAt:string}>};personalMemories?:Array<{category:string;content:string}>};residentAction?:{residentId:string;processId:string;kind:string;jobId:string;outcomeReference:string;status:string;reportedAt:string;outcomeVerified:boolean};audit?:{review:string;reviewAttempted:boolean;citationAuditRecorded:boolean;unknownCitationLabels:string[];factualAccuracyVerified:boolean}|null;hypotheses?:Hypothesis[];transitionJournal?:TransitionJournalRecord[]};
type HistoryEvent={id:string;role:string;summary:string;vertex:string;verified:boolean;provenance:string;time:string|null};
type Perspective={identity:'lia';depth:number;focus:'mental'|'physical'|'god';yaw:number;mode:'spatial'|'static';revision:number};
const MAX_DEPTH=6;
const VERTICES=[
 {name:'Mundo Mental · Atlas',detail:'Hipótesis, recuerdos y simulaciones. No son observaciones verificadas.'},
 {name:'Mundo Físico · Ion',detail:'Sensores y acciones futuras requieren herramientas reales y autorización.'},
 {name:'Dios · Suceso',detail:'Lo inesperado puede motivar una revisión; no es un agente ejecutable.'}
] as const;
export default function LiaInnerWorld(){
 const [perspective,setPerspective]=useState<Perspective>(initialLiaPerspective);
 const [conversations,setConversations]=useState<Conversation[]>([]);
 const [selectedConversation,setSelectedConversation]=useState('');
 const [historySnapshot,setHistorySnapshot]=useState<{conversationId:string;events:HistoryEvent[];executions:ExecutionEvent[];timeline:TimelineRecord[];knowledge:KnowledgeRecord[];error:string}|null>(null);
 const [conversationListError,setConversationListError]=useState('');
 const currentHistory=historySnapshot?.conversationId===selectedConversation?historySnapshot:null;
 const history=currentHistory?.events||[],executions=currentHistory?.executions||[],timeline=currentHistory?.timeline||[],knowledge=currentHistory?.knowledge||[];
 const historyError=currentHistory?.error||conversationListError,historyLoading=!!selectedConversation&&!currentHistory;
 useEffect(()=>{
  let active=true;
  fetch('/api/cloud/conversations',{credentials:'same-origin',cache:'no-store'})
   .then(async response=>{if(!response.ok)throw Error(response.status===401?'Inicia sesión para ver tus conversaciones.':'No se pudo consultar el historial.');return response.json()})
   .then(asyncData=>{const data=asyncData as {conversations?:Conversation[]};if(active){setConversations(Array.isArray(data.conversations)?data.conversations:[]);setConversationListError('');}})
   .catch(error=>{if(active)setConversationListError(error.message);});
  return ()=>{active=false};
 },[]);
 useEffect(()=>{
  if(!selectedConversation)return;
  const conversationId=selectedConversation;
  const controller=new AbortController();
  fetch('/api/lia-world/conversations/'+encodeURIComponent(conversationId),{credentials:'same-origin',cache:'no-store',signal:controller.signal})
   .then(async response=>{if(!response.ok)throw Error('No se pudo recuperar la conversación seleccionada.');return response.json()})
   .then(asyncData=>{const data=asyncData as {events?:HistoryEvent[];executionEvents?:ExecutionEvent[];hypothesisTimeline?:TimelineRecord[];knowledgeState?:KnowledgeRecord[]};setHistorySnapshot({conversationId,events:Array.isArray(data.events)?data.events:[],executions:Array.isArray(data.executionEvents)?data.executionEvents:[],timeline:Array.isArray(data.hypothesisTimeline)?data.hypothesisTimeline:[],knowledge:Array.isArray(data.knowledgeState)?data.knowledgeState:[],error:''})})
   .catch(problem=>{if(!controller.signal.aborted)setHistorySnapshot({conversationId,events:[],executions:[],timeline:[],knowledge:[],error:problem instanceof Error?problem.message:'No se pudo recuperar la conversación seleccionada.'})});
  return ()=>controller.abort();
 },[selectedConversation]);
 const depth=perspective.depth;
 const focus=(['mental','physical','god'] as const).indexOf(perspective.focus as 'mental'|'physical'|'god');
 const yaw=perspective.yaw;
 const immersive=perspective.mode==='spatial';
 const dispatch=(action:{type:string;[key:string]:unknown})=>setPerspective(previous=>transitionLiaPerspective(previous,action));
 const levels=useMemo<Level[]>(()=>liaPerspectiveLevels(perspective).map(level=>({depth:level.depth,label:level.depth===0?'Lía exterior':`Lía interior · nivel ${level.depth}`,focus:VERTICES[focus].name})),[perspective,focus]);
 return <section aria-label="Mundo interior recursivo de Lía" style={{maxWidth:820,margin:'2rem auto',padding:'1.5rem',border:'1px solid #5556',borderRadius:20}}>
  <h1>Lía · Una identidad, múltiples perspectivas</h1>
  <p>El avatar exterior y los niveles interiores son vistas de una única Lía. Esta visualización no ejecuta robots, modelos neuronales ni agentes independientes.</p>
  <div role="group" aria-label="Explorar los vértices" style={{display:'flex',flexWrap:'wrap',gap:8,margin:'1rem 0'}}>
   {VERTICES.map((vertex,i)=><button key={vertex.name} type="button" aria-pressed={focus===i} onClick={()=>dispatch({type:'focus',focus:(['mental','physical','god'] as const)[i]})} style={{padding:'0.6rem',borderRadius:10,border:'1px solid #8888',background:focus===i?'#8c83e633':'transparent',color:'inherit'}}>{vertex.name}</button>)}
  </div>
  <p role="status">{VERTICES[focus].detail}</p>
  <div role="img" aria-label={`Vista espacial de Lía con ${depth+1} representaciones anidadas, foco en ${VERTICES[focus].name}`} style={{height:330,overflow:'hidden',position:'relative',perspective:900,borderRadius:18,background:'radial-gradient(ellipse at 50% 35%,#202b50,#0b0f1d 75%)',color:'#e8eaff'}}>
   <div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',transformStyle:'preserve-3d',transform:immersive?`rotateY(${yaw}deg) rotateX(-9deg)`:'none',transition:'transform 350ms ease'}}>
    {levels.map(level=><div key={level.depth} style={{position:'absolute',width:`${Math.max(90,260-level.depth*34)}px`,height:`${Math.max(90,260-level.depth*34)}px`,border:'2px solid rgba(153,176,255,.8)',borderRadius:20,boxShadow:'0 0 25px #818cf855,inset 0 0 30px #818cf822',transform:immersive?`translateZ(${(depth-level.depth)*35}px) rotateZ(${level.depth*9}deg)`:'none',display:'grid',placeItems:'start center',paddingTop:12,background:'rgba(35,48,88,.08)'}}>
     <span style={{fontSize:12,textShadow:'0 1px 4px #000'}}>{level.label}</span>
    </div>)}
    <div style={{transform:immersive?`translateZ(${depth*35+40}px)`:'none',display:'grid',placeItems:'center',gap:3,textAlign:'center',fontSize:13}}>
     <LiaAvatar size={110} mode={depth===0?'exterior':'interior'} focus={(['mental','physical','god'] as const)[focus]}/><strong>LÍA</strong>
     <span style={{maxWidth:160,fontSize:11}}>{VERTICES[focus].name}</span>
    </div>
   </div>
   {!immersive&&<div style={{position:'absolute',bottom:12,left:12,fontSize:12}}>Vista espacial en pausa</div>}
  </div>
  <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:10}}>
   <button type="button" onClick={()=>dispatch({type:'rotate',degrees:-20})} aria-label="Girar vista a la izquierda">↶ Girar</button>
   <button type="button" onClick={()=>dispatch({type:'rotate',degrees:20})} aria-label="Girar vista a la derecha">Girar ↷</button>
   <button type="button" onClick={()=>dispatch({type:'mode',mode:immersive?'static':'spatial'})} aria-pressed={immersive}>{immersive?'Vista estática':'Vista espacial'}</button>
  </div>
  <div style={{display:'flex',gap:8,marginTop:16,flexWrap:'wrap'}}>
   <button type="button" onClick={()=>dispatch({type:'enter'})} disabled={depth===MAX_DEPTH}>Entrar en la mente</button>
   <button type="button" onClick={()=>dispatch({type:'exit'})} disabled={depth===0}>Volver al exterior</button>
   <button type="button" onClick={()=>dispatch({type:'reset'})}>Restablecer vista</button>
  </div>
  <p aria-live="polite">Profundidad: {depth} de {MAX_DEPTH}. Todos los niveles comparten identidad y foco. El límite evita recursión ilimitada.</p>
  <div style={{marginTop:20,borderTop:'1px solid #8885',paddingTop:16}}>
   <h2>Memoria conversacional real</h2>
   <p>Estos acontecimientos proceden del historial del chat de Atlas, no de una simulación. No representan pensamientos internos ni observaciones físicas verificadas.</p>
   <label htmlFor="lia-history-conversation">Conversación</label>{' '}
   <select id="lia-history-conversation" value={selectedConversation} onChange={event=>setSelectedConversation(event.target.value)}>
    <option value="">Selecciona una conversación</option>
    {conversations.map(conversation=><option key={conversation.id} value={conversation.id}>{conversation.title}</option>)}
   </select>
   {historyLoading&&<p role="status">Cargando historial…</p>}
   {historyError&&<p role="alert">{historyError}</p>}
   {selectedConversation&&!historyLoading&&!historyError&&<div>
    <h3>Memoria, comprobaciones e hipótesis</h3>
    <p>Estos datos proceden exclusivamente de la conversación seleccionada. Recordar una afirmación no demuestra su veracidad.</p>
    {knowledge.length?<ul style={{maxHeight:180,overflowY:'auto'}}>
     {knowledge.map(item=><li key={item.recordId}><strong>{item.state==='check-supported'?'Comprobación respaldada':item.state==='check-refuted'?'Comprobación refutada':'Hipótesis no verificada'}</strong>: {item.claim} <small>· {item.explanation}</small></li>)}
    </ul>:<p>Sin conocimiento auditado registrado para esta conversación.</p>}
    <h3>Comparación de hipótesis registradas</h3>
    <p>Se comparan afirmaciones con texto idéntico entre ejecuciones. Un cambio de estado no demuestra aprendizaje ni validez científica.</p>
    {timeline.length?<ol style={{maxHeight:200,overflowY:'auto',paddingLeft:22}}>
     {timeline.map(item=><li key={item.id} style={{marginBottom:8}}>
      <strong>{item.statusChanged?'Cambio de estado registrado':item.comparison==='same-status'?'Estado repetido':'Primera aparición'} · {item.status}</strong>
      <div>{item.claim}</div>
      <small>Trabajo: {item.jobId} · Anterior: {item.priorRecordId||'ninguno'} · Exactitud: no verificada</small>
      {item.statusChanged&&<div>Motivo observable: {item.newEvidenceReferences.length?'nuevas referencias de evidencia registradas':'no constan referencias nuevas'}; no se puede atribuir causalidad.</div>}
      {item.recordedConclusion&&<div>Conclusión del registro: {item.recordedConclusion}</div>}
     </li>)}
    </ol>:<p>No hay hipótesis comparables registradas.</p>}
    <h3>Ejecuciones registradas</h3>
    <p>Estos estados proceden de trabajos reales de la cola. Una ejecución completada no demuestra que su respuesta sea correcta. Las hipótesis y revisiones no registradas se muestran como ausentes.</p>
    <ol style={{maxHeight:240,overflowY:'auto',paddingLeft:22}}>
     {executions.map(event=><li key={event.id} style={{marginBottom:10}}>
      <strong>{event.kind} · {event.status}</strong> · {event.updatedAt}
      <div>Etapa: {event.stage||'sin etapa registrada'} · Respuesta almacenada: {event.checks.answerStored?'sí':'no'} · Modelo declarado: {event.checks.modelReported||'desconocido'}</div>
      {event.worldContext&&<details><summary>Observaciones reportadas de {event.worldContext.residentName}</summary><p>Instantánea histórica elegida para este turno; exactitud e interpretación no verificadas.</p><ul>{event.worldContext.observations.map(item=><li key={item.referencia}>{item.referencia} · {item.fecha}</li>)}</ul>{!event.worldContext.observations.length&&<p>No había observaciones válidas registradas.</p>}</details>}
      {event.worldContext?.worldState&&<details><summary>Mundo reportado · {event.worldContext.worldState.status}</summary><p>Fuente: telemetría del coordinador. No equivale a verificación independiente; ausente u obsoleta significa estado desconocido.</p><ul>{event.worldContext.worldState.processes.map(item=><li key={item.processId}>{item.processId}: {item.state}{item.phase?` · ${item.phase}`:''}</li>)}</ul><ul>{event.worldContext.worldState.events.map(item=><li key={item.id}>{item.previousState||'sin estado previo registrado'} → {item.state} · {item.telemetryAt}</li>)}</ul></details>}
      {event.worldContext?.personalMemories?.length?<details><summary>Memorias personales citadas ({event.worldContext.personalMemories.length})</summary><p>Selección privada del usuario; la etiqueta epistemológica no verifica el contenido.</p><ul>{event.worldContext.personalMemories.map(item=><li key={item.category+item.content}>{item.category} · {item.content}</li>)}</ul></details>:null}
      {event.residentAction&&<details><summary>Acción ligada al puesto · {event.residentAction.residentId}</summary><p>Proceso autorizado: {event.residentAction.processId} · herramienta: {event.residentAction.kind} · estado reportado: {event.residentAction.status}.</p><p>Referencia de resultado: {event.residentAction.outcomeReference} · exactitud del resultado: no verificada.</p></details>}
      <small>Hipótesis: {event.hypotheses?.length?'registro explícito disponible':'no registrada'} · Revisión del modelo: {event.audit?.review==='completed'?'segunda pasada registrada':event.audit?.review==='failed'?'intentada y fallida':'no registrada'} · Auditoría de citas: {event.audit?.citationAuditRecorded?'registrada':'no registrada'} · Exactitud factual: no verificada</small>
      {event.transitionJournal?.length?<details><summary>Diario de comprobaciones ({event.transitionJournal.length})</summary>
       {event.transitionJournal.map(record=><div key={record.id} style={{padding:'6px 0'}}>
        <strong>{record.hypothesisId}: {record.transition.previousStatus} → {record.transition.nextStatus}</strong>
        <div>Regla: {record.transition.rule} · Comprobación: {record.transition.check.kind} ({record.transition.check.outcome})</div>
        <small>Referencia: {record.transition.check.reference} · SHA-256: {record.hash.slice(0,16)}… · Integridad en nube: {record.integrityVerifiedInCloud?'cadena comprobada':'no verificada'}</small>
       </div>)}
      </details>:null}
      {event.hypotheses?.map(hypothesis=><div key={hypothesis.id} style={{borderLeft:'2px solid #a89cff',paddingLeft:10,marginTop:8}}>
       <strong>{hypothesis.status} · {hypothesis.id}</strong><div>{hypothesis.claim}</div>
       <small>Origen: {hypothesis.origin} · Revisión de: {hypothesis.revisionOf||'ninguna'} · Evidencias: {hypothesis.evidence.length} · Exactitud: no verificada</small>
       {hypothesis.conclusion&&<div>Conclusión registrada: {hypothesis.conclusion}</div>}
      </div>)}
     </li>)}
    </ol>
    {!executions.length&&<p>No hay ejecuciones registradas en esta conversación.</p>}
   </div>}
   {selectedConversation&&!historyLoading&&!historyError&&<ol style={{maxHeight:260,overflowY:'auto',paddingLeft:22}}>
    {history.map(event=><li key={event.id} style={{marginBottom:12}}><strong>{event.role==='assistant'?'Lía · respuesta':'Usuario · mensaje'}</strong>{' '}<small>· {event.time||'fecha desconocida'} · no verificado</small><div>{event.summary}</div></li>)}
   </ol>}
  </div>
  <p style={{fontSize:13,opacity:.8}}>Prototipo espacial CSS 3D sin WebGL, sin sensores y sin avatar robótico. El historial conversacional se almacena en la nube; la conexión de sensores con Ion sigue pendiente.</p>
 </section>;
}
