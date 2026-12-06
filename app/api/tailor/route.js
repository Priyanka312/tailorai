// POST /api/tailor — runs the Reader and Writer agents plus the truth check.
import { tailor, InputError } from '../../../lib/pipeline.js';
import { aiEnabled } from '../../../lib/llm.js';
import { demoResult } from '../../../lib/demo.js';
import { limited } from '../../../lib/ratelimit.js';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request) {
  const ip = (request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  if (limited(ip)) return Response.json({ error: 'Too many requests for now. Please try again in an hour.' }, { status: 429 });
  let body;
  try { body = await request.json(); } catch { body = {}; }
  if (!aiEnabled()) return Response.json(demoResult());
  try {
    return Response.json(await tailor(body));
  } catch (err) {
    if (err instanceof InputError) return Response.json({ error: err.message }, { status: 400 });
    if (err.rateLimited) return Response.json({ error: err.message }, { status: 429 });
    console.error('tailor failed:', err);
    return Response.json({ error: 'The AI service did not respond. Please try again in a moment.' }, { status: 502 });
  }
}
