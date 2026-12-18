import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  full_name: z.string().min(2, "Full name is required").max(100),
  role: z.enum(["candidate", "recruiter"]).default("candidate"),
  company_name: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const candidateProfileSchema = z.object({
  full_name: z.string().min(2).max(100).optional(),
  headline: z.string().max(160).nullable().optional(),
  phone: z.string().max(30).nullable().optional(),
  avatar_url: z.string().nullable().optional(),
  bio: z.string().max(2000).nullable().optional(),
  location: z.string().max(120).nullable().optional(),
  preferred_locations: z.array(z.string()).default([]),
  expected_salary_min: z.number().int().min(0).nullable().optional(),
  expected_salary_max: z.number().int().min(0).nullable().optional(),
  salary_currency: z.string().default("USD"),
  experience_years: z.number().int().min(0).max(60).default(0),
  current_title: z.string().max(120).nullable().optional(),
  education: z
    .array(
      z.object({
        id: z.string(),
        institution: z.string().min(1),
        degree: z.string().min(1),
        field: z.string().min(1),
        startYear: z.string(),
        endYear: z.string(),
        grade: z.string().optional(),
      })
    )
    .default([]),
  experience: z
    .array(
      z.object({
        id: z.string(),
        company: z.string().min(1),
        title: z.string().min(1),
        location: z.string().default(""),
        startDate: z.string(),
        endDate: z.string().default(""),
        current: z.boolean().default(false),
        description: z.string().default(""),
      })
    )
    .default([]),
  skills: z.array(z.string()).default([]),
  career_interests: z.array(z.string()).default([]),
  portfolio_url: z.string().nullable().optional(),
  linkedin_url: z.string().nullable().optional(),
  github_url: z.string().nullable().optional(),
  open_to_work: z.boolean().default(true),
});

export const companySchema = z.object({
  name: z.string().min(2, "Company name is required").max(120),
  tagline: z.string().max(200).nullable().optional(),
  description: z.string().max(4000).nullable().optional(),
  industry: z.string().min(2, "Industry is required"),
  company_size: z.string().default("51-200"),
  website: z.string().nullable().optional(),
  headquarters: z.string().nullable().optional(),
  office_locations: z.array(z.string()).default([]),
  founded_year: z.number().int().min(1800).max(2030).nullable().optional(),
  logo_url: z.string().nullable().optional(),
});

export const jobSchema = z.object({
  title: z.string().min(3, "Job title is required").max(150),
  category: z.string().min(2, "Category is required"),
  description: z.string().min(30, "Job description should be at least 30 characters"),
  responsibilities: z.array(z.string()).min(1, "Add at least one responsibility"),
  requirements: z.array(z.string()).default([]),
  benefits: z.array(z.string()).default([]),
  education_qualification: z.string().default("Bachelor's Degree"),
  experience_level: z.enum(["Entry", "Mid", "Senior", "Lead", "Executive"]),
  experience_min_years: z.number().int().min(0).max(40).default(0),
  experience_max_years: z.number().int().min(0).max(50).nullable().optional(),
  employment_type: z.enum(["Full-time", "Part-time", "Internship", "Contract", "Freelance"]),
  work_mode: z.enum(["Work from office", "Remote", "Hybrid"]),
  location: z.string().min(2, "Location is required"),
  salary_min: z.number().int().min(0).nullable().optional(),
  salary_max: z.number().int().min(0).nullable().optional(),
  salary_currency: z.string().default("USD"),
  application_deadline: z.string().nullable().optional(),
  skills: z.array(z.string()).min(1, "Add at least one skill"),
  company_id: z.string().optional(),
  status: z.enum(["pending_approval", "active", "paused", "closed", "rejected"]).optional(),
});

export const applicationSchema = z.object({
  job_id: z.string().min(1),
  resume_id: z.string().nullable().optional(),
  resume_url: z.string().nullable().optional(),
  resume_name: z.string().nullable().optional(),
  cover_letter: z.string().max(5000).optional(),
  screening_answers: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      })
    )
    .default([]),
});

export const interviewSchema = z.object({
  application_id: z.string().min(1),
  scheduled_at: z.string().min(1),
  duration_minutes: z.number().int().min(15).max(240).default(45),
  interview_type: z.enum(["Video", "Phone", "On-site", "Technical"]),
  meeting_link: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export const freelancerProfileSchema = z.object({
  title: z.string().min(3, "Title is required").max(120),
  tagline: z.string().max(200).nullable().optional(),
  bio: z.string().max(3000).nullable().optional(),
  hourly_rate: z.number().int().min(5).max(2000),
  currency: z.string().default("USD"),
  skills: z.array(z.string()).min(1, "Add at least one skill"),
  categories: z.array(z.string()).default([]),
  portfolio_links: z
    .array(
      z.object({
        title: z.string(),
        url: z.string(),
      })
    )
    .default([]),
  availability: z.enum(["Available", "Busy", "Unavailable"]).default("Available"),
  location: z.string().nullable().optional(),
});

export const projectSchema = z.object({
  title: z.string().min(5, "Project title is required").max(160),
  category: z.string().min(2),
  description: z.string().min(30, "Please describe the project requirements"),
  budget_min: z.number().int().min(10),
  budget_max: z.number().int().min(10),
  budget_type: z.enum(["Fixed", "Hourly"]),
  currency: z.string().default("USD"),
  skills_required: z.array(z.string()).min(1),
  deadline: z.string().nullable().optional(),
  experience_level: z.enum(["Entry", "Mid", "Senior", "Lead", "Executive"]).default("Mid"),
});

export const proposalSchema = z.object({
  project_id: z.string().min(1),
  cover_letter: z.string().min(20, "Cover letter should be at least 20 characters").max(4000),
  bid_amount: z.number().int().min(5),
  delivery_days: z.number().int().min(1).max(365),
});

export const reportSchema = z.object({
  job_id: z.string().min(1),
  reason: z.string().min(3),
  details: z.string().max(2000).optional(),
});

export const messageSchema = z.object({
  recipient_id: z.string().min(1),
  subject: z.string().max(200).optional(),
  body: z.string().min(1, "Message cannot be empty").max(4000),
  related_job_id: z.string().nullable().optional(),
  related_project_id: z.string().nullable().optional(),
});
