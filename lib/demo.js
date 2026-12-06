// Demo mode: a fixed sample result, shown when no ANTHROPIC_API_KEY is set.
import { numberLines } from './text.js';
import { matchScore, applyBullets } from './score.js';

export const SAMPLE_RESUME = `Jordan Lee — Data Analyst
Riverside Health, 2022–present
Built nightly data flows moving claims data into the reporting warehouse
Created monthly cost reports for the finance leadership team
Automated weekly KPI reports with SQL and Python
Cleaned and merged 3 legacy patient databases
Skills: SQL, Python, BigQuery, Excel, Tableau`;

export const SAMPLE_JOB = `Analytics Engineer — Northwind Labs
We are hiring an Analytics Engineer to build reliable data pipelines and share insights with business teams.
Must have: SQL, ETL pipelines, data modeling, stakeholder communication.
Nice to have: dbt, Snowflake, Airflow.`;

export function demoResult() {
  const lines = numberLines(SAMPLE_RESUME);
  const t = (n) => lines.find((l) => l.n === n)?.text ?? null;
  const evidence = [
    { skill: 'SQL', kind: 'must', status: 'proven', line: 5, note: 'Exact skill' },
    { skill: 'ETL pipelines', kind: 'must', status: 'proven', line: 3, note: 'Same work, employer’s term' },
    { skill: 'Stakeholder communication', kind: 'must', status: 'proven', line: 4, note: 'Skill found in your work' },
    { skill: 'Data modeling', kind: 'must', status: 'related', line: 6, note: 'Related, not identical' },
    { skill: 'Snowflake', kind: 'nice', status: 'related', line: 7, note: 'Comparable cloud warehouse (BigQuery)' },
    { skill: 'dbt', kind: 'nice', status: 'missing', line: null, note: 'Never added to your resume' },
    { skill: 'Airflow', kind: 'nice', status: 'missing', line: null, note: 'Never added to your resume' }
  ].map((e) => ({ ...e, proof: e.line ? t(e.line) : null }));
  const TERMS = { 'ETL pipelines': ['ETL', 'data pipelines'], 'Stakeholder communication': ['stakeholders', 'communicated'], 'Data modeling': ['data model', 'modeled'] };
  const requirements = evidence.map((e) => ({ skill: e.skill, kind: e.kind, terms: TERMS[e.skill] || [] }));
  const bullets = [
    { line: 3, before: t(3), after: 'Built nightly ETL pipelines loading claims data into the reporting warehouse' },
    { line: 5, before: t(5), after: 'Automated weekly KPI reporting with SQL and Python' },
    { line: 4, before: t(4), after: 'Communicated monthly cost insights to the finance leadership team' },
    { line: 6, before: t(6), after: 'Consolidated 3 legacy patient databases into one clean dataset' }
  ];
  return {
    mode: 'demo',
    title: 'Analytics Engineer',
    company: 'Northwind Labs',
    role: 'Analytics Engineer',
    lines,
    requirements,
    evidence,
    before: matchScore(requirements, SAMPLE_RESUME).pct,
    after: matchScore(requirements, applyBullets(lines, bullets)).pct,
    bullets,
    heldBack: [{ line: 7, after: 'Skills: SQL, Python, BigQuery, Snowflake, Airflow', problems: ['“Snowflake” is not in your resume', '“Airflow” is not in your resume'] }],
    questions: [
      { q: 'Walk us through a pipeline you built end to end.', line: 3, a: 'Use the nightly claims data flow: source, schedule, checks, and who relied on the output.' },
      { q: 'How do you explain data to non-technical stakeholders?', line: 4, a: 'Use the monthly cost reports for finance leadership and one decision they made from them.' },
      { q: 'Tell us about cleaning messy data.', line: 6, a: 'Use merging 3 legacy databases: one tricky duplicate problem and how you resolved it.' }
    ],
    usage: { calls: 0, tokens: 0, cost: 0 }
  };
}

export const DEMO_LETTER = `Dear Northwind Labs hiring team,

I am applying for the Analytics Engineer role. At Riverside Health I build nightly data flows that move claims data into our reporting warehouse, and I automated our weekly KPI reports with SQL and Python.

I also prepare monthly cost reports for the finance leadership team, which taught me to turn data into clear answers for business partners. Merging 3 legacy patient databases showed me how much reliable pipelines depend on clean, well-structured data.

I would welcome the chance to bring this experience to your team.

[Your name]`;
