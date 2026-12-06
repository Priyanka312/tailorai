// Small text helpers shared by scoring and the truth check.

// Number the resume's non-empty lines: [{ n: 1, text: '...' }, ...]
export function numberLines(resume) {
  return String(resume || '')
    .split(/\r?\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((text, i) => ({ n: i + 1, text }));
}

export const norm = (s) => String(s || '').toLowerCase().replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();

// Does `term` appear in `text` as a whole word or phrase (case-insensitive)?
export function hasTerm(text, term) {
  const t = norm(term);
  if (!t) return false;
  const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${esc}($|[^a-z0-9])`, 'i').test(norm(text));
}

// Numbers like 3, 40%, 1,200, 6.5
export function numbersIn(text) {
  return (String(text).match(/\d[\d,.]*%?/g) || []).map((n) => n.replace(/[.,]$/, ''));
}

// Capitalized or tech-looking words, skipping the first word of the line.
export function namesIn(text) {
  const words = String(text).replace(/[“”"()]/g, ' ').split(/\s+/).filter(Boolean);
  return words.slice(1)
    .map((w) => w.replace(/[^A-Za-z0-9+#.\-]/g, '').replace(/[.\-]+$/, ''))
    .filter((w) => /^[A-Z][A-Za-z0-9+#.\-]*$/.test(w) || /[a-z][A-Z]/.test(w) || /\+\+|#/.test(w));
}

// Words a rewrite may use without adding facts: action verbs and connectors.
const NEUTRAL = new Set(('a an the and or of for to in into on onto with by from as at using via across through within per each its their our '
  + 'built build implemented developed created designed delivered led managed owned drove launched automated streamlined consolidated '
  + 'communicated presented shared partnered collaborated coordinated supported produced prepared maintained improved optimized '
  + 'transferred transferring moved moving loading loaded processed processing ran running wrote written reviewed organized planned '
  + 'tracked analyzed reported reporting work worked team teams data engineered transfer delivered deliver').split(' '));
const STOP = new Set('that this these those which who also then than more most very well over under weekly monthly daily nightly'.split(' '));

const stem = (w) => w.toLowerCase().replace(/[^a-z0-9+#]/g, '').replace(/(ing|ed|es|s)$/, '').slice(0, 6);

// Content words in `after` that are not in the original line or the allowed job terms.
export function newDetailWords(after, original, allowedTerms = []) {
  const known = new Set([original, ...allowedTerms].join(' ').split(/[^A-Za-z0-9+#]+/).filter(Boolean).map(stem));
  return [...new Set(String(after).split(/[^A-Za-z0-9+#]+/).filter((w) => w.length >= 4 && !/^\d/.test(w)))]
    .filter((w) => !NEUTRAL.has(w.toLowerCase()) && !STOP.has(w.toLowerCase()) && !known.has(stem(w)));
}
