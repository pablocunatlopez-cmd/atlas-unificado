import type {ErasTeamReport} from '@/lib/studio/eras-job';
import styles from './eras-demo.module.css';

export default function ErasTeamReport({report}:{report:ErasTeamReport}){
 return <section className={styles.report} aria-label="Informe del equipo ERAS">
  <h4>Informe del equipo · comunicado por el PC</h4>
  <p><strong>Bruna · concepto:</strong> {report.design.concept}</p>
  {report.design.unknowns.length>0&&<><strong>Dudas:</strong><ul>{report.design.unknowns.map((item,index)=><li key={index}>{item}</li>)}</ul></>}
  <p><strong>Ada · crítica:</strong> {report.critique.ok?'Sin problemas declarados':'Se señalaron problemas'}{report.revised?' · plan revisado':' · sin revisión aceptada'}</p>
  {report.critique.issues.length>0&&<ul>{report.critique.issues.map((item,index)=><li key={index}>{item}</li>)}</ul>}
  {report.critique.suggestion&&<p>{report.critique.suggestion}</p>}
  <p>La validación comprueba límites geométricos, no hechos, calidad visual ni físicas. La crítica es del mismo modelo, no una revisión independiente.</p>
 </section>;
}
