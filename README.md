# TailorAI

**Present your real experience in the language of the job, and track every application.**

Paste your resume and a job posting. TailorAI measures your fit, rewrites your strongest lines in the employer's terms, cites the original line for every change, and **never adds experience you don't have**. Save each job to a tracker and follow it from Saved to Offer.

Free to run: uses Groq's free AI tier. No sign-up for users, no database.

---

## What it does

| Screen | Features |
|---|---|
| **Tailor** | Starts empty. Paste your resume (remembered on your device) and a job posting, or try one of 3 example resumes and 3 example job postings (examples are never saved as yours) |
| **Results** | **Before → after match score** · **Evidence map** (each requirement → the resume line that proves it: Proven / Related / Not claimed) · **Tailored lines**, each verified against its original · **Interview prep** tied to your real lines · **Cover letter** on demand · token meter |
| **Tracker** | All saved applications · status (Saved → Applied → Interview → Offer / Rejected) · follow-up dates · cover letter any time · search, location and status filters · totals |

## How it works

```
Resume + job posting
   │
   ▼
1. Reader agent (AI) ....... job requirements + which resume line proves each (proven / related / missing)
2. Score before (code) ..... how many requirements your resume visibly covers (must-haves count double)
3. Writer agent (AI) ....... rewrites 3–5 lines + 3 interview questions, using job terms only where proven
4. Truth check (code) ...... blocks any line with a tool, name, number or skill not in your resume
5. Score after (code) ...... same scoring code on the tailored resume
   │
   ▼
Results → Save to tracker → Cover letter on demand (1 more AI call)
```

**Two AI calls per job.** Everything that must be exact (scores, evidence links, the truth check) is plain code.

### Honesty rules
- The Reader must cite a real line number; any invalid line becomes "Not claimed".
- "Related" is never treated as "Proven" (e.g. BigQuery does not prove Snowflake).
- The Writer may use a job's term only for a requirement proven on that same line.
- The truth check rejects new numbers, tools, names, unproven skills, added outcomes ("reducing manual effort") and rewritten skills lists, and the result shows what was withheld and why.
- Cover letters are checked too, and anything not in the resume is flagged before you send.

## Tech stack

| Layer | Technology |
|---|---|
| App | Next.js 16 (App Router), React 19 |
| AI | **Groq free tier** (OpenAI-compatible API), default model `openai/gpt-oss-120b`; optional Anthropic Claude |
| Logic | Plain JavaScript: scoring, evidence map, truth check |
| Storage | Browser localStorage (resume + tracker), no login |
| Hosting | Vercel (free Hobby plan) |
| Tests | Node.js test runner |

## Setup

1. **Free AI key:** console.groq.com → *API Keys* → create a key. Free tier, no credit card.
2. **Deploy:** vercel.com → *Add New → Project* → import this repo → *Deploy*.
3. **Add the key:** Vercel → *Settings → Environment Variables* → `GROQ_API_KEY` (type: Secret) → *Redeploy*.
4. Check `/api/status`: it should say `"mode": "live", "provider": "groq"`.

Without a key, the app runs in **demo mode** and shows one clearly labelled sample result.

On Groq's free tier, reaching the limit returns a "try again in a minute" message, never a charge.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # scoring, truth check and pipeline tests
```

Create `.env.local` from `.env.example`.

## Project layout

```
app/page.js              Tailor, Results and Tracker screens
app/api/tailor/          POST: Reader → score → Writer → truth check → score
app/api/letter/          POST: cover letter on demand (checked against the resume)
app/api/status/          GET: which AI provider is active (never shows keys)
app/api/selftest/        GET: one real tailoring on the sample resume (checks the live AI)
lib/agents.js            Reader and Writer prompts
lib/score.js             match score (plain code)
lib/truth.js             truth check (plain code)
lib/groq.js, claude.js   AI providers; lib/llm.js picks one
lib/demo.js              demo-mode sample
lib/examples.js          example resumes and job postings (fictional)
test/                    tests
```

## Limits (prototype)

- Resume and tracker live in one browser; clearing site data removes them.
- Plain-text resumes only (no PDF upload yet).
- The match score measures visible coverage of the job's requirements. It is not a hiring prediction.
- Free-tier rate limits apply (Groq: per-minute and per-day caps).
