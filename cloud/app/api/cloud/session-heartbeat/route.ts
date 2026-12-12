import {NextResponse} from 'next/server';
import {
  SESSION_HEARTBEAT_VERSION,
  heartbeatAllowsWork,
  parseSessionHeartbeat,
} from '../../../../lib/session-heartbeat';
import {listRecentHeartbeats, rememberHeartbeat} from '../../../../lib/session-heartbeat-store';
import {liveCycleNote, readLiveCycleFlag} from '../../../../lib/live-cycle-flag';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {allowedOrigin} from '../../../../lib/server-state';
import {isAtlasOwner} from '../../../../lib/cloud/owner-auth.mjs';
import {env} from 'cloudflare:workers';

export const dynamic = 'force-dynamic';

function resolveLiveCycleEnabled(): boolean {
  try {
    return readLiveCycleFlag(env as unknown as Record<string, unknown>);
  } catch {
    return false;
  }
}

export async function GET() {
  const recent = listRecentHeartbeats();
  const liveCycleEnabled = resolveLiveCycleEnabled();
  return NextResponse.json({
    ok: true,
    contractVersion: SESSION_HEARTBEAT_VERSION,
    liveCycleEnabled,
    activeSessions: recent.filter((row) => row.allowsWork).length,
    recent,
    note: liveCycleNote(liveCycleEnabled),
  },{headers:{'Cache-Control':'private, no-store'}});
}

export async function POST(request: Request) {
  const ownerId=(env as unknown as {ATLAS_OWNER_USER_ID?:string}).ATLAS_OWNER_USER_ID;
  if (!isAtlasOwner(await getChatGPTUser(),ownerId) || !allowedOrigin(request)) {
    return NextResponse.json({ok:false,error:'not_authorized',note:'El trabajo en vivo requiere la cuenta propietaria autorizada.'},{status:403});
  }
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ok: false, error: 'invalid_json'}, {status: 400});
  }
  const beat = parseSessionHeartbeat(body);
  if (!beat) {
    return NextResponse.json(
      {
        ok: false,
        error: 'invalid_or_inactive_heartbeat',
        contractVersion: SESSION_HEARTBEAT_VERSION,
        note: 'Requires visible=true, liveWorkEnabled=true and a valid session payload.',
      },
      {status: 400},
    );
  }
  rememberHeartbeat(beat);
  const allows = heartbeatAllowsWork(beat);
  const liveCycleEnabled = resolveLiveCycleEnabled();
  return NextResponse.json({
    ok: true,
    accepted: true,
    allowsWork: allows,
    liveCycleEnabled,
    contractVersion: SESSION_HEARTBEAT_VERSION,
    sessionId: beat.sessionId,
    room: beat.room ?? null,
    activeSessions: listRecentHeartbeats().filter((row) => row.allowsWork).length,
    note: liveCycleNote(liveCycleEnabled),
  });
}
