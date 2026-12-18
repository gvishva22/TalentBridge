# TalentBridge — Job Recruitment & Freelance Marketplace

TalentBridge is a full-stack, production-ready job recruitment and freelance marketplace platform inspired by LinkedIn Jobs, Indeed, Naukri, Foundit, and Upwork. It connects job seekers, recruiters, verified companies, freelance professionals, and platform administrators in one unified marketplace.

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Backend:** Node.js, Next.js API Route Handlers, Zod request validation
- **Database & Auth:** Supabase (PostgreSQL, Row Level Security, Supabase Auth with Email/Password, Google OAuth, Forgot/Reset Password)
- **File Storage:** Supabase Storage (`resumes` private bucket, `avatars` and `company-logos` public buckets)
- **Out-of-the-Box Local Mode:** Automatically activates a persistent local JSON + file upload store (`.data/`) when Supabase environment variables are not yet configured, allowing immediate testing of every feature and user role.

---

## Features Implemented

### 1. Three Role-Based Account Systems
- **Job Seeker (`/dashboard/candidate`):** Profile completion percentage, profile picture & PDF resume uploads, education & work experience history, technical/professional skills, expected salary, preferred locations, career interests, application pipeline tracking (`Applied`, `Application viewed`, `Shortlisted`, `Interview scheduled`, `Rejected`, `Hired`), saved jobs, interview invitations, and smart recommended jobs.
- **Recruiter (`/dashboard/recruiter`):** Overview metrics, post/edit/pause/delete job vacancies, searchable & filterable applicant management table, private PDF resume downloads, candidate shortlisting/rejection, interview scheduling, direct candidate messaging, and company profile + logo management.
- **Administrator (`/dashboard/admin`):** Platform statistics, user account activation/suspension, company verification badges, job listing moderation, and spam/fake job report resolution.

### 2. Job Search, Details & Application Workflow
- **Homepage (`/`):** Hero search bar (keyword, location, experience level), popular job categories, tabbed Latest/Trending/Remote opportunities, featured companies, recently posted jobs, freelance marketplace callout, and career resources.
- **Job Search (`/jobs`):** Full filtering by keyword, company name, location, salary range, experience level, employment type (`Full-time`, `Part-time`, `Internship`, `Contract`, `Freelance`), work mode (`Work from office`, `Remote`, `Hybrid`), education qualification, skill, and date posted, with sorting and pagination.
- **Job Details (`/jobs/[id]`):** Complete role breakdown, company card, Save Job, Share Job, Report Job modal, and multi-step **Apply Now** modal (auth check, profile summary, PDF resume upload/selection, cover letter, screening questions, duplicate application prevention).

### 3. Smart Job Recommendation System
- Scores active jobs across 6 weighted dimensions: skills overlap, career interests/category, experience years, preferred location/remote mode, expected salary, and education qualification.
- Clearly labels each score as an **Estimated Match** percentage alongside match reasons.

### 4. Freelance Marketplace (`/freelance`)
- Freelancers can create service profiles (hourly rate, skills, availability, portfolio links).
- Clients can post fixed-price or hourly projects with budgets, required skills, and deadlines.
- Freelancers can browse projects and submit proposals; clients can review, shortlist, accept, or reject proposals and message freelancers directly.

### 5. Company Profiles (`/companies` & `/companies/[slug]`)
- Dedicated company pages displaying verified status, logo, industry, size, website, headquarters, office locations, about section, and active job vacancies.

---

## Database Schema (Supabase PostgreSQL)

All 16 relational tables, triggers, indexes, Row Level Security (RLS) policies, and Storage bucket policies are defined in [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql):

- `users`
- `candidate_profiles`
- `recruiter_profiles`
- `companies`
- `jobs`
- `job_skills`
- `applications`
- `resumes`
- `saved_jobs`
- `notifications`
- `interviews`
- `freelancer_profiles`
- `projects`
- `proposals`
- `messages`
- `reports`

---

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your Supabase project credentials in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Note:** If you leave `.env.local` unconfigured, TalentBridge runs in **Local Demo Mode** using `.data/talentbridge-db.json` so you can test every feature immediately.

### 3. Provision Supabase Database & Storage (For Production / Live Supabase)

1. Open your Supabase Dashboard → **SQL Editor**.
2. Run [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).
3. Run [`supabase/seed.sql`](supabase/seed.sql) to populate sample companies.
4. In **Authentication → Providers**, enable **Email** and **Google** OAuth, and add `http://localhost:3000/api/auth/callback` (and your production URL) to **Redirect URLs**.

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Demo Accounts (Local Mode)

On `/login`, you can click any of the instant demo sign-in buttons or use:
- **Job Seeker:** `maya.lin@example.com` / `Demo@123`
- **Recruiter:** `elena.rostova@stripeflow.example.com` / `Demo@123`
- **Administrator:** `admin@talentbridge.io` / `Admin@123`

---

## Verification Commands

```bash
npm run typecheck
npm run build
npm test
```

---

## Deployment (Vercel + Supabase)

1. Push this repository to GitHub.
2. Import the project in [Vercel](https://vercel.com).
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_APP_URL` (your Vercel production domain) in Vercel Environment Variables.
4. Add `https://your-domain.vercel.app/api/auth/callback` and `https://your-domain.vercel.app/reset-password` to your Supabase Authentication Redirect URLs.
5. Deploy!
