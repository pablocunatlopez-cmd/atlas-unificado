'use client';

import {useEffect,useState} from 'react';
import Link from 'next/link';
import {LEARNING_CATALOG} from '../lib/core/learning-status.mjs';
import ExperienceCreativePreview,{readCreativePreview,type PublicCreativePreview} from './experience-creative-preview';
import TypedEvidencePanel from './typed-evidence-panel';
import SessionHeartbeatStatus from './session-heartbeat-status';
import styles from './learning-dashboard.module.css';

type ProcessState='idle'|'running'|'passed'|'failed'|'waiting';
type Process={id:string;label:string;state:ProcessState;counters:{observations?:number;trials?:number;accepted?:number;rejected?:number}};
type Provider={installed:boolean;ready:boolean;inferenceVerified:boolean;attempts:number;passed:number;failed:number};
type PublicTool={taskId:string;name:string;cases:8;passed:8;createdAt:string|null};
export type LearningTelemetry={reviewEnabled:boolean;paused:boolean;running:boolean;lastCycleAt:string|null;nextRun:string|null;pendingTask:{taskId:string;name:string;cases:8}|null;tools:PublicTool[];approvedTools:number};
type ExperiencePhase='mind'|'ion'|'constellation'|'logic'|'retain'|'waiting';
type ExperienceReason='completed'|'no_new_evidence'|'no_eligible_goal'|'cancelled'|'callback_failed'|'interrupted'|'cooldown'|'busy';
type EpistemicStatus='within-model'|'unexpected'|'unexplained'|'unassessed';
type ExperienceFocus='programming'|'language'|'3d'|'games'|'video'|'music'|'conversation'|'research'|'reasoning'|'suceso'|'unknown';
export type ExperienceTelemetry={enabled:boolean;paused:boolean;running:boolean;phase:ExperiencePhase;objective:{question:string;kind:'curriculum-repair'|'tool-experiment'|'open-inquiry'|'creative-experiment';focus:ExperienceFocus;taskId:string|null;revision:number}|null;last:{at:string|null;taskId:string|null;focus:ExperienceFocus;executed:boolean;cases:number;passed:number|null;acceptedChange:boolean;reason:ExperienceReason|null;epistemicStatus:EpistemicStatus;unknownsCount:number;noveltyScope:'unresolved'|'new-to-atlas'}|null;creative:PublicCreativePreview|null;experiences:number;learningChanges:number;nextRun:string|null};
export type LearningStatus={online:boolean;modelName:string;lastSeen:string|null;capabilities:{gpuMode:'chat'|'video'|'training';processTelemetry:{at:string|null;processes:Process[];core:{generation:number;attempts:number;accepted:number;rejected:number}|null;agents:{aider:Provider;smolagents:Provider;native:Provider}|null;evolution:{candidatesTrained:number;activeAdapter:false}|null;learning:LearningTelemetry|null;experience:ExperienceTelemetry|null}|null}};
type Snapshot={value:LearningStatus;receivedAt:number};
const POLL_MS=10000,REQUEST_MS=8000,FRESH_MS=75000;
const record=(value:unknown):Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const count=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0?Math.min(value,1000000000):0;
const text=(value:unknown,fallback='')=>typeof value==='string'?value.slice(0,160):fallback;
const date=(value:unknown)=>typeof value==='string'&&Number.isFinite(Date.parse(value))?new Date(value).toISOString():null;
const states=new Set<ProcessState>(['idle','running','passed','failed','waiting']);
const experiencePhases=[{id:'mind',title:'Mente',detail:'Formular el objetivo',mark:'01'},{id:'ion',title:'Ion',detail:'Ejecutar el experimento',mark:'02'},{id:'constellation',title:'Dios · Suceso',detail:'Contrasta lo ocurrido y conserva lo que aún no puede explicar.',mark:'03'},{id:'logic',title:'Lenguaje · lógica',detail:'Confrontar la evidencia',mark:'04'},{id:'retain',title:'Conservar',detail:'Registrar y replantear',mark:'05'}] as const;
const experienceReasons:Record<ExperienceReason,string>={completed:'Experiencia completada',no_new_evidence:'Sin evidencia nueva',no_eligible_goal:'Sin objetivo elegible',cancelled:'Experiencia detenida',callback_failed:'Experimento no completado',interrupted:'Experiencia interrumpida',cooldown:'Espera entre intentos',busy:'Recurso ocupado'};
const epistemicLabels:Record<EpistemicStatus,string>={'within-model':'Dentro del modelo','unexpected':'Resultado inesperado','unexplained':'Aún sin explicación','unassessed':'Sin evaluar'};
const focusLabels:Record<ExperienceFocus,string>={programming:'Programación',language:'Lenguaje','3d':'3D',games:'Videojuegos',video:'Vídeo',music:'Música',conversation:'Conversación',research:'Investigación',reasoning:'Razonamiento',suceso:'Dios / Suceso',unknown:'Pregunta abierta'};
const readFocus=(value:unknown,taskId:string|null):ExperienceFocus=>typeof value==='string'&&Object.hasOwn(focusLabels,value)?value as ExperienceFocus:taskId==='lor-omega-schema'?'language':'programming';
const objectiveTitles:Record<string,string>=Object.fromEntries(Object.entries(LEARNING_CATALOG).map(([id,entry])=>[id,entry.name]));
const providers=[{id:'aider',name:'Aider',mark:'A'},{id:'smolagents',name:'smolagents',mark:'s'},{id:'native',name:'Constructor nativo',mark:'N'}] as const;
const examples:Record<string,string>={
 'lor-omega-schema':'Comprueba la estructura LOR-ΩΣ de este ejemplo sintético: '+JSON.stringify({S:{O:['jardín'],A:{luz:'día'},X:[],R:[],T:[],I:[],C:[],E:'metros',M:[],P:[],F:[],'Σ':[]}}),
 'json-pointer-resolve':'Resuelve este JSON Pointer en el documento sintético: '+JSON.stringify({document:{estudio:{instrumentos:['piano','bajo']}},pointer:'/estudio/instrumentos/1'}),
 'dag-dependency-plan':'Planifica las dependencias de este proyecto de ejemplo: '+JSON.stringify({tasks:[{id:'publicar',dependsOn:['revisar']},{id:'boceto',dependsOn:[]},{id:'revisar',dependsOn:['prototipo']},{id:'prototipo',dependsOn:['boceto']}]}),
 'merge-intervals':'Fusiona estos intervalos de ejemplo: '+JSON.stringify({intervals:[[2,5],[4,9],[12,14]]}),
 'stable-dedupe':'Elimina duplicados conservando orden y tipos: '+JSON.stringify({values:['luna','sol','luna',2,'2',false,false]}),
 'numeric-statistics':'Calcula estadísticas de estos datos sintéticos: '+JSON.stringify({values:[14,7,21,10]}),
 'json-patch-apply':'Aplica este JSON Patch al documento de ejemplo: '+JSON.stringify({document:{project:'Atlas',version:1},patch:[{op:'test',path:'/version',value:1},{op:'replace',path:'/version',value:2}]}),
 'csv-parse':'Analiza este CSV de ejemplo sin convertir los tipos: '+JSON.stringify({text:'nombre;nota\nAtlas;"dos;campos"',delimiter:';'})
};

/** Objectives are canonical labels, never the private hypothesis generated by Qwen. */
export function readExperienceTelemetry(input:unknown):ExperienceTelemetry|null{
 if(input===null||typeof input!=='object'||Array.isArray(input))return null;
 const value=record(input),objective=record(value.objective),last=record(value.last);
 const taskId=typeof objective.taskId==='string'&&Object.hasOwn(objectiveTitles,objective.taskId)?objective.taskId:null;
 const kind=objective.kind==='curriculum-repair'||objective.kind==='tool-experiment'||objective.kind==='open-inquiry'||objective.kind==='creative-experiment'?objective.kind:null;
 const lastTaskId=typeof last.taskId==='string'&&Object.hasOwn(objectiveTitles,last.taskId)?last.taskId:null;
 const focus=readFocus(objective.focus,taskId),lastFocus=readFocus(last.focus,lastTaskId);
 const phase=value.phase==='retained'?'retain':experiencePhases.some(item=>item.id===value.phase)?value.phase as ExperiencePhase:'waiting';
 const enabled=value.enabled===true,paused=value.paused===true;
 const publicObjective:ExperienceTelemetry['objective']=kind==='creative-experiment'?objective.taskId===null&&(focus==='3d'||focus==='games')?{question:focus==='3d'?'Explorar una mejora 3D':'Explorar una mejora de videojuegos',kind,focus,taskId:null,revision:count(objective.revision)}:null:kind==='open-inquiry'?{question:focus==='suceso'?'Observar límites del entendimiento':'Explorar un suceso no explicado',kind,focus,taskId:null,revision:count(objective.revision)}:taskId&&kind?{question:objectiveTitles[taskId],kind,focus,taskId,revision:count(objective.revision)}:null;
 return {enabled,paused,running:enabled&&!paused&&value.running===true,phase,objective:publicObjective,last:lastTaskId||last.taskId===null?{at:date(last.at),taskId:lastTaskId,focus:lastFocus,executed:last.executed===true,cases:count(last.cases),passed:typeof last.passed==='number'&&Number.isSafeInteger(last.passed)&&last.passed>=0?count(last.passed):null,acceptedChange:last.executed===true&&last.acceptedChange===true,reason:typeof last.reason==='string'&&Object.hasOwn(experienceReasons,last.reason)?last.reason as ExperienceReason:null,epistemicStatus:typeof last.epistemicStatus==='string'&&Object.hasOwn(epistemicLabels,last.epistemicStatus)?last.epistemicStatus as EpistemicStatus:'unassessed',unknownsCount:Math.min(4,count(last.unknownsCount)),noveltyScope:last.noveltyScope==='new-to-atlas'?'new-to-atlas':'unresolved'}:null,creative:readCreativePreview(value.creative),experiences:count(value.experiences),learningChanges:count(value.learningChanges),nextRun:date(value.nextRun)};
}

/** Read only the public status contract. Unknown runtime fields never reach the UI. */
export function readLearningStatus(input:unknown):LearningStatus{
 const source=record(input),capabilities=record(source.capabilities),telemetry=record(capabilities.processTelemetry),learning=record(telemetry.learning),core=record(telemetry.core),agents=record(telemetry.agents),evolution=record(telemetry.evolution);
 const provider=(value:unknown):Provider=>{const p=record(value);return {installed:p.installed===true,ready:p.ready===true,inferenceVerified:p.inferenceVerified===true,attempts:count(p.attempts),passed:count(p.passed),failed:count(p.failed)};};
 const processes=(Array.isArray(telemetry.processes)?telemetry.processes:[]).slice(0,12).flatMap(value=>{const p=record(value);if(typeof p.id!=='string'||!states.has(p.state as ProcessState))return [];const c=record(p.counters),counters:Process['counters']={};for(const key of ['observations','trials','accepted','rejected'] as const)if(typeof c[key]==='number'&&Number.isSafeInteger(c[key])&&Number(c[key])>=0)counters[key]=count(c[key]);return [{id:text(p.id),label:text(p.label,'Proceso'),state:p.state as ProcessState,counters}];});
 const tools=(Array.isArray(learning.tools)?learning.tools:[]).slice(0,24).flatMap(value=>{const tool=record(value);return typeof tool.taskId==='string'&&tool.cases===8&&tool.passed===8?[{taskId:text(tool.taskId),name:text(tool.name,'Herramienta verificada'),cases:8 as const,passed:8 as const,createdAt:date(tool.createdAt)}]:[];});
 const pending=record(learning.pendingTask);
 return {online:source.online===true,modelName:text(source.modelName,'Qwen local'),lastSeen:date(source.lastSeen),capabilities:{gpuMode:capabilities.gpuMode==='video'?'video':capabilities.gpuMode==='training'?'training':'chat',processTelemetry:source.capabilities&&capabilities.processTelemetry?{at:date(telemetry.at),processes,core:telemetry.core?{generation:count(core.generation),attempts:count(core.attempts),accepted:count(core.accepted),rejected:count(core.rejected)}:null,agents:telemetry.agents?{aider:provider(agents.aider),smolagents:provider(agents.smolagents),native:provider(agents.native)}:null,evolution:telemetry.evolution?{candidatesTrained:count(evolution.candidatesTrained),activeAdapter:false}:null,learning:telemetry.learning?{reviewEnabled:learning.reviewEnabled===true,paused:learning.paused===true,running:learning.running===true,lastCycleAt:date(learning.lastCycleAt),nextRun:date(learning.nextRun),pendingTask:typeof pending.taskId==='string'&&pending.cases===8?{taskId:text(pending.taskId),name:text(pending.name,'Tarea pendiente'),cases:8}:null,tools,approvedTools:count(learning.approvedTools)}:null,experience:readExperienceTelemetry(telemetry.experience)}:null}};
}

export function isLearningStatusFresh(value:LearningStatus,receivedAt:number,now:number){
 const lastSeen=value.lastSeen?Date.parse(value.lastSeen):NaN;
 return value.online&&Number.isFinite(lastSeen)&&lastSeen<=now+5000&&now-lastSeen<FRESH_MS&&now-receivedAt<FRESH_MS;
}

function Stamp({value,empty='Sin dato recibido'}:{value:string|null|undefined;empty?:string}){
 return value?<time dateTime={value}>{new Date(value).toLocaleString('es-ES',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})}</time>:<span>{empty}</span>;
}
function Arrow(){return <svg viewBox="0 0 20 20" width="18" height="18" fill="none" aria-hidden="true"><path d="M4 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>;}
function AtlasMark(){return <svg viewBox="0 0 48 48" width="36" height="36" fill="none" aria-hidden="true"><path d="M4 24s7-12 20-12 20 12 20 12-7 12-20 12S4 24 4 24Z" stroke="currentColor" strokeWidth="1.2"/><circle cx="24" cy="24" r="7" stroke="currentColor" strokeWidth="1.2"/><circle cx="24" cy="24" r="2" fill="currentColor"/><path d="M24 3v5m0 32v5M6 7l4 4m28 26 4 4M42 7l-4 4M10 37l-4 4" stroke="currentColor" strokeWidth="1.2"/></svg>;}

function ExperienceSpiral({value,connected,now}:{value:ExperienceTelemetry|null|undefined;connected:boolean;now:number}){
 const active=connected&&value?.enabled&&!value.paused&&value.running;
 const state=!value?'Esperando primer informe':!connected?'Último estado sin confirmar':value.paused?'Espiral en pausa':!value.enabled?'Ciclo desactivado':value.running?'Experiencia en curso':value.objective?'Nueva experiencia preparada':'Espera breve';
 const last=value?.last,next=value?.nextRun;
 return <section className={styles.spiral} aria-labelledby="spiral-heading">
  <div className={styles.sectionHead}><div><p className={styles.eyebrow}>MENTE → ION → DIOS / SUCESO → LÓGICA</p><h2 id="spiral-heading">Espiral de experiencia</h2></div><span className={`${styles.spiralState} ${active?styles.spiralLive:''}`}><i/>{state}</span></div>
  <div className={styles.spiralObjective}><span>OBJETIVO {value?.objective?.revision?`· REVISIÓN ${value.objective.revision}`:''}</span>{value?.objective&&<span className={styles.focusTag}>{focusLabels[value.objective.focus]}</span>}<h3>{value?.objective?.question||'Esperando un objetivo comunicado por el coordinador'}</h3><p>{value?.objective?.kind==='open-inquiry'?'Explorar posibilidades sin reducirlas a categorías ya conocidas, conservando los límites de lo observado.':value?.objective?.kind==='creative-experiment'?'Probar una mejora creativa y contrastar el resultado con límites medibles.':value?.objective?.kind==='curriculum-repair'?'Reparar una capacidad refutada y volver a contrastarla.':value?.objective?'Explorar un caso nuevo de una capacidad disponible y buscar sus límites.':'El ciclo formula un objetivo, lo enfrenta a un experimento y utiliza el resultado para replantear el siguiente paso.'}</p></div>
  <ol className={styles.spiralPhases} aria-label="Fases de la espiral de experiencia">{experiencePhases.map(phase=><li key={phase.id} className={active&&value?.phase===phase.id?styles.spiralPhaseActive:''} aria-current={active&&value?.phase===phase.id?'step':undefined}><span>{phase.mark}</span><strong>{phase.title}</strong><small>{phase.detail}</small></li>)}</ol>
  <div className={styles.spiralBottom}><dl className={styles.spiralCounts}><div><dt>Experiencias registradas</dt><dd>{value?value.experiences:'—'}</dd></div><div><dt>Cambios aceptados</dt><dd>{value?value.learningChanges:'—'}</dd></div></dl><div className={styles.spiralResult}><span>ÚLTIMA EXPERIENCIA</span>{last?<><strong>{last.acceptedChange?'Cambio aceptado':last.reason?experienceReasons[last.reason]:last.executed?'Resultado conservado':'Sin experimento ejecutado'}</strong><p>{last.taskId?objectiveTitles[last.taskId]:last.focus==='3d'?'Experimento 3D':last.focus==='games'?'Experimento de videojuegos':'Indagación de un suceso'}{last.executed&&last.cases>0&&last.passed!==null?` · ${last.passed}/${last.cases} casos`:''}</p><small><Stamp value={last.at}/></small><div className={styles.epistemic}><span>{focusLabels[last.focus]}</span><span>{epistemicLabels[last.epistemicStatus]}</span><span>{last.noveltyScope==='new-to-atlas'?'Nuevo para Atlas':'Novedad por contrastar'}</span></div>{last.unknownsCount>0&&<p className={styles.openQuestions}><strong>{last.unknownsCount}</strong> Preguntas abiertas</p>}</>:<p>Todavía no se ha comunicado un resultado.</p>}</div></div>
  <div className={styles.spiralFooter}><p>Una experiencia no equivale a una mejora. Solo un cambio contrastado aumenta el contador de cambios aceptados.</p><div><span>Próxima experiencia</span><strong>{next?<Stamp value={next}/>:value?.enabled?'Sin fecha comunicada':'—'}</strong>{next&&Date.parse(next)<=now&&<small>{connected?'Esperando el siguiente informe.':'Previsión del último estado.'}</small>}</div></div>
 </section>;
}

export default function LearningDashboard(){
 const [snapshot,setSnapshot]=useState<Snapshot|null>(null),[clock,setClock]=useState(0),[fetching,setFetching]=useState(true),[networkError,setNetworkError]=useState(false);
 useEffect(()=>{
  let disposed=false,busy=false,refreshQueued=false,controller:AbortController|null=null;
  const tick=()=>setClock(Date.now());
  async function poll(){
   if(disposed||busy||document.visibilityState==='hidden')return;
   busy=true;controller=new AbortController();const active=controller;const timeout=setTimeout(()=>active.abort(),REQUEST_MS);setFetching(true);
   try{const response=await fetch('/api/cloud/status',{cache:'no-store',credentials:'same-origin',signal:active.signal});if(!response.ok)throw Error('status');const value=readLearningStatus(await response.json());if(disposed)return;const now=Date.now();setSnapshot({value,receivedAt:now});setClock(now);setNetworkError(false);}
   catch{if(!disposed){setNetworkError(true);tick();}}
   finally{clearTimeout(timeout);busy=false;if(controller===active)controller=null;if(!disposed){setFetching(false);if(refreshQueued){refreshQueued=false;void poll();}}}
  }
  function visibility(){tick();if(document.visibilityState==='visible'){if(busy)refreshQueued=true;else void poll();}else controller?.abort();}
  tick();void poll();const pollTimer=setInterval(()=>void poll(),POLL_MS),clockTimer=setInterval(tick,1000);document.addEventListener('visibilitychange',visibility);
  return()=>{disposed=true;controller?.abort();clearInterval(pollTimer);clearInterval(clockTimer);document.removeEventListener('visibilitychange',visibility);};
 },[]);
 const data=snapshot?.value,telemetry=data?.capabilities.processTelemetry,learning=telemetry?.learning,experience=telemetry?.experience,core=telemetry?.core,tools=learning?.tools||[],coordinatorTools=telemetry?.processes.find(process=>process.id==='tools')?.counters.accepted;
 const connected=!!snapshot&&isLearningStatusFresh(snapshot.value,snapshot.receivedAt,clock),loading=!snapshot&&fetching;
 const running=connected?telemetry?.processes.filter(process=>process.state==='running')||[]:[];
 const experienceRunning=connected&&experience?.enabled&&!experience.paused&&experience.running,currentRunning=connected&&!experience?.paused&&!learning?.paused&&(learning?.running||experienceRunning);
 const status=loading?'Comprobando Atlas':!connected?'Sin conexión con el PC':experience?.paused?'Espiral en pausa':experienceRunning?'Espiral de experiencia en curso':learning?.paused?'Atlas está en pausa':learning?.running?'Revisión en curso':experience?.enabled?experience.objective?'Nueva experiencia preparada':'Espera breve entre experiencias':!learning?'Esperando telemetría':!learning.reviewEnabled?'Revisión desactivada':'Esperando el siguiente ciclo';
 const nextRun=experience?.enabled?experience.nextRun:learning?.nextRun,pending=learning?.pendingTask,currentTitle=experienceRunning?experience?.objective?.question||'Experiencia en curso':pending?.name||(experience?.enabled&&experience.objective?experience.objective.question:null)||(running[0]?.label??null)||(learning?.running?'Revisión del catálogo':null);

 return <main className={styles.shell}><div className={styles.container}>
   <header className={styles.header}><Link className={styles.brand} href="/"><AtlasMark/><div><span>Atlas</span><small>OBSERVATORIO</small></div></Link><nav className={styles.navigation} aria-label="Secciones"><Link href="/">Casa</Link><a href="/chat/">Conversar</a><a href="/actividad/" aria-current="page">Actividad</a></nav><a className={styles.chatLink} href="/chat/">Hablar con Atlas <Arrow/></a></header>

   <section className={styles.heading}><div><p className={styles.eyebrow}>OBSERVATORIO / ACTIVIDAD</p><h1>Aprender,<br/><em>contrastar</em>, conservar.</h1><p className={styles.intro}>Este panel solo muestra lo que el coordinador del PC ha comunicado. No inventa progreso ni mejora integrada.</p></div><div className={styles.connection}><span className={`${styles.connectionBadge} ${connected?styles.connected:styles.disconnected}`}><i/>{status}</span><span className={styles.smallrefresh}>{loading?'Consultando…':fetching?'Actualizando…':'Actualización cada 10 s'}{networkError&&<><br/><span className={styles.fetchWarning}>Última consulta incompleta</span></>}</span></div></section>

   <section className={`${styles.current} ${currentRunning?styles.currentRunning:''}`} aria-labelledby="current-heading">
    <div className={styles.currentTop}><p className={styles.eyebrow} id="current-heading">AHORA</p><span className={styles.quietTag}>{data?.modelName||'Qwen local'} · {data?.capabilities.gpuMode||'chat'}</span></div>
    <div className={styles.currentBody}><div className={styles.orbit} aria-hidden="true"/><div className={styles.currentText}><h2>{currentTitle||(connected?'Sin tarea comunicada':'Esperando señal del PC')}</h2><p>{connected?(experienceRunning?'La espiral está en curso. El resultado no se promociona solo por ejecutarse.':learning?.running?'Hay una revisión de catálogo en curso.':experience?.enabled?'La espiral espera el siguiente ciclo o un objetivo.':'Sin ciclo de experiencia activo.'):'Sin telemetría fresca del coordinador.'}</p>{pending&&<div className={styles.pending}><strong>Pendiente</strong><span>{pending.name}</span></div>}</div></div>
    <dl className={styles.times}><div><dt>Última señal</dt><dd><Stamp value={data?.lastSeen||telemetry?.at} empty="—"/></dd></div><div><dt>Próximo ciclo</dt><dd>{nextRun?<Stamp value={nextRun}/>:'—'}</dd></div></dl>
   </section>

   <ExperienceSpiral value={experience} connected={connected} now={clock}/>
   {experience?.creative&&<ExperienceCreativePreview value={experience.creative} connected={connected}/>}

   <div className={styles.metrics} aria-label="Métricas comunicadas">
    <article><span>Procesos en ejecución</span><strong>{connected?running.length:'—'}</strong><p>Solo con señal fresca</p></article>
    <article><span>Herramientas aprobadas</span><strong>{learning?learning.approvedTools:'—'}</strong><p>Catálogo público</p></article>
    <article><span>Cambios de política</span><strong>{core?core.accepted:'—'}</strong><p>Registro comunicado</p></article>
    <article><span>Funciones del coordinador</span><strong>{typeof coordinatorTools==='number'?coordinatorTools:'—'}</strong><p>Contador reportado</p></article>
   </div>

   <div className={styles.columns}>
    <section aria-labelledby="process-heading"><div className={styles.sectionHead}><div><p className={styles.eyebrow}>01 / PROCESOS</p><h2 id="process-heading">Espejo del coordinador</h2></div><span className={styles.sectionMeta}>{connected?`${telemetry?.processes.length||0} visibles`:'Sin señal'}</span></div>
     <ul className={styles.processList}>{(telemetry?.processes||[]).map(process=><li key={process.id} data-state={process.state}><strong>{process.label}</strong><small>{process.state}</small></li>)}</ul>
     <p className={styles.note}>Los estados son reportes del coordinador, no verificación independiente.</p>
    </section>
    <section aria-labelledby="agents-heading"><div className={styles.sectionHead}><div><p className={styles.eyebrow}>02 / CONSTRUCTORES</p><h2 id="agents-heading">Proveedores medidos</h2></div></div>
     <ul className={styles.agentList}>{providers.map(item=>{const p=telemetry?.agents?.[item.id];return <li key={item.id}><span className={styles.agentMark}>{item.mark}</span><div><strong>{item.name}</strong><small>{p?`${p.passed}/${p.attempts} · ${p.ready?'listo':'no listo'}`:'Sin dato'}</small></div></li>;})}</ul>
     <p className={styles.note}>Tres rutas para usar Qwen. El coordinador compara sus resultados; no representan tres modelos independientes.</p></section></div>

   <section className={styles.toolsSection} aria-labelledby="tools-heading"><div className={styles.sectionHead}><div><p className={styles.eyebrow}>03 / LO QUE YA SE PUEDE USAR</p><h2 id="tools-heading">Herramientas verificadas</h2></div><span className={styles.sectionMeta}>Catálogo público {learning?`· ${tools.length}`:''}</span></div><p className={styles.toolsIntro}>Funciones generadas por Atlas y contrastadas con casos externos. Cada ejemplo se prepara en el chat; tú decides cuándo enviarlo.</p>{tools.length?<div className={styles.toolGrid}>{tools.map((tool,index)=><article className={styles.toolCard} key={tool.taskId}><div className={styles.toolTop}><span>{String(index+1).padStart(2,'0')}</span><span className={styles.contractBadge}>✓ {tool.passed}/{tool.cases}</span></div><h3>{tool.name}</h3><p className={styles.toolDate}>Verificada <Stamp value={tool.createdAt} empty="sin fecha comunicada"/></p>{examples[tool.taskId]?<a href={'/chat/?prompt='+encodeURIComponent(examples[tool.taskId])}>Preparar ejemplo <Arrow/></a>:<span className={styles.noExample}>Disponible desde el chat</span>}</article>)}</div>:<div className={styles.catalogEmpty}><span>⟡</span><h3>{learning?'Sin herramientas públicas comunicadas':'Esperando el catálogo'}</h3><p>Este panel solo mostrará funciones aprobadas que el coordinador haya autorizado para el chat compartido.</p></div>}</section>

   <SessionHeartbeatStatus bridgeOnline={connected}/>
   <TypedEvidencePanel/>
   <section className={styles.evidence} aria-labelledby="evidence-heading"><div><p className={styles.eyebrow}>CONSERVAR LO QUE RESISTE</p><h2 id="evidence-heading">Los fallos también dejan huella.</h2><p>{core?`${core.accepted} cambios de política aceptados y ${core.rejected} propuestas no aceptadas en el registro comunicado.`:'Las propuestas de política se contrastan antes de promoverse.'} Los resultados sin mejora conservan la versión anterior.</p></div><div className={styles.weights}><span className={styles.quietTag}>PESOS QWEN · SIN CAMBIO ACTIVO</span><p>{telemetry?.evolution?`${telemetry.evolution.candidatesTrained} candidatas entrenadas comunicadas. `:''}Entrenar un adaptador no basta para activarlo. La política de Atlas y los pesos del modelo tienen evaluaciones separadas.</p></div></section>
   <footer className={styles.footer}><span>Atlas observa, contrasta y conserva.</span><a href="/chat/">Hablar con Atlas <Arrow/></a></footer>
  </div>
 </main>;
}
