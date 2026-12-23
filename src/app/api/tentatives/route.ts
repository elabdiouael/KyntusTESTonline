import { parseAttempt, saveAttempt } from '@/lib/server/attempts';
import { clientAddress } from '@/lib/server/auth';
import { StoreNotConfiguredError } from '@/lib/server/store';

const MAX_BYTES = 16 * 1024;

/** Reçoit l'avancement d'un test. L'identifiant tiré par le navigateur sert de droit d'écriture. */
export async function POST(request: Request): Promise<Response> {
  const body = await request.text();
  if (body.length > MAX_BYTES) return Response.json({ error: 'too-large' }, { status: 413 });

  let input: unknown;
  try {
    input = JSON.parse(body);
  } catch {
    return Response.json({ error: 'invalid' }, { status: 400 });
  }
  const fields = parseAttempt(input);
  if (!fields) return Response.json({ error: 'invalid' }, { status: 400 });

  try {
    const result = await saveAttempt(fields, await clientAddress());
    if (result === 'limited') return Response.json({ error: 'limited' }, { status: 429 });
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error('Enregistrement impossible', error);
    const code = error instanceof StoreNotConfiguredError ? 'not-configured' : 'unavailable';
    return Response.json({ error: code }, { status: 503 });
  }
}
