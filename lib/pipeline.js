// TailorAI workflow: number lines → Reader agent → score before → Writer agent → truth check → score after.
import { numberLines, hasTerm } from './text.js';
import { matchScore, applyBullets } from './score.js';
import { checkLine, checkProse } from './truth.js';
import { readJob, writeLines, writeLetter } from './agents.js';
import { callLLM, provider } from './llm.js';

export class InputError extends Error {}

const MAX = 12000;

function validate({ resume, job }) {
  const r = String(resume || '').trim();
  const j = String(job || '').trim();
  if (r.length < 80) throw new InputError('Paste your full resume (at least a few lines).');
  if (j.length < 80) throw new InputError('Paste the full job posting.');
  if (r.length > MAX || j.length > MAX) throw new InputError('Resume and job posting must each be under 12,000 characters.');
  return { resume: r, job: j };
}

// Keep only well-formed requirements and evidence that points at real lines.
function clean(reader, lines, job) {
  const valid = new Set(lines.map((l) => l.n));
  const requirements = (reader.requirements || [])
    .filter((r) => r && r.skill)
    .slice(0, 10)
    // Score only the employer's own words: keep alternative terms that appear in the job posting.
    .map((r) => ({ skill: String(r.skill).trim(), kind: r.kind === 'must' ? 'must' : 'nice', terms: (r.terms || []).map(String).filter((t) => hasTerm(job, t)).slice(0, 5) }));
  const bySkill = new Map((reader.evidence || []).map((e) => [String(e.skill || '').trim().toLowerCase(), e]));
  const evidence = requirements.map((r) => {
    const e = bySkill.get(r.skill.toLowerCase()) || {};
    let status = ['proven', 'related', 'missing'].includes(e.status) ? e.status : 'missing';
    let line = Number.isInteger(e.line) && valid.has(e.line) ? e.line : null;
    if (!line) status = 'missing';
    if (status === 'missing') line = null;
    return { skill: r.skill, kind: r.kind, status, line, note: String(e.note || '').slice(0, 100) };
  });
  return { requirements, evidence };
}

export async function tailor(input, call = callLLM) {
  const { resume, job } = validate(input);
  const lines = numberLines(resume);
  const usage = { calls: 0, tokens: 0, cost: 0 };
  const track = (r) => { usage.calls += 1; usage.tokens += r.tokens || 0; usage.cost += r.cost || 0; };

  // 1. Reader agent
  const read = await readJob({ lines, job }, call);
  track(read);
  const { requirements, evidence } = clean(read.json, lines, job);
  if (!requirements.length) throw new InputError('Could not find requirements in that job posting.');

  // 2. Score before (plain code)
  const before = matchScore(requirements, resume);

  // 3. Writer agent
  const wrote = await writeLines({ lines, requirements, evidence: evidence.filter((e) => e.status !== 'missing') }, call);
  track(wrote);

  // 4. Truth check every line (plain code)
  const lineText = new Map(lines.map((l) => [l.n, l.text]));
  const usable = new Set(evidence.filter((e) => e.status !== 'missing').map((e) => e.line));
  const termsOf = (skill) => { const r = requirements.find((x) => x.skill === skill); return [skill, ...(r?.terms || [])]; };
  const bullets = [];
  const heldBack = [];
  const seen = new Set();
  for (const b of wrote.json.bullets || []) {
    const line = Number(b.line);
    const after = String(b.after || '').trim();
    if (!after || !usable.has(line) || seen.has(line)) continue;
    const allowedTerms = evidence.filter((e) => e.line === line && e.status === 'proven').flatMap((e) => termsOf(e.skill));
    const forbidden = requirements.flatMap((r) => termsOf(r.skill)).filter((t) => !allowedTerms.includes(t));
    const verdict = checkLine({ after, original: lineText.get(line), resumeText: resume, allowedTerms, missingTerms: forbidden });
    if (verdict.ok) { bullets.push({ line, before: lineText.get(line), after }); seen.add(line); }
    else heldBack.push({ line, after, problems: verdict.problems });
    if (bullets.length >= 5) break;
  }

  // 5. Score after (same code, tailored resume)
  const after = matchScore(requirements, applyBullets(lines, bullets));

  const questions = (wrote.json.questions || [])
    .filter((q) => q && q.q && lineText.has(Number(q.line)))
    .slice(0, 3)
    .map((q) => ({ q: String(q.q), line: Number(q.line), a: String(q.a || '') }));

  return {
    mode: 'live',
    title: String(read.json.title || input.role || 'This role'),
    company: String(input.company || '').trim(),
    role: String(input.role || read.json.title || '').trim(),
    lines,
    requirements,
    evidence: evidence.map((e) => ({ ...e, proof: e.line ? lineText.get(e.line) : null })),
    before: before.pct,
    after: Math.max(after.pct, before.pct),
    bullets,
    heldBack,
    questions,
    usage: { calls: usage.calls, tokens: usage.tokens, cost: Number(usage.cost.toFixed(5)), provider: provider() }
  };
}

export async function coverLetter(input, call = callLLM) {
  const lines = numberLines(input.resume);
  if (lines.length < 2) throw new InputError('Your resume is needed to write a cover letter.');
  const bullets = Array.isArray(input.bullets) ? input.bullets.slice(0, 5) : [];
  const missing = Array.isArray(input.missing) ? input.missing.map(String).slice(0, 10) : [];
  const r = await writeLetter({ lines, company: input.company, role: input.role, bullets, missing }, call);
  const resumeText = lines.map((l) => l.text).join('\n');
  const flags = checkProse({ text: r.text, resumeText, missingTerms: missing.filter((m) => !hasTerm(resumeText, m)) });
  return { letter: r.text.trim(), flags, usage: { calls: 1, tokens: r.tokens, cost: Number((r.cost || 0).toFixed(5)), provider: provider() } };
}
