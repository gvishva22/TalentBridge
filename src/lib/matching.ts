import type {
  CandidateProfile,
  Job,
  JobRecommendation,
  ResumeRecord,
  UserRecord,
} from "@/types/database";

export function calculateProfileCompletion(
  user: Partial<UserRecord> | null | undefined,
  profile: Partial<CandidateProfile> | null | undefined,
  resumes: ResumeRecord[] = []
): number {
  if (!user || !profile) return 0;
  let score = 0;
  if (user.full_name) score += 10;
  if (user.headline || profile.current_title) score += 10;
  if (user.avatar_url) score += 5;
  if (profile.bio && profile.bio.trim().length >= 20) score += 10;
  if (profile.location || (profile.preferred_locations?.length ?? 0) > 0) score += 10;
  if ((profile.skills?.length ?? 0) >= 3) score += 15;
  if ((profile.experience?.length ?? 0) > 0 || (profile.experience_years ?? 0) >= 0) score += 15;
  if ((profile.education?.length ?? 0) > 0) score += 10;
  if (profile.expected_salary_min || profile.expected_salary_max) score += 5;
  if ((profile.career_interests?.length ?? 0) > 0) score += 5;
  if (resumes.length > 0) score += 5;
  return Math.min(100, score);
}

/**
 * Smart Job Recommendation Engine
 * Scores candidate fit across 6 weighted dimensions:
 * - Skills overlap (40 pts)
 * - Job category & career interests (15 pts)
 * - Experience level / years alignment (15 pts)
 * - Preferred location / remote alignment (15 pts)
 * - Expected salary alignment (10 pts)
 * - Education qualification alignment (5 pts)
 */
export function computeJobRecommendations(
  profile: CandidateProfile | null,
  jobs: Job[],
  limit = 6
): JobRecommendation[] {
  const activeJobs = jobs.filter((j) => j.status === "active");

  if (!profile) {
    return activeJobs.slice(0, limit).map((job) => ({
      job,
      estimatedMatchPercent: 72,
      matchReasons: ["Popular active role matching current market demand"],
    }));
  }

  const candidateSkills = new Set(profile.skills.map((s) => s.toLowerCase().trim()));
  const interests = profile.career_interests.map((c) => c.toLowerCase().trim());
  const prefLocations = [
    ...(profile.location ? [profile.location] : []),
    ...profile.preferred_locations,
  ].map((l) => l.toLowerCase().trim());

  const candidateDegrees = profile.education
    .map((e) => `${e.degree} ${e.field}`.toLowerCase())
    .join(" ");

  const scored = activeJobs.map((job) => {
    let total = 0;
    const reasons: string[] = [];

    // 1. Skills (40 pts)
    const jobSkills = (job.skills ?? []).map((s) => s.toLowerCase().trim());
    if (jobSkills.length > 0 && candidateSkills.size > 0) {
      const matched = jobSkills.filter((skill) =>
        Array.from(candidateSkills).some(
          (cs) => cs === skill || cs.includes(skill) || skill.includes(cs)
        )
      );
      const ratio = matched.length / jobSkills.length;
      const skillPts = Math.round(ratio * 40);
      total += skillPts;
      if (matched.length > 0) {
        reasons.push(`${matched.length}/${jobSkills.length} matching skills`);
      }
    } else {
      total += 18;
    }

    // 2. Category / career interests (15 pts)
    const catLower = job.category.toLowerCase();
    const titleLower = job.title.toLowerCase();
    const interestMatch = interests.some(
      (i) => catLower.includes(i) || i.includes(catLower) || titleLower.includes(i)
    );
    if (interestMatch) {
      total += 15;
      reasons.push(`Matches career interest in ${job.category}`);
    } else if (interests.length === 0) {
      total += 8;
    }

    // 3. Experience alignment (15 pts)
    const expYears = profile.experience_years ?? 0;
    const minExp = job.experience_min_years ?? 0;
    const maxExp = job.experience_max_years ?? minExp + 5;
    if (expYears >= minExp && expYears <= maxExp) {
      total += 15;
      reasons.push(`${expYears} yrs experience fits ${job.experience_level} level`);
    } else if (Math.abs(expYears - minExp) <= 2) {
      total += 9;
    } else {
      total += 4;
    }

    // 4. Location / Remote alignment (15 pts)
    const jobLocLower = job.location.toLowerCase();
    const remoteFriendly =
      job.work_mode === "Remote" ||
      prefLocations.some((pl) => pl.includes("remote") || jobLocLower.includes(pl) || pl.includes(jobLocLower));
    if (remoteFriendly) {
      total += 15;
      reasons.push(
        job.work_mode === "Remote"
          ? "Remote-friendly opportunity"
          : `Matches preferred location (${job.location})`
      );
    } else if (job.work_mode === "Hybrid") {
      total += 7;
    } else {
      total += 3;
    }

    // 5. Salary alignment (10 pts)
    if (job.salary_max && profile.expected_salary_min) {
      if (job.salary_max >= profile.expected_salary_min) {
        total += 10;
        reasons.push("Compensation aligns with expected salary");
      } else if (job.salary_max >= profile.expected_salary_min * 0.85) {
        total += 6;
      }
    } else {
      total += 6;
    }

    // 6. Education alignment (5 pts)
    const eduReq = (job.education_qualification || "").toLowerCase();
    if (
      !eduReq ||
      eduReq.includes("any") ||
      (candidateDegrees.includes("master") && eduReq.includes("bachelor")) ||
      (candidateDegrees.includes("bachelor") && eduReq.includes("bachelor")) ||
      (candidateDegrees.includes("b.tech") && eduReq.includes("bachelor")) ||
      (candidateDegrees.includes("phd") && eduReq.includes("master"))
    ) {
      total += 5;
    } else if (profile.education.length > 0) {
      total += 3;
    }

    const clamped = Math.max(42, Math.min(98, total));
    return {
      job,
      estimatedMatchPercent: clamped,
      matchReasons: reasons.length > 0 ? reasons : ["Relevant active opening in your field"],
    };
  });

  return scored
    .sort((a, b) => b.estimatedMatchPercent - a.estimatedMatchPercent)
    .slice(0, limit);
}

export function formatSalaryRange(
  min?: number | null,
  max?: number | null,
  currency = "USD"
): string {
  const symbol = currency === "INR" ? "₹" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : "$";
  const formatNum = (val: number) => {
    if (val >= 1000) return `${symbol}${Math.round(val / 1000)}k`;
    return `${symbol}${val}`;
  };
  if (min && max) return `${formatNum(min)} – ${formatNum(max)} / yr`;
  if (min) return `From ${formatNum(min)} / yr`;
  if (max) return `Up to ${formatNum(max)} / yr`;
  return "Competitive salary";
}

export function timeAgo(dateIso: string): string {
  const now = Date.now();
  const then = new Date(dateIso).getTime();
  const diffSec = Math.max(1, Math.floor((now - then) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const diffMo = Math.floor(diffDay / 30);
  return `${diffMo}mo ago`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
