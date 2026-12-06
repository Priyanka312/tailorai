// Minimal Claude API client: JSON replies, prompt caching, token + cost tracking.

// $ per million tokens (prompts up to 100k tokens), from Anthropic's pricing page.
const PRICES = {
  'claude-haiku-5-5': { in: 0.10, out: 0.50, cacheRead: 0.01, cacheWrite: 0.125 },
  'claude-sonnet-5-5': { in: 2.00, out: 10.00, cacheRead: 0.10, cacheWrite: 2.50 }
};

export const MODELS = {
  reader: process.env.READER_MODEL || 'claude-haiku-5-5',
  writer: process.env.WRITER_MODEL || 'claude-sonnet-5-5'
};

export function claudeEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.trim());
}

export function costOf(model, usage = {}) {
  const p = PRICES[model];
  if (!p) return 0;
  const m = 1_000_000;
  return ((usage.input_tokens || 0) * p.in
    + (usage.output_tokens || 0) * p.out
    + (usage.cache_read_input_tokens || 0) * p.cacheRead
    + (usage.cache_creation_input_tokens || 0) * p.cacheWrite) / m;
}

export function tokensOf(usage = {}) {
  return (usage.input_tokens || 0) + (usage.output_tokens || 0)
    + (usage.cache_read_input_tokens || 0) + (usage.cache_creation_input_tokens || 0);
}

// Pull the first JSON object out of a model reply.
export function parseJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('No JSON in model reply');
  return JSON.parse(text.slice(start, end + 1));
}

/**
 * system: stable instructions (cached). context: stable per-user text such as the resume (cached).
 * user: the part that changes each call (the job).
 */
export async function callClaude({ model, system, context, user, maxTokens = 1500, json = true }) {
  const base = process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com';
  const systemBlocks = [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }];
  if (context) systemBlocks.push({ type: 'text', text: context, cache_control: { type: 'ephemeral' } });

  const res = await fetch(`${base}/v1/messages`, {
    method: 'POST',
    headers: {
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json'
    },
    body: JSON.stringify({ model, max_tokens: maxTokens, system: systemBlocks, messages: [{ role: 'user', content: user }] }),
    signal: AbortSignal.timeout(45_000)
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 200);
    throw new Error(`Claude request failed (${res.status}): ${detail}`);
  }
  const body = await res.json();
  const text = (body.content || []).map((c) => c.text || '').join('');
  return {
    text,
    json: json ? parseJson(text) : null,
    usage: body.usage || {},
    cost: costOf(model, body.usage),
    tokens: tokensOf(body.usage),
    model
  };
}
