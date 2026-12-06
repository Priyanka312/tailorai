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
