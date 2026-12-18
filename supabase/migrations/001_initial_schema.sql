-- TalentBridge Full Database Schema, RLS Policies, Storage Buckets, and Triggers
-- Run this migration in your Supabase SQL Editor or via `supabase db push`

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. ENUMS & HELPER FUNCTIONS
-- ============================================================================

CREATE TYPE user_role AS ENUM ('candidate', 'recruiter', 'admin');
CREATE TYPE experience_level_type AS ENUM ('Entry', 'Mid', 'Senior', 'Lead', 'Executive');
CREATE TYPE employment_type_enum AS ENUM ('Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance');
CREATE TYPE work_mode_enum AS ENUM ('Work from office', 'Remote', 'Hybrid');
CREATE TYPE job_status_enum AS ENUM ('pending_approval', 'active', 'paused', 'closed', 'rejected');
CREATE TYPE application_status_enum AS ENUM (
  'Applied',
  'Application viewed',
  'Shortlisted',
  'Interview scheduled',
  'Rejected',
  'Hired'
);
CREATE TYPE interview_type_enum AS ENUM ('Video', 'Phone', 'On-site', 'Technical');
CREATE TYPE interview_status_enum AS ENUM ('Scheduled', 'Completed', 'Cancelled', 'Rescheduled');
CREATE TYPE project_budget_type AS ENUM ('Fixed', 'Hourly');
CREATE TYPE project_status_enum AS ENUM ('Open', 'In Progress', 'Completed', 'Closed');
CREATE TYPE proposal_status_enum AS ENUM ('Submitted', 'Shortlisted', 'Accepted', 'Rejected');
CREATE TYPE report_status_enum AS ENUM ('Pending', 'Reviewed', 'Resolved', 'Dismissed');

-- ============================================================================
-- 2. CORE TABLES
-- ============================================================================

-- 1. users (mirrors auth.users)
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'candidate',
  avatar_url TEXT,
  phone TEXT,
  headline TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. candidate_profiles
CREATE TABLE public.candidate_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  bio TEXT,
  location TEXT,
  preferred_locations TEXT[] NOT NULL DEFAULT '{}',
  expected_salary_min INTEGER,
  expected_salary_max INTEGER,
  salary_currency TEXT NOT NULL DEFAULT 'USD',
  experience_years INTEGER NOT NULL DEFAULT 0,
  current_title TEXT,
  education JSONB NOT NULL DEFAULT '[]'::jsonb,
  experience JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills TEXT[] NOT NULL DEFAULT '{}',
  career_interests TEXT[] NOT NULL DEFAULT '{}',
  portfolio_url TEXT,
  linkedin_url TEXT,
  github_url TEXT,
  open_to_work BOOLEAN NOT NULL DEFAULT TRUE,
  profile_completion INTEGER NOT NULL DEFAULT 0 CHECK (profile_completion >= 0 AND profile_completion <= 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. companies
CREATE TABLE public.companies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  tagline TEXT,
  description TEXT,
  industry TEXT NOT NULL,
  company_size TEXT NOT NULL DEFAULT '51-200',
  website TEXT,
  headquarters TEXT,
  office_locations TEXT[] NOT NULL DEFAULT '{}',
  founded_year INTEGER,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verified_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. recruiter_profiles
CREATE TABLE public.recruiter_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES public.companies(id) ON DELETE SET NULL,
  title TEXT,
  department TEXT,
  is_primary_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. jobs
CREATE TABLE public.jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recruiter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  responsibilities TEXT[] NOT NULL DEFAULT '{}',
  requirements TEXT[] NOT NULL DEFAULT '{}',
  benefits TEXT[] NOT NULL DEFAULT '{}',
  education_qualification TEXT NOT NULL DEFAULT 'Bachelor''s Degree',
  experience_level experience_level_type NOT NULL DEFAULT 'Mid',
  experience_min_years INTEGER NOT NULL DEFAULT 0,
  experience_max_years INTEGER,
  employment_type employment_type_enum NOT NULL DEFAULT 'Full-time',
  work_mode work_mode_enum NOT NULL DEFAULT 'Hybrid',
  location TEXT NOT NULL,
  salary_min INTEGER,
  salary_max INTEGER,
  salary_currency TEXT NOT NULL DEFAULT 'USD',
  application_deadline DATE,
  status job_status_enum NOT NULL DEFAULT 'active',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_trending BOOLEAN NOT NULL DEFAULT FALSE,
  views_count INTEGER NOT NULL DEFAULT 0,
  applications_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. job_skills
CREATE TABLE public.job_skills (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  is_required BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE(job_id, skill_name)
);

-- 7. resumes
CREATE TABLE public.resumes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_url TEXT,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'application/pdf',
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. applications
CREATE TABLE public.applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  resume_url TEXT,
  resume_name TEXT,
  cover_letter TEXT,
  screening_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  status application_status_enum NOT NULL DEFAULT 'Applied',
  recruiter_notes TEXT,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(job_id, candidate_id)
);

-- 9. saved_jobs
CREATE TABLE public.saved_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, job_id)
);

-- 10. interviews
CREATE TABLE public.interviews (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  application_id UUID NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  recruiter_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 45,
  interview_type interview_type_enum NOT NULL DEFAULT 'Video',
  meeting_link TEXT,
  location TEXT,
  notes TEXT,
  status interview_status_enum NOT NULL DEFAULT 'Scheduled',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. freelancer_profiles
CREATE TABLE public.freelancer_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  tagline TEXT,
  bio TEXT,
  hourly_rate INTEGER NOT NULL DEFAULT 50,
  currency TEXT NOT NULL DEFAULT 'USD',
  skills TEXT[] NOT NULL DEFAULT '{}',
  categories TEXT[] NOT NULL DEFAULT '{}',
  portfolio_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  availability TEXT NOT NULL DEFAULT 'Available',
  completed_projects INTEGER NOT NULL DEFAULT 0,
  rating NUMERIC(3,2) NOT NULL DEFAULT 5.00,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. projects (Freelance Marketplace)
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  budget_min INTEGER NOT NULL,
  budget_max INTEGER NOT NULL,
  budget_type project_budget_type NOT NULL DEFAULT 'Fixed',
  currency TEXT NOT NULL DEFAULT 'USD',
  skills_required TEXT[] NOT NULL DEFAULT '{}',
  deadline DATE,
  experience_level experience_level_type NOT NULL DEFAULT 'Mid',
  status project_status_enum NOT NULL DEFAULT 'Open',
  proposals_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. proposals
CREATE TABLE public.proposals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  freelancer_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  cover_letter TEXT NOT NULL,
  bid_amount INTEGER NOT NULL,
  delivery_days INTEGER NOT NULL,
  status proposal_status_enum NOT NULL DEFAULT 'Submitted',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, freelancer_id)
);

-- 14. notifications
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. messages
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subject TEXT,
  body TEXT NOT NULL,
  related_job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  related_project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 16. reports
CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  reporter_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT,
  status report_status_enum NOT NULL DEFAULT 'Pending',
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 3. INDEXES
-- ============================================================================

CREATE INDEX idx_jobs_status_created ON public.jobs(status, created_at DESC);
CREATE INDEX idx_jobs_company_id ON public.jobs(company_id);
CREATE INDEX idx_jobs_recruiter_id ON public.jobs(recruiter_id);
CREATE INDEX idx_jobs_work_mode ON public.jobs(work_mode);
CREATE INDEX idx_jobs_employment_type ON public.jobs(employment_type);
CREATE INDEX idx_job_skills_skill ON public.job_skills(skill_name);
CREATE INDEX idx_applications_job_id ON public.applications(job_id);
CREATE INDEX idx_applications_candidate_id ON public.applications(candidate_id);
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_messages_recipient ON public.messages(recipient_id, is_read, created_at DESC);
CREATE INDEX idx_projects_status ON public.projects(status, created_at DESC);

-- ============================================================================
-- 4. FUNCTIONS & TRIGGERS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_candidate_profiles_updated_at BEFORE UPDATE ON public.candidate_profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_companies_updated_at BEFORE UPDATE ON public.companies FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_recruiter_profiles_updated_at BEFORE UPDATE ON public.recruiter_profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_jobs_updated_at BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_applications_updated_at BEFORE UPDATE ON public.applications FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_freelancer_profiles_updated_at BEFORE UPDATE ON public.freelancer_profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_proposals_updated_at BEFORE UPDATE ON public.proposals FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER trg_reports_updated_at BEFORE UPDATE ON public.reports FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create public.users row when a user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER AS $$
DECLARE
  v_role user_role;
  v_name TEXT;
BEGIN
  v_role := COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'candidate');
  v_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));

  INSERT INTO public.users (id, email, full_name, role, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    v_name,
    v_role,
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  IF v_role = 'candidate' THEN
    INSERT INTO public.candidate_profiles (user_id, profile_completion)
    VALUES (NEW.id, 15)
    ON CONFLICT (user_id) DO NOTHING;
  ELSIF v_role = 'recruiter' THEN
    INSERT INTO public.recruiter_profiles (user_id, title)
    VALUES (NEW.id, 'Talent Acquisition Specialist')
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Maintain applications_count on jobs
CREATE OR REPLACE FUNCTION public.sync_job_applications_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.jobs SET applications_count = applications_count + 1 WHERE id = NEW.job_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.jobs SET applications_count = GREATEST(0, applications_count - 1) WHERE id = OLD.job_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_applications_count
  AFTER INSERT OR DELETE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.sync_job_applications_count();

-- Maintain proposals_count on projects
CREATE OR REPLACE FUNCTION public.sync_project_proposals_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.projects SET proposals_count = proposals_count + 1 WHERE id = NEW.project_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.projects SET proposals_count = GREATEST(0, proposals_count - 1) WHERE id = OLD.project_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_proposals_count
  AFTER INSERT OR DELETE ON public.proposals
  FOR EACH ROW EXECUTE FUNCTION public.sync_project_proposals_count();

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruiter_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.freelancer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- users policies
CREATE POLICY "Users can view public profiles" ON public.users FOR SELECT USING (TRUE);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id OR public.is_admin());

-- candidate_profiles policies
CREATE POLICY "Candidates and recruiters can read candidate profiles"
  ON public.candidate_profiles FOR SELECT
  USING (
    auth.uid() = user_id
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role = 'recruiter')
  );
CREATE POLICY "Candidates manage own profile"
  ON public.candidate_profiles FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- companies policies
CREATE POLICY "Anyone can view companies" ON public.companies FOR SELECT USING (TRUE);
CREATE POLICY "Recruiters and admins can create companies"
  ON public.companies FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Company creator, attached recruiter, or admin can update company"
  ON public.companies FOR UPDATE
  USING (
    created_by = auth.uid()
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.recruiter_profiles rp
      WHERE rp.user_id = auth.uid() AND rp.company_id = companies.id
    )
  );

-- recruiter_profiles policies
CREATE POLICY "Anyone can view recruiter profiles" ON public.recruiter_profiles FOR SELECT USING (TRUE);
CREATE POLICY "Recruiters manage own profile"
  ON public.recruiter_profiles FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- jobs policies
CREATE POLICY "Public can view active jobs; owners and admins view all"
  ON public.jobs FOR SELECT
  USING (status = 'active' OR recruiter_id = auth.uid() OR public.is_admin());
CREATE POLICY "Recruiters and admins can create jobs"
  ON public.jobs FOR INSERT
  WITH CHECK (
    auth.uid() = recruiter_id
    AND EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('recruiter', 'admin'))
  );
CREATE POLICY "Job owners and admins can update jobs"
  ON public.jobs FOR UPDATE
  USING (recruiter_id = auth.uid() OR public.is_admin());
CREATE POLICY "Job owners and admins can delete jobs"
  ON public.jobs FOR DELETE
  USING (recruiter_id = auth.uid() OR public.is_admin());

-- job_skills policies
CREATE POLICY "Anyone can view job skills" ON public.job_skills FOR SELECT USING (TRUE);
CREATE POLICY "Job owners and admins manage job skills"
  ON public.job_skills FOR ALL
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = job_skills.job_id AND j.recruiter_id = auth.uid())
  );

-- resumes policies (strictly private to owner + recruiters of jobs candidate applied to + admin)
CREATE POLICY "Candidates view own resumes and recruiters view applicant resumes"
  ON public.resumes FOR SELECT
  USING (
    auth.uid() = user_id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.applications a
      JOIN public.jobs j ON j.id = a.job_id
      WHERE a.resume_id = resumes.id AND j.recruiter_id = auth.uid()
    )
  );
CREATE POLICY "Candidates manage own resumes"
  ON public.resumes FOR ALL
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- applications policies
CREATE POLICY "Candidates view own applications and recruiters view their job applications"
  ON public.applications FOR SELECT
  USING (
    candidate_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = applications.job_id AND j.recruiter_id = auth.uid())
  );
CREATE POLICY "Candidates can submit applications"
  ON public.applications FOR INSERT
  WITH CHECK (candidate_id = auth.uid());
CREATE POLICY "Recruiters and admins can update application status"
  ON public.applications FOR UPDATE
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.jobs j WHERE j.id = applications.job_id AND j.recruiter_id = auth.uid())
  );

-- saved_jobs policies
CREATE POLICY "Users manage own saved jobs"
  ON public.saved_jobs FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- interviews policies
CREATE POLICY "Participants and admins view interviews"
  ON public.interviews FOR SELECT
  USING (candidate_id = auth.uid() OR recruiter_id = auth.uid() OR public.is_admin());
CREATE POLICY "Recruiters manage interviews"
  ON public.interviews FOR ALL
  USING (recruiter_id = auth.uid() OR public.is_admin())
  WITH CHECK (recruiter_id = auth.uid() OR public.is_admin());

-- freelancer_profiles policies
CREATE POLICY "Anyone can view freelancer profiles" ON public.freelancer_profiles FOR SELECT USING (TRUE);
CREATE POLICY "Freelancers manage own profile"
  ON public.freelancer_profiles FOR ALL
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- projects policies
CREATE POLICY "Anyone can view open projects" ON public.projects FOR SELECT USING (TRUE);
CREATE POLICY "Authenticated users create projects"
  ON public.projects FOR INSERT
  WITH CHECK (client_id = auth.uid());
CREATE POLICY "Project owners and admins update projects"
  ON public.projects FOR UPDATE
  USING (client_id = auth.uid() OR public.is_admin());

-- proposals policies
CREATE POLICY "Freelancers view own proposals and project owners view project proposals"
  ON public.proposals FOR SELECT
  USING (
    freelancer_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.projects p WHERE p.id = proposals.project_id AND p.client_id = auth.uid())
  );
CREATE POLICY "Freelancers create proposals"
  ON public.proposals FOR INSERT
  WITH CHECK (freelancer_id = auth.uid());
CREATE POLICY "Project owners update proposal status"
  ON public.proposals FOR UPDATE
  USING (
    freelancer_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.projects p WHERE p.id = proposals.project_id AND p.client_id = auth.uid())
  );

-- notifications policies
CREATE POLICY "Users manage own notifications"
  ON public.notifications FOR ALL
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR auth.uid() IS NOT NULL);

-- messages policies
CREATE POLICY "Sender and recipient view messages"
  ON public.messages FOR SELECT
  USING (sender_id = auth.uid() OR recipient_id = auth.uid() OR public.is_admin());
CREATE POLICY "Authenticated users send messages"
  ON public.messages FOR INSERT
  WITH CHECK (sender_id = auth.uid());
CREATE POLICY "Recipients mark messages read"
  ON public.messages FOR UPDATE
  USING (recipient_id = auth.uid());

-- reports policies
CREATE POLICY "Reporters and admins view reports"
  ON public.reports FOR SELECT
  USING (reporter_id = auth.uid() OR public.is_admin());
CREATE POLICY "Authenticated users submit reports"
  ON public.reports FOR INSERT
  WITH CHECK (reporter_id = auth.uid());
CREATE POLICY "Admins manage reports"
  ON public.reports FOR UPDATE
  USING (public.is_admin());

-- ============================================================================
-- 6. SUPABASE STORAGE BUCKETS & POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('resumes', 'resumes', false),
  ('avatars', 'avatars', true),
  ('company-logos', 'company-logos', true)
ON CONFLICT (id) DO NOTHING;

-- Resumes: private bucket; owner can upload/read/delete, recruiters can read applicants' resumes
CREATE POLICY "Resume owners can upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'resumes' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Resume owners and authorized recruiters can read"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'resumes'
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR public.is_admin()
      OR EXISTS (
        SELECT 1 FROM public.resumes r
        JOIN public.applications a ON a.resume_id = r.id
        JOIN public.jobs j ON j.id = a.job_id
        WHERE r.file_path = name AND j.recruiter_id = auth.uid()
      )
    )
  );

CREATE POLICY "Resume owners can delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'resumes' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Avatars: public read, owner write
CREATE POLICY "Public can read avatars"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload own avatar"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Company Logos: public read, authenticated write
CREATE POLICY "Public can read company logos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'company-logos');

CREATE POLICY "Authenticated users can upload company logos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'company-logos' AND auth.uid() IS NOT NULL);
