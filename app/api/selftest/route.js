// GET /api/selftest — runs one real tailoring on the built-in sample resume and job.
import { tailor } from '../../../lib/pipeline.js';
import { aiEnabled } from '../../../lib/llm.js';
import { SAMPLE_RESUME, SAMPLE_JOB } from '../../../lib/demo.js';
import { limited } from '../../../lib/ratelimit.js';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request) {
  const ip = (request.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  if (limited(ip, 6)) return Response.json({ ok: false, error: 'Self-test limit reached; try later.' }, { status: 429 });
  if (!aiEnabled()) return Response.json({ ok: false, error: 'No AI key set (demo mode).' });
  const t = Date.now();
  try {
    const r = await tailor({ resume: SAMPLE_RESUME, job: SAMPLE_JOB, company: 'Northwind Labs', role: 'Analytics Engineer' });
    return Response.json({
      ok: true, seconds: (Date.now() - t) / 1000, usage: r.usage,
      score: `${r.before}% -> ${r.after}%`,
      evidence: r.evidence.map((e) => `${e.skill} [${e.kind}]: ${e.status}${e.line ? ' (line ' + e.line + ')' : ''}`),
      bullets: r.bullets.map((b) => `line ${b.line}: ${b.after}`),
      heldBack: r.heldBack.map((h) => `line ${h.line}: ${h.after} -- ${h.problems.join('; ')}`),
      questions: r.questions.map((q) => q.q)
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return Response.json({ ok: false, seconds: (Date.now() - t) / 1000, error: String(err.message || err) });
  }
}
