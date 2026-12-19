const roles={performance:['knuth','galileo'],geometry:['davinci','noether'],materials:['davinci','vera'],stability:['hopper','hamilton']};
const gates=['render','navigation','historicalLabels','rollback'];
const valid=r=>r&&['revision','scene','route','environment','run'].every(k=>typeof r[k]==='string'&&r[k].length>0)&&Array.isArray(r.framesMs)&&r.framesMs.length>=120&&r.framesMs.length<=10000&&Array.from(r.framesMs).every(n=>Number.isFinite(n)&&n>0);
const p95=a=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1];
// Evaluation only; no mutation, deployment or assertion of real-world performance.
export function evaluateEngineTrial(area,base,candidate,checks){
 if(!Object.hasOwn(roles,area))throw Error('unknown_area');
 const [proposer,counterweight]=roles[area];const result=(status,reason,metrics=null)=>({status,reason,metrics,proposer,counterweight,promoted:false});
 if(!valid(base)||!valid(candidate))return result('inconclusive','missing_measurements');
 if(base.revision===candidate.revision||base.run===candidate.run||base.framesMs.length!==candidate.framesMs.length||['scene','route','environment'].some(k=>base[k]!==candidate[k]))return result('inconclusive','unmatched_runs');
 if(!checks||checks.revision!==candidate.revision||!gates.every(k=>typeof checks[k]==='boolean'))return result('inconclusive','missing_checks');
 const metrics={baseP95:p95(base.framesMs),candidateP95:p95(candidate.framesMs)};
 if(gates.some(k=>!checks[k]))return result('rejected','regression',metrics);
 if(metrics.candidateP95>metrics.baseP95*1.05)return result('rejected','frame_time_regression',metrics);
 if(area==='performance'&&metrics.candidateP95<=metrics.baseP95*.95)return result('eligible_for_review','measured_gain',metrics);
 return result('inconclusive','gain_not_demonstrated',metrics);
}
