// GET /api/status — which AI provider the app can use (found/missing only, never key values).
import { provider, models } from '../../../lib/llm.js';

export const dynamic = 'force-dynamic';

export function GET() {
  const p = provider();
  const has = (k) => (process.env[k] && process.env[k].trim() ? 'found' : 'missing');
  return Response.json({
    mode: p === 'none' ? 'demo' : 'live',
    provider: p === 'none' ? 'none (demo mode)' : p,
    GROQ_API_KEY: has('GROQ_API_KEY'),
    ANTHROPIC_API_KEY: has('ANTHROPIC_API_KEY'),
    models: p === 'none' ? null : models()
  }, { headers: { 'Cache-Control': 'no-store' } });
}
