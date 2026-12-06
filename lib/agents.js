// The two AI agents. Prompts are fixed text so they cache well across jobs.
import { callLLM } from './llm.js';

const READER_SYSTEM = `You are the Reader agent in TailorAI, a resume tailoring tool that never invents experience.
You receive a resume with numbered lines and a job posting.
Return ONLY a JSON object, no prose, with this shape:
{
  "title": "job title from the posting",
  "requirements": [
    { "skill": "short name, e.g. SQL or ETL pipelines", "kind": "must" | "nice", "terms": ["other words the posting or recruiters use for it"] }
  ],
  "evidence": [
    { "skill": "same name as in requirements", "status": "proven" | "related" | "missing", "line": <resume line number or null>, "note": "under 12 words" }
  ]
}
Rules:
- List at most 10 requirements: the skills, tools and abilities the job actually asks for. Mark "must" only if the posting says required/must.
- One evidence entry per requirement.
- "proven": a resume line shows this same skill, even if worded differently (e.g. "data flows moving data nightly" proves "ETL pipelines").
- "related": the resume shows something similar but not the same (e.g. BigQuery for Snowflake). Never treat related as proven.
- "missing": nothing in the resume supports it. line must be null.
- line must be one of the given line numbers. Never guess.`;

const WRITER_SYSTEM = `You are the Writer agent in TailorAI. You rewrite resume lines so a real candidate's real experience is described in the employer's language. You never invent anything.
You receive numbered resume lines, the job's requirements, and an evidence map that links requirements to resume lines.
Return ONLY a JSON object, no prose:
{
  "bullets": [ { "line": <resume line number>, "after": "rewritten line", "uses": ["job terms you used"] } ],
  "questions": [ { "q": "likely interview question", "line": <resume line number>, "a": "how to answer using that line, under 30 words" } ]
}
Rules for bullets:
- Rewrite 3 to 5 lines that best support the job. Only use lines listed in the evidence map as proven or related.
- You may use a job term only for a requirement marked "proven" on that same line.
- Keep every fact: no new tools, employers, titles, dates, metrics, numbers or scope. Never add a number that is not already in that line.
- Never mention skills marked "related" or "missing" unless the original line already names them.
- Never rewrite a skills/tools list line. Never add outcomes, benefits, purposes or results (e.g. "reducing manual effort", "to improve efficiency") that the line does not state.
- Only reword: swap in the employer's term for the same thing, reorder, tighten. If a line cannot be improved without new facts, leave it out.
- One sentence, past tense, under 25 words, start with a strong verb.
Rules for questions: exactly 3, each tied to a real resume line.`;

const LETTER_SYSTEM = `You are the Writer agent in TailorAI writing a short cover letter for a real candidate.
Use only facts from the resume lines provided. Never add skills, tools, numbers, employers or dates that are not in the resume.
Do not claim skills marked missing. 3 short paragraphs, under 200 words, plain text, no placeholders except [Your name] at the end.`;

const numbered = (lines) => lines.map((l) => `${l.n}. ${l.text}`).join('\n');

export async function readJob({ lines, job }, call = callLLM) {
  return call({
    role: 'reader',
    system: READER_SYSTEM,
    context: `RESUME (numbered lines):\n${numbered(lines)}`,
    user: `JOB POSTING:\n${job}`,
    maxTokens: 1200
  });
}

export async function writeLines({ lines, requirements, evidence }, call = callLLM) {
  return call({
    role: 'writer',
    system: WRITER_SYSTEM,
    context: `RESUME (numbered lines):\n${numbered(lines)}`,
    user: `REQUIREMENTS:\n${JSON.stringify(requirements)}\n\nEVIDENCE MAP:\n${JSON.stringify(evidence)}`,
    maxTokens: 1500
  });
}

export async function writeLetter({ lines, company, role, bullets, missing }, call = callLLM) {
  return call({
    role: 'writer',
    system: LETTER_SYSTEM,
    context: `RESUME (numbered lines):\n${numbered(lines)}`,
    user: `Company: ${company || 'the company'}\nRole: ${role || 'the role'}\nStrongest tailored lines:\n${bullets.map((b) => '- ' + b.after).join('\n')}\nSkills NOT to claim: ${missing.join(', ') || 'none'}`,
    maxTokens: 700,
    json: false
  });
}
