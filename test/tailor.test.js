import { test } from 'node:test';
import assert from 'node:assert/strict';
import { numberLines, hasTerm, namesIn } from '../lib/text.js';
import { matchScore } from '../lib/score.js';
import { checkLine } from '../lib/truth.js';
import { tailor, coverLetter, InputError } from '../lib/pipeline.js';
import { demoResult, SAMPLE_RESUME, SAMPLE_JOB } from '../lib/demo.js';
import { costOf } from '../lib/claude.js';

const lines = numberLines(SAMPLE_RESUME);
const lineText = (n) => lines.find((l) => l.n === n).text;

test('numbers lines and finds whole terms only', () => {
  assert.equal(lines.length, 7);
  assert.equal(lines[2].n, 3);
  assert.ok(hasTerm('Automated reports with SQL and Python', 'sql'));
  assert.ok(!hasTerm('NoSQL databases', 'SQL'));
  assert.deepEqual(namesIn('Built pipelines in Airflow and dbt for Northwind'), ['Airflow', 'Northwind']);
});

test('match score weights must-haves double', () => {
  const reqs = [{ skill: 'SQL', kind: 'must', terms: [] }, { skill: 'dbt', kind: 'nice', terms: [] }];
  assert.equal(matchScore(reqs, 'I use SQL daily').pct, 67);
  assert.equal(matchScore(reqs, 'SQL and dbt').pct, 100);
});

test('truth check blocks invented tools and numbers, allows proven job terms', () => {
  const resumeText = SAMPLE_RESUME;
  const ok = checkLine({ after: 'Built nightly ETL pipelines loading claims data into the reporting warehouse', original: lineText(3), resumeText, allowedTerms: ['ETL pipelines', 'ETL'], missingTerms: ['Airflow', 'dbt'] });
  assert.equal(ok.ok, true, ok.problems.join());
  const tool = checkLine({ after: 'Built nightly pipelines in Airflow loading claims data', original: lineText(3), resumeText, allowedTerms: [], missingTerms: ['Airflow'] });
  assert.equal(tool.ok, false);
  const num = checkLine({ after: 'Automated 12 weekly KPI reports with SQL and Python', original: lineText(5), resumeText, allowedTerms: [], missingTerms: [] });
  assert.equal(num.ok, false);
  assert.match(num.problems.join(), /12/);
  const keepNum = checkLine({ after: 'Consolidated 3 legacy patient databases into one dataset', original: lineText(6), resumeText, allowedTerms: [], missingTerms: [] });
  assert.equal(keepNum.ok, true, keepNum.problems.join());
});

// A fake Claude that answers like the real agents would, including one dishonest line.
function fakeClaude({ role }) {
  if (role === 'reader') {
    return Promise.resolve({ tokens: 900, cost: 0.0002, json: {
      title: 'Analytics Engineer',
      requirements: [
        { skill: 'SQL', kind: 'must', terms: [] },
        { skill: 'ETL pipelines', kind: 'must', terms: ['ETL', 'data pipelines'] },
        { skill: 'Stakeholder communication', kind: 'must', terms: ['stakeholders', 'communicated'] },
        { skill: 'Airflow', kind: 'nice', terms: [] }
      ],
      evidence: [
        { skill: 'SQL', status: 'proven', line: 5, note: 'exact' },
        { skill: 'ETL pipelines', status: 'proven', line: 3, note: 'same work' },
        { skill: 'Stakeholder communication', status: 'proven', line: 4, note: 'reports to leadership' },
        { skill: 'Airflow', status: 'proven', line: 99, note: 'bad line number' }
      ]
    } });
  }
  return Promise.resolve({ tokens: 1400, cost: 0.004, json: {
    bullets: [
      { line: 3, after: 'Built nightly ETL pipelines loading claims data into the reporting warehouse' },
      { line: 4, after: 'Communicated monthly cost insights to the finance leadership team' },
      { line: 5, after: 'Automated weekly KPI reporting in SQL, Python and Airflow for 40 stakeholders' },
      { line: 42, after: 'Led a team of 10 engineers' }
    ],
    questions: [{ q: 'Describe a pipeline you built.', line: 3, a: 'Use the nightly claims flow.' }, { q: 'Bad', line: 77, a: 'x' }]
  } });
}

test('truth check blocks added outcomes and rewritten skills lists (seen in a real model run)', () => {
  const resumeText = SAMPLE_RESUME;
  assert.equal(checkLine({ after: 'Automated weekly KPI reports using SQL and Python, reducing manual effort.', original: lineText(5), resumeText }).ok, false);
  assert.equal(checkLine({ after: 'Leveraged SQL, Python, and BigQuery to develop analytical dashboards in Tableau.', original: lineText(7), resumeText }).ok, false);
  assert.equal(checkLine({ after: 'Automated weekly KPI reports using SQL, enhancing data delivery.', original: lineText(5), resumeText }).ok, false);
  assert.equal(checkLine({ after: 'Delivered monthly cost reports to finance leadership, facilitating stakeholder communication.', original: lineText(4), resumeText, allowedTerms: ['stakeholder communication'] }).ok, true);
  assert.equal(checkLine({ after: 'Engineered nightly ETL pipelines to transfer claims data into the reporting warehouse.', original: lineText(3), resumeText, allowedTerms: ['ETL pipelines', 'ETL'] }).ok, true);
  assert.equal(checkLine({ after: 'Implemented nightly ETL pipelines to transfer claims data into the reporting warehouse.', original: lineText(3), resumeText, allowedTerms: ['ETL pipelines', 'ETL'] }).ok, true);
});

test('full pipeline: verified lines kept, dishonest line held back, scores computed in code', async () => {
  const r = await tailor({ resume: SAMPLE_RESUME, job: SAMPLE_JOB, company: 'Northwind Labs', role: 'Analytics Engineer' }, fakeClaude);
  assert.equal(r.usage.calls, 2);
  assert.equal(r.usage.tokens, 2300);
  assert.deepEqual(r.bullets.map((b) => b.line), [3, 4]);
  assert.equal(r.heldBack.length, 1);
  assert.match(r.heldBack[0].problems.join(' '), /Airflow|40/);
  const airflow = r.evidence.find((e) => e.skill === 'Airflow');
  assert.equal(airflow.status, 'missing');
  assert.equal(airflow.line, null);
  assert.ok(r.after > r.before, `${r.before} -> ${r.after}`);
  assert.equal(r.questions.length, 1);
  assert.ok(!r.bullets.some((b) => /Airflow|10 engineers/.test(b.after)));
});

test('input validation and cover letter flags', async () => {
  await assert.rejects(tailor({ resume: 'short', job: SAMPLE_JOB }, fakeClaude), InputError);
  const letter = await coverLetter({ resume: SAMPLE_RESUME, company: 'N', role: 'R', bullets: [], missing: ['Airflow'] },
    () => Promise.resolve({ text: 'I built pipelines in Airflow for 12 teams.', tokens: 300, cost: 0.003 }));
  assert.ok(letter.flags.some((f) => /Airflow/.test(f)));
  assert.ok(letter.flags.some((f) => /12/.test(f)));
});

test('demo result is consistent with the scoring code and costs are computed', () => {
  const d = demoResult();
  assert.ok(d.after > d.before);
  assert.ok(Math.abs(costOf('claude-haiku-5-5', { input_tokens: 1_000_000 }) - 0.10) < 1e-9);
  assert.ok(Math.abs(costOf('claude-sonnet-5-5', { output_tokens: 1_000_000 }) - 10) < 1e-9);
});
