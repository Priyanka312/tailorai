// Picks the AI provider. Groq (free tier) is the default; Claude is optional.
import { callClaude, claudeEnabled, MODELS as CLAUDE_MODELS } from './claude.js';
import { callGroq, groqEnabled, GROQ_MODELS } from './groq.js';

export function provider() {
  const want = (process.env.LLM_PROVIDER || '').toLowerCase();
  if (want === 'anthropic' && claudeEnabled()) return 'anthropic';
  if (want === 'groq' && groqEnabled()) return 'groq';
  if (groqEnabled()) return 'groq';
  if (claudeEnabled()) return 'anthropic';
  return 'none';
}

export const aiEnabled = () => provider() !== 'none';

export function models() {
  return provider() === 'anthropic' ? CLAUDE_MODELS : GROQ_MODELS;
}

// role: 'reader' | 'writer'
export async function callLLM({ role, ...rest }) {
  if (provider() === 'anthropic') return callClaude({ model: CLAUDE_MODELS[role], ...rest });
  return callGroq({ role, ...rest });
}
