// Groq client (free tier, OpenAI-compatible API). Returns the same shape as callClaude.
import { parseJson } from './claude.js';

export const GROQ_MODELS = {
  reader: process.env.GROQ_READER_MODEL || 'openai/gpt-oss-120b',
  writer: process.env.GROQ_WRITER_MODEL || 'openai/gpt-oss-120b'
};

export function groqEnabled() {
  return Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim());
}

export async function callGroq({ role, system, context, user, maxTokens = 1500, json = true }) {
  const base = process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1';
  const model = GROQ_MODELS[role] || GROQ_MODELS.writer;
  const body = {
    model,
    max_tokens: maxTokens,
    temperature: 0.2,
    messages: [
      { role: 'system', content: context ? `${system}\n\n${context}` : system },
      { role: 'user', content: user }
    ]
  };
  if (json) body.response_format = { type: 'json_object' };

  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45_000)
  });
  if (res.status === 429) {
    const e = new Error('The free AI limit was reached for now. Please try again in a minute.');
    e.rateLimited = true;
    throw e;
  }
  if (!res.ok) throw new Error(`Groq request failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  const text = j.choices?.[0]?.message?.content || '';
  const u = j.usage || {};
  return {
    text,
    json: json ? parseJson(text) : null,
    usage: u,
    cost: 0, // free tier
    tokens: (u.prompt_tokens || 0) + (u.completion_tokens || 0),
    model
  };
}
