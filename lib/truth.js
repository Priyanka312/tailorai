// Truth check: a tailored line may only use facts from the resume.
// - every number must appear in the original line
// - no skill the evidence map marked "missing" may appear (unless the resume already has it)
// - every name / tool / capitalized term must exist in the resume, or be a job term
//   that the evidence map linked to this same line
import { hasTerm, numbersIn, namesIn, norm } from './text.js';

export function checkLine({ after, original, resumeText, allowedTerms = [], missingTerms = [] }) {
  const problems = [];

  for (const n of numbersIn(after)) {
    if (!numbersIn(original).includes(n)) problems.push(`number “${n}” is not in the original line`);
  }

  for (const term of missingTerms) {
    if (hasTerm(after, term) && !hasTerm(resumeText, term)) problems.push(`“${term}” is not in your resume`);
  }

  const allowed = norm(allowedTerms.join(' | '));
  for (const name of namesIn(after)) {
    const inResume = hasTerm(resumeText, name);
    const inAllowed = allowed.includes(norm(name));
    if (!inResume && !inAllowed) problems.push(`“${name}” is not in your resume`);
  }

  return { ok: problems.length === 0, problems: [...new Set(problems)] };
}

// Lighter check for prose (cover letters): flag rather than block.
export function checkProse({ text, resumeText, allowedTerms = [], missingTerms = [] }) {
  const flags = [];
  const nums = new Set(numbersIn(resumeText));
  for (const n of numbersIn(text)) if (!nums.has(n)) flags.push(`number “${n}”`);
  for (const term of missingTerms) if (hasTerm(text, term) && !hasTerm(resumeText, term)) flags.push(`“${term}”`);
  return [...new Set(flags)];
}
