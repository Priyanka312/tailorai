// Example resumes and job postings for trying TailorAI. All people and companies are fictional.

export const EXAMPLE_RESUMES = [
  {
    id: 'data-analyst',
    label: 'Data analyst (Jordan Lee)',
    text: `Jordan Lee — Data Analyst
Riverside Health, 2022–present
Built nightly data flows moving claims data into the reporting warehouse
Created monthly cost reports for the finance leadership team
Automated weekly KPI reports with SQL and Python
Cleaned and merged 3 legacy patient databases
Skills: SQL, Python, BigQuery, Excel, Tableau`
  },
  {
    id: 'software-engineer',
    label: 'Software engineer (Sam Ortiz)',
    text: `Sam Ortiz — Software Engineer
Brightline Payments, 2021–present
Built REST APIs in Node.js for the merchant onboarding service
Wrote unit and integration tests that raised coverage from 55% to 82%
Moved the checkout service from a single server to Docker containers on AWS
Reviewed pull requests and mentored 2 junior developers
Fixed production incidents as part of a weekly on-call rotation
Skills: JavaScript, TypeScript, Node.js, PostgreSQL, Docker, AWS`
  },
  {
    id: 'marketing',
    label: 'Marketing coordinator (Priya Nair)',
    text: `Priya Nair — Marketing Coordinator
Willow & Pine Home Goods, 2023–present
Planned and sent a weekly email newsletter to 40,000 subscribers
Wrote product descriptions and blog posts for the online store
Ran Instagram and Facebook ad campaigns with a monthly budget of $5,000
Tracked campaign results in Google Analytics and shared a monthly summary with the sales team
Organized 2 in-store launch events with local partners
Skills: Mailchimp, Google Analytics, Canva, Meta Ads Manager, copywriting`
  }
];

export const EXAMPLE_JOBS = [
  {
    id: 'analytics-engineer',
    label: 'Analytics Engineer · Northwind Labs',
    company: 'Northwind Labs', role: 'Analytics Engineer', place: 'Remote (US)',
    text: `Analytics Engineer — Northwind Labs (Remote, US)
We are hiring an Analytics Engineer to build reliable data pipelines and share insights with business teams.
Must have: SQL, ETL pipelines, data modeling, stakeholder communication.
Nice to have: dbt, Snowflake, Airflow.`
  },
  {
    id: 'backend-engineer',
    label: 'Backend Engineer · Harborview Health Tech',
    company: 'Harborview Health Tech', role: 'Backend Engineer', place: 'New York',
    text: `Backend Engineer — Harborview Health Tech (New York, hybrid)
You will design and build APIs that power our patient scheduling platform.
Requirements: 3+ years building backend services, Node.js or Python, relational databases such as PostgreSQL, automated testing, cloud deployment (AWS or GCP).
Nice to have: Kubernetes, GraphQL, experience in healthcare or other regulated industries.`
  },
  {
    id: 'marketing-specialist',
    label: 'Digital Marketing Specialist · Cedar Lane Outdoor',
    company: 'Cedar Lane Outdoor', role: 'Digital Marketing Specialist', place: 'Philadelphia',
    text: `Digital Marketing Specialist — Cedar Lane Outdoor (Philadelphia)
Join our team to grow online sales through email, social and paid campaigns.
Must have: email marketing, paid social advertising, campaign reporting and analytics, strong copywriting.
Nice to have: SEO, HubSpot, A/B testing.`
  }
];

export const isExampleResume = (text) => EXAMPLE_RESUMES.some((r) => r.text.trim() === String(text || '').trim());
