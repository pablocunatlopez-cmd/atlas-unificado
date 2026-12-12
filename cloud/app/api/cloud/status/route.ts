import {cloudError,cloudJson,queue} from '@/lib/cloud/http';
export const dynamic='force-dynamic';
export async function GET(){
 try{
  const service=queue(),status=await service.status();
  // The house forms memories autonomously while it polls the bridge. This is a
  // best-effort side effect: a missing migration must not hide live status.
  const telemetry=(status as {capabilities?:{processTelemetry?:unknown}}).capabilities?.processTelemetry;
  if((status as {online?:unknown}).online===true){
   try{await service.observeResidentEvents(telemetry);}catch{console.error('No se pudieron persistir las observaciones de habitantes.');}
   try{await service.observeResidentWorldEvents(telemetry);}catch{console.error('No se pudieron persistir las transiciones observadas del mundo.');}
  }
  return cloudJson(status);
 }catch(error){return cloudError(error);}
}
