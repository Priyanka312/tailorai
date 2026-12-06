'use client';

import { useEffect, useState } from 'react';
import { SAMPLE_RESUME } from '../lib/demo.js';
import { EXAMPLE_RESUMES, EXAMPLE_JOBS, isExampleResume } from '../lib/examples.js';

const STATUSES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];
const STATUS_COLOR = { Saved: '#5B5F66', Applied: '#12355B', Interview: '#1E6B4A', Offer: '#B83A22', Rejected: '#8E9198' };
const STEPS = ['Reading your resume and the job', 'Measuring your current fit', 'Writing tailored lines', 'Checking every line against your resume'];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const shortDate = (iso) => { if (!iso) return '—'; const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };
const money = (n) => (n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(3)}`);

function load(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } }
function save(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } }

const SAMPLE_APPS = [
  ['Analytics Engineer', 'Northwind Labs', 'Remote (US)', 18, 55, 'Interview'],
  ['Data Analyst II', 'Bluefin Health', 'Philadelphia', 64, 86, 'Applied'],
  ['BI Developer', 'Harbor Retail', 'New York', 51, 72, 'Applied'],
  ['Data Engineer', 'Pinecrest Energy', 'Remote (US)', 47, 63, 'Saved'],
  ['Product Analyst', 'Lumen Learning Co.', 'Remote (US)', 60, 79, 'Interview'],
  ['Reporting Analyst', 'Cedar Mutual', 'New York', 55, 70, 'Rejected'],
  ['Data Analyst', 'Granite Logistics', 'Philadelphia', 62, 80, 'Applied'],
  ['Analytics Engineer', 'Maple Street Bank', 'New York', 66, 88, 'Offer'],
  ['Business Intelligence Analyst', 'Orchard Foods', 'Remote (US)', 57, 74, 'Applied'],
  ['Junior Data Scientist', 'Summit Analytics', 'Philadelphia', 42, 58, 'Saved'],
  ['Data Quality Analyst', 'Riverbend Insurance', 'New York', 59, 71, 'Rejected'],
  ['Operations Analyst', 'Copperline Telecom', 'Remote (US)', 61, 77, 'Applied']
].map(([role, company, place, before, after, status], i) => {
  const d = new Date(); d.setDate(d.getDate() - i);
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return { id: `sample-${i}`, role, company, place, before, after, status, date, follow: '', letter: '', bullets: [], missing: [], sample: true };
});

export default function Home() {
  const [view, setView] = useState('tailor');
  const [resume, setResume] = useState('');
  const [mine, setMine] = useState('');
  const [job, setJob] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [place, setPlace] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState(null);
  const [letter, setLetter] = useState(null);
  const [letterBusy, setLetterBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState('');
  const [apps, setApps] = useState([]);
  const [mode, setMode] = useState(null);

  useEffect(() => {
    // Open with a made-up example so nobody's real resume shows on screen; a saved one is one click away.
    const saved = load('tailorai.resume', '');
    setMine(isExampleResume(saved) ? '' : saved);
    setResume(EXAMPLE_RESUMES[0].text);
    const ej = EXAMPLE_JOBS[0]; setJob(ej.text); setCompany(ej.company); setRole(ej.role); setPlace(ej.place);
    setApps(load('tailorai.apps', []));
    fetch('/api/status').then((r) => r.json()).then((j) => setMode(j.mode)).catch(() => {});
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  function updateApps(next) { setApps(next); save('tailorai.apps', next); }

  async function runTailor(e) {
    e.preventDefault();
    setError('');
    if (resume.trim().length < 80) return setError('Paste your full resume first.');
    if (job.trim().length < 80) return setError('Paste the full job posting.');
    if (!isExampleResume(resume)) save('tailorai.resume', resume);
    setBusy(true); setStep(0); setLetter(null); setSaved(false);
    const ticker = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 1400);
    try {
      const res = await fetch('/api/tailor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resume, job, company, role }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || 'Something went wrong.');
      clearInterval(ticker);
      setStep(STEPS.length);
      await wait(400);
      setResult(j);
      setView('results');
    } catch (err) {
      clearInterval(ticker);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function requestLetter({ resumeText, co, ro, bullets, missing }) {
    const res = await fetch('/api/letter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resume: resumeText, company: co, role: ro, bullets, missing }) });
    const j = await res.json();
    if (!res.ok) throw new Error(j.error || 'Could not write the letter.');
    return j;
  }

  async function writeLetterNow() {
    setLetterBusy(true);
    try {
      const missing = result.evidence.filter((x) => x.status !== 'proven').map((x) => x.skill);
      const j = await requestLetter({ resumeText: result.mode === 'demo' ? SAMPLE_RESUME : resume, co: result.company || company, ro: result.role || role, bullets: result.bullets, missing });
      setLetter(j);
    } catch (err) { setLetter({ error: err.message }); }
    setLetterBusy(false);
  }

  function saveToTracker() {
    const entry = {
      id: `app-${Date.now()}`, role: result.role || role || result.title, company: result.company || company || '—', place: place || '—',
      before: result.before, after: result.after, status: 'Saved', date: today(), follow: '',
      letter: letter?.letter || '', bullets: result.bullets, missing: result.evidence.filter((x) => x.status !== 'proven').map((x) => x.skill)
    };
    updateApps([entry, ...apps]);
    setSaved(true);
  }

  async function copy(text, label) {
    try { await navigator.clipboard.writeText(text); setCopied(label); setTimeout(() => setCopied(''), 1600); } catch { setCopied('Copy failed'); }
  }

  return (
    <>
      <header className="hdr">
        <button type="button" className="logo" onClick={() => setView('tailor')}>TailorAI</button>
        <nav className="nav" aria-label="Main">
          <button type="button" aria-current={view !== 'tracker' ? 'page' : undefined} onClick={() => setView(result && view === 'tracker' ? 'results' : 'tailor')}>Tailor</button>
          <button type="button" aria-current={view === 'tracker' ? 'page' : undefined} onClick={() => setView('tracker')}>Tracker{apps.length ? ` (${apps.length})` : ''}</button>
        </nav>
      </header>

      {view === 'tailor' && (
        <TailorView {...{ resume, setResume, job, setJob, company, setCompany, role, setRole, place, setPlace, error, busy, step, runTailor, mode }}
          mine={mine}
          pickResume={(id) => { if (id === '__mine') return setResume(mine); const r = EXAMPLE_RESUMES.find((x) => x.id === id); if (r) setResume(r.text); }}
          pickJob={(id) => { const j = EXAMPLE_JOBS.find((x) => x.id === id); if (j) { setJob(j.text); setCompany(j.company); setRole(j.role); setPlace(j.place); } }} />
      )}
      {view === 'results' && result && (
        <ResultsView {...{ result, letter, letterBusy, writeLetterNow, saveToTracker, saved, copy, copied }}
          edit={() => setView('tailor')} goTracker={() => setView('tracker')} />
      )}
      {view === 'tracker' && (
        <TrackerView apps={apps} updateApps={updateApps} requestLetter={requestLetter} resume={resume} copy={copy} copied={copied}
          loadSamples={() => updateApps([...apps, ...SAMPLE_APPS])} goTailor={() => setView('tailor')} />
      )}
    </>
  );
}

function TailorView({ resume, setResume, job, setJob, company, setCompany, role, setRole, place, setPlace, error, busy, step, runTailor, mode, pickResume, pickJob, mine }) {
  const words = resume.trim() ? resume.trim().split(/\s+/).length : 0;
  return (
    <main className="wrap">
      <div className="intro">
        <h1>Present your real experience in the language of the job.</h1>
        <p>Paste your resume and a job posting. TailorAI measures your fit, rewrites your strongest lines in the employer’s terms, and cites the original line for every change. It never adds experience you don’t have.</p>
      </div>
      {mode === 'demo' && <p className="notice">Demo mode: no AI key is connected yet, so every run shows the same sample result.</p>}

      {!busy && (
        <form onSubmit={runTailor} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="cols">
            <div className="field">
              <div className="field-head">
                <label htmlFor="resume">Your resume</label>
                <span className="small" style={{ color: words && !isExampleResume(resume) ? '#1E6B4A' : undefined }}>{!words ? 'Plain text works best' : isExampleResume(resume) ? `${words} words · example, not saved` : `${words} words · remembered on this device`}</span>
              </div>
              <select aria-label="Try an example resume" value="" onChange={(e) => pickResume(e.target.value)} style={{ minHeight: 36, fontSize: 14, color: '#4A4E55' }}>
                <option value="">Try an example resume…</option>
                {mine && <option value="__mine">My saved resume (this device)</option>}
                {EXAMPLE_RESUMES.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
              <textarea id="resume" value={resume} onChange={(e) => setResume(e.target.value)} placeholder="Paste your resume text here" />
            </div>
            <div className="field">
              <div className="field-head">
                <label htmlFor="job">Job posting</label>
                <span className="small">From LinkedIn or the company’s site</span>
              </div>
              <select aria-label="Try an example job posting" value="" onChange={(e) => pickJob(e.target.value)} style={{ minHeight: 36, fontSize: 14, color: '#4A4E55' }}>
                <option value="">Try an example job posting…</option>
                {EXAMPLE_JOBS.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}
              </select>
              <textarea id="job" value={job} onChange={(e) => setJob(e.target.value)} placeholder="Paste the full job description here" style={{ minHeight: 220 }} />
              <div className="trio">
                <input type="text" aria-label="Company" placeholder="Company" value={company} onChange={(e) => setCompany(e.target.value)} />
                <input type="text" aria-label="Role" placeholder="Role" value={role} onChange={(e) => setRole(e.target.value)} />
                <input type="text" aria-label="Location" placeholder="Location" value={place} onChange={(e) => setPlace(e.target.value)} />
              </div>
            </div>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="bar-row">
            <p className="muted" style={{ margin: 0, fontSize: 13 }}>Two AI calls per job. Every tailored line is checked against your resume before you see it.</p>
            <button type="submit" className="btn">Tailor my resume →</button>
          </div>
        </form>
      )}

      {busy && (
        <section aria-live="polite" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="h2">Tailoring…</h2>
          <ol className="steps">
            {STEPS.map((s, i) => <li key={s} className={i < step ? 'done' : i === step ? 'active' : 'waiting'}><span className="dot" aria-hidden="true" />{s}</li>)}
          </ol>
        </section>
      )}
    </main>
  );
}

function ResultsView({ result, letter, letterBusy, writeLetterNow, saveToTracker, saved, copy, copied, edit, goTracker }) {
  const lift = result.after - result.before;
  const proven = result.evidence.filter((e) => e.status === 'proven').length;
  const notClaimed = result.evidence.filter((e) => e.status === 'missing').length;
  const allLines = result.bullets.map((b) => `• ${b.after}`).join('\n');
  return (
    <main className="wrap">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <button type="button" className="link" style={{ alignSelf: 'flex-start' }} onClick={edit}>← Edit inputs</button>
          <h1 className="title">{result.role || result.title}{result.company ? `, ${result.company}` : ''}</h1>
        </div>
        <span className="small" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {result.mode === 'demo' ? 'Demo mode · sample result · no AI cost' : `This run · ${result.usage.calls} AI calls · ${result.usage.tokens.toLocaleString()} tokens · ${result.usage.cost > 0 ? money(result.usage.cost) : 'free tier, $0'}`}
        </span>
      </div>
      {result.mode === 'demo' && <p className="notice">This is a sample result. Connect a free Groq API key to tailor your own resume.</p>}

      <section className="score" aria-label="Match score">
        <div className="nums">
          <div><span className="lbl">Before</span><span className="before">{result.before}%</span></div>
          <span style={{ fontSize: 28, color: '#F08A6E' }} aria-hidden="true">→</span>
          <div><span className="lbl hot">After tailoring</span><span className="after">{result.after}%</span></div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center' }}>
          <strong style={{ fontSize: 17 }}>{lift > 0 ? `+${lift} points from rewording your real experience` : 'Your resume already uses the job’s language'}</strong>
          <span style={{ fontSize: 14, color: '#D8E1EC' }}>No invented claims. {result.bullets.length} tailored line{result.bullets.length === 1 ? '' : 's'} verified against your resume. {proven} requirement{proven === 1 ? '' : 's'} proven{notClaimed ? `, ${notClaimed} not claimed` : ''}.</span>
          <div className="meter" aria-hidden="true"><span style={{ width: `${result.before}%` }} /><span style={{ width: `${Math.max(0, lift)}%` }} /></div>
        </div>
      </section>

      <section className="sec">
        <div className="sec-head"><h2 className="h2">Evidence map</h2><span className="small">Each requirement, and the line in your resume that proves it</span></div>
        <div className="grid3 thead"><span>Requirement</span><span>Status</span><span>Evidence</span></div>
        {result.evidence.map((e) => (
          <div key={e.skill} className="grid3 row">
            <div style={{ display: 'flex', flexDirection: 'column' }}><strong>{e.skill}</strong><span className="small">{e.kind === 'must' ? 'Must have' : 'Nice to have'}</span></div>
            <span className={`chip ${e.status}`}><i aria-hidden="true" />{e.status === 'proven' ? 'Proven' : e.status === 'related' ? 'Related' : 'Not claimed'}</span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 14, color: e.proof ? undefined : '#8E9198' }}>{e.proof || 'Not in your resume'}</span>
              <span className="small">{e.line ? `Line ${e.line}` : ''}{e.line && e.note ? ' · ' : ''}{e.status === 'missing' ? 'Never added to your resume' : e.note}</span>
            </div>
          </div>
        ))}
      </section>

      <section className="sec">
        <div className="sec-head">
          <h2 className="h2">Tailored lines</h2>
          {result.bullets.length > 0 && <button type="button" className="sm" style={{ borderColor: '#15171A' }} onClick={() => copy(allLines, 'lines')}>{copied === 'lines' ? 'Copied' : 'Copy all'}</button>}
        </div>
        {result.bullets.length === 0
          ? <p className="muted">No lines needed rewording for this job, or none could be improved without adding new facts.</p>
          : <>
            <div className="grid2 thead"><span>Your original line</span><span>Tailored for this job</span></div>
            {result.bullets.map((b) => (
              <div key={b.line} className="grid2 row">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><span className="small">Line {b.line}</span><span className="muted" style={{ fontSize: 14 }}>{b.before}</span></div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}><span className="small" style={{ color: '#1E6B4A' }}>Verified against line {b.line}</span><span>{b.after}</span></div>
              </div>
            ))}
          </>}
        {result.heldBack.length > 0 && (
          <p className="muted" style={{ margin: '10px 0 0', fontSize: 13 }}>
            Truth check withheld {result.heldBack.length} suggestion{result.heldBack.length === 1 ? '' : 's'}: {result.heldBack.map((h) => h.problems[0]).join('; ')}.
          </p>
        )}
      </section>

      {result.questions.length > 0 && (
        <section className="sec">
          <h2 className="h2" style={{ marginBottom: 6 }}>Interview preparation</h2>
          {result.questions.map((q) => (
            <div key={q.q} className="qa row">
              <span className="serif" style={{ fontSize: 17, lineHeight: 1.4 }}>{q.q}</span>
              <span className="muted" style={{ fontSize: 14 }}>Line {q.line}: {q.a}</span>
            </div>
          ))}
        </section>
      )}

      {letter && (
        <section className="sec">
          <div className="sec-head">
            <h2 className="h2">Cover letter</h2>
            {letter.letter && <button type="button" className="sm" style={{ borderColor: '#15171A' }} onClick={() => copy(letter.letter, 'letter')}>{copied === 'letter' ? 'Copied' : 'Copy letter'}</button>}
          </div>
          {letter.error ? <p className="error">{letter.error}</p> : <div className="letter">{letter.letter}</div>}
          {letter.flags?.length > 0 && <p className="notice" style={{ marginTop: 10 }}>Please check before sending: {letter.flags.join(', ')} {letter.flags.length === 1 ? 'is' : 'are'} not in your resume.</p>}
        </section>
      )}

      <div className="bar-row">
        <span className="small">{saved ? 'Saved to your tracker.' : 'Tailored lines are suggestions. Paste the ones you like into your resume.'}</span>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {!letter?.letter && <button type="button" className="btn2" onClick={writeLetterNow} disabled={letterBusy}>{letterBusy ? 'Writing…' : 'Write cover letter'}</button>}
          {saved ? <button type="button" className="btn" onClick={goTracker}>Open tracker</button> : <button type="button" className="btn" onClick={saveToTracker}>Save to tracker</button>}
        </div>
      </div>
    </main>
  );
}

function TrackerView({ apps, updateApps, requestLetter, resume, copy, copied, loadSamples, goTailor }) {
  const [query, setQuery] = useState('');
  const [placeF, setPlaceF] = useState('All locations');
  const [statusF, setStatusF] = useState('All statuses');
  const [open, setOpen] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [err, setErr] = useState('');

  const set = (id, patch) => updateApps(apps.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const count = (s) => apps.filter((a) => a.status === s).length;
  const places = ['All locations', ...[...new Set(apps.map((a) => a.place).filter((p) => p && p !== '—'))].sort()];
  const q = query.trim().toLowerCase();
  const rows = apps
    .filter((a) => placeF === 'All locations' || a.place === placeF)
    .filter((a) => statusF === 'All statuses' || a.status === statusF)
    .filter((a) => !q || `${a.company} ${a.role}`.toLowerCase().includes(q));
  const avg = apps.length ? Math.round(apps.reduce((t, a) => t + a.after, 0) / apps.length) : 0;
  const openApp = apps.find((a) => a.id === open);

  async function writeFor(a) {
    setErr('');
    if (a.sample) { setErr('Sample applications have no tailored lines. Tailor a real job to write its letter.'); return; }
    if (resume.trim().length < 80) { setErr('Your resume is needed. Paste it on the Tailor page first.'); return; }
    setBusyId(a.id);
    try {
      const j = await requestLetter({ resumeText: resume, co: a.company, ro: a.role, bullets: a.bullets, missing: a.missing });
      set(a.id, { letter: j.letter, letterFlags: j.flags || [] });
      setOpen(a.id);
    } catch (e) { setErr(e.message); }
    setBusyId(null);
  }

  if (!apps.length) {
    return (
      <main className="wrap">
        <h1 className="title">Applications</h1>
        <div className="empty">
          <strong>No applications yet.</strong>
          <span className="muted">Tailor a job and click “Save to tracker”, or load sample applications to see how tracking works.</span>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn" onClick={goTailor}>Tailor a job</button>
            <button type="button" className="btn2" onClick={loadSamples}>Load 12 sample applications</button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="wrap wide">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 10 }}>
        <h1 className="title">Applications</h1>
        <span className="small">Saved in this browser · no account needed</span>
      </div>
      <div className="stats">
        <div><span className="small">Tracked</span><b>{apps.length}</b></div>
        <div><span className="small">Applied</span><b>{count('Applied') + count('Interview') + count('Offer') + count('Rejected')}</b></div>
        <div><span className="small">Interviews</span><b>{count('Interview') + count('Offer')}</b></div>
        <div><span className="small">Offers</span><b>{count('Offer')}</b></div>
        <div><span className="small">Avg match after tailoring</span><b>{avg}%</b></div>
      </div>
      <div className="filters">
        <input type="search" aria-label="Search company or role" placeholder="Search company or role" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Location" value={placeF} onChange={(e) => setPlaceF(e.target.value)}>{places.map((p) => <option key={p}>{p}</option>)}</select>
        <select aria-label="Status" value={statusF} onChange={(e) => setStatusF(e.target.value)}>{['All statuses', ...STATUSES].map((s) => <option key={s}>{s}</option>)}</select>
        <span className="small">{rows.length} of {apps.length} shown</span>
      </div>
      {err && <p className="error" role="alert">{err}</p>}
      <div className="table-scroll">
        <table className="tb">
          <thead><tr><th>Role</th><th>Location</th><th>Match</th><th>Saved</th><th>Status</th><th>Follow up</th><th>Cover letter</th><th><span className="small" style={{ position: 'absolute', left: -9999 }}>Remove</span></th></tr></thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td><strong style={{ display: 'block' }}>{a.role}</strong><span className="small">{a.company}{a.sample ? ' · sample' : ''}</span></td>
                <td className="muted" style={{ whiteSpace: 'nowrap' }}>{a.place}</td>
                <td style={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}><span style={{ color: '#8E9198' }}>{a.before}%</span> → <b>{a.after}%</b></td>
                <td className="muted" style={{ whiteSpace: 'nowrap' }}>{shortDate(a.date)}</td>
                <td>
                  <div className="status">
                    {STATUSES.map((s) => {
                      const on = a.status === s;
                      return <button key={s} type="button" className="sm" aria-pressed={on} onClick={() => set(a.id, { status: s })} style={on ? { background: STATUS_COLOR[s], borderColor: STATUS_COLOR[s] } : undefined}>{s}</button>;
                    })}
                  </div>
                </td>
                <td><input type="date" aria-label={`Follow-up date for ${a.company}`} value={a.follow} onChange={(e) => set(a.id, { follow: e.target.value })} style={{ color: a.follow && a.follow <= today() ? '#B83A22' : undefined }} /></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {a.letter
                    ? <button type="button" className="sm" style={{ color: '#1E6B4A' }} onClick={() => setOpen(open === a.id ? null : a.id)}>{open === a.id ? 'Hide letter' : 'View letter'}</button>
                    : <button type="button" className="sm" style={{ borderColor: '#15171A' }} disabled={busyId === a.id} onClick={() => writeFor(a)}>{busyId === a.id ? 'Writing…' : 'Write'}</button>}
                </td>
                <td><button type="button" className="sm" aria-label={`Remove ${a.role} at ${a.company}`} onClick={() => { updateApps(apps.filter((x) => x.id !== a.id)); if (open === a.id) setOpen(null); }}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 && <p className="muted">No applications match these filters.</p>}

      {openApp?.letter && (
        <section className="sec">
          <div className="sec-head">
            <h2 className="h2">Cover letter · {openApp.role}, {openApp.company}</h2>
            <button type="button" className="sm" style={{ borderColor: '#15171A' }} onClick={() => copy(openApp.letter, 'tletter')}>{copied === 'tletter' ? 'Copied' : 'Copy letter'}</button>
          </div>
          <div className="letter">{openApp.letter}</div>
          {openApp.letterFlags?.length > 0 && <p className="notice" style={{ marginTop: 10 }}>Please check before sending: {openApp.letterFlags.join(', ')} not in your resume.</p>}
        </section>
      )}
    </main>
  );
}
