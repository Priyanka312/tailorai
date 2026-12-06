// Match score in plain code: how many of the job's requirements are visibly covered
// by the words in a resume. Must-haves count double. Same code runs before and after,
// so the comparison is fair.
import { hasTerm } from './text.js';

export function matchScore(requirements, resumeText) {
  let total = 0;
  let got = 0;
  const covered = [];
  for (const r of requirements) {
    const w = r.kind === 'must' ? 2 : 1;
    total += w;
    const terms = [r.skill, ...(r.terms || [])];
    if (terms.some((t) => hasTerm(resumeText, t))) {
      got += w;
      covered.push(r.skill);
    }
  }
  return { pct: total ? Math.round((got / total) * 100) : 0, covered };
}

// The resume with tailored lines swapped in for their originals.
export function applyBullets(lines, bullets) {
  const byLine = new Map(bullets.map((b) => [b.line, b.after]));
  return lines.map((l) => byLine.get(l.n) ?? l.text).join('\n');
}
