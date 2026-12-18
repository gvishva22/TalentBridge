export type UserRole = "candidate" | "recruiter" | "admin";

export type ExperienceLevel = "Entry" | "Mid" | "Senior" | "Lead" | "Executive";

export type EmploymentType =
  | "Full-time"
  | "Part-time"
  | "Internship"
  | "Contract"
  | "Freelance";

export type WorkMode = "Work from office" | "Remote" | "Hybrid";

export type JobStatus = "pending_approval" | "active" | "paused" | "closed" | "rejected";

export type ApplicationStatus =
  | "Applied"
  | "Application viewed"
  | "Shortlisted"
  | "Interview scheduled"
  | "Rejected"
  | "Hired";

export type InterviewType = "Video" | "Phone" | "On-site" | "Technical";
export type InterviewStatus = "Scheduled" | "Completed" | "Cancelled" | "Rescheduled";

export type ProposalStatus = "Submitted" | "Shortlisted" | "Accepted" | "Rejected";
export type ProjectStatus = "Open" | "In Progress" | "Completed" | "Closed";
export type ReportStatus = "Pending" | "Reviewed" | "Resolved" | "Dismissed";

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  field: string;
  startYear: string;
  endYear: string;
  grade?: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  title: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface UserRecord {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  phone: string | null;
  headline: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CandidateProfile {
  id: string;
  user_id: string;
  bio: string | null;
  location: string | null;
  preferred_locations: string[];
  expected_salary_min: number | null;
  expected_salary_max: number | null;
  salary_currency: string;
  experience_years: number;
  current_title: string | null;
  education: EducationItem[];
  experience: ExperienceItem[];
  skills: string[];
  career_interests: string[];
  portfolio_url: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  open_to_work: boolean;
  profile_completion: number;
  updated_at: string;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  tagline: string | null;
  description: string | null;
  industry: string;
  company_size: string;
  website: string | null;
  headquarters: string | null;
  office_locations: string[];
  founded_year: number | null;
  is_verified: boolean;
  verified_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface RecruiterProfile {
  id: string;
  user_id: string;
  company_id: string | null;
  title: string | null;
  department: string | null;
  is_primary_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: string;
  recruiter_id: string;
  company_id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  education_qualification: string;
  experience_level: ExperienceLevel;
  experience_min_years: number;
  experience_max_years: number | null;
  employment_type: EmploymentType;
  work_mode: WorkMode;
  location: string;
  salary_min: number | null;
  salary_max: number | null;
  salary_currency: string;
  application_deadline: string | null;
  status: JobStatus;
  is_featured: boolean;
  is_trending: boolean;
  views_count: number;
  applications_count: number;
  created_at: string;
  updated_at: string;
  // Hydrated fields
  skills?: string[];
  company?: Company;
}

export interface ResumeRecord {
  id: string;
  user_id: string;
  file_name: string;
  file_path: string;
  file_url: string | null;
  file_size: number;
  mime_type: string;
  is_default: boolean;
  created_at: string;
}

export interface ScreeningAnswer {
  question: string;
  answer: string;
}

export interface ApplicationRecord {
  id: string;
  job_id: string;
  candidate_id: string;
  resume_id: string | null;
  resume_url: string | null;
  resume_name: string | null;
  cover_letter: string | null;
  screening_answers: ScreeningAnswer[];
  status: ApplicationStatus;
  recruiter_notes: string | null;
  applied_at: string;
  updated_at: string;
  // Hydrated
  job?: Job;
  candidate?: UserRecord;
  candidate_profile?: CandidateProfile;
}

export interface SavedJob {
  id: string;
  user_id: string;
  job_id: string;
  created_at: string;
  job?: Job;
}

export interface InterviewRecord {
  id: string;
  application_id: string;
  job_id: string;
  candidate_id: string;
  recruiter_id: string;
  scheduled_at: string;
  duration_minutes: number;
  interview_type: InterviewType;
  meeting_link: string | null;
  location: string | null;
  notes: string | null;
  status: InterviewStatus;
  created_at: string;
  job?: Job;
  candidate?: UserRecord;
}

export interface FreelancerPortfolioLink {
  title: string;
  url: string;
}

export interface FreelancerProfile {
  id: string;
  user_id: string;
  title: string;
  tagline: string | null;
  bio: string | null;
  hourly_rate: number;
  currency: string;
  skills: string[];
  categories: string[];
  portfolio_links: FreelancerPortfolioLink[];
  availability: "Available" | "Busy" | "Unavailable";
  completed_projects: number;
  rating: number;
  location: string | null;
  created_at: string;
  updated_at: string;
  user?: UserRecord;
}

export interface FreelanceProject {
  id: string;
  client_id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  budget_min: number;
  budget_max: number;
  budget_type: "Fixed" | "Hourly";
  currency: string;
  skills_required: string[];
  deadline: string | null;
  experience_level: ExperienceLevel;
  status: ProjectStatus;
  proposals_count: number;
  created_at: string;
  updated_at: string;
  client?: UserRecord;
}

export interface ProposalRecord {
  id: string;
  project_id: string;
  freelancer_id: string;
  cover_letter: string;
  bid_amount: number;
  delivery_days: number;
  status: ProposalStatus;
  created_at: string;
  updated_at: string;
  freelancer?: UserRecord;
  freelancer_profile?: FreelancerProfile;
  project?: FreelanceProject;
}

export interface NotificationRecord {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface MessageRecord {
  id: string;
  sender_id: string;
  recipient_id: string;
  subject: string | null;
  body: string;
  related_job_id: string | null;
  related_project_id: string | null;
  is_read: boolean;
  created_at: string;
  sender?: UserRecord;
  recipient?: UserRecord;
}

export interface ReportRecord {
  id: string;
  reporter_id: string | null;
  job_id: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  job?: Job;
  reporter?: UserRecord;
}

export interface JobRecommendation {
  job: Job;
  estimatedMatchPercent: number;
  matchReasons: string[];
}
