import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, FileText, Sparkles, TrendingUp } from "lucide-react";

const GUIDES = [
  {
    category: "Resume & Portfolio",
    title: "How to Structure an ATS-Friendly Engineering & Product Resume",
    readTime: "6 min read",
    points: [
      "Lead every role bullet with measurable outcome + system scale + stack used.",
      "Keep PDF formatting single-column or cleanly hierarchical under 2 pages.",
      "Mirror core technical keywords naturally from target job descriptions.",
    ],
  },
  {
    category: "Interviews",
    title: "Acing Technical Architecture & Behavioral Hiring Loops",
    readTime: "8 min read",
    points: [
      "Clarify constraints, throughput targets, and failure modes before drawing boxes.",
      "Use the STAR+Metrics framework for cross-functional leadership stories.",
      "Prepare 3 thoughtful questions about team roadmap and engineering culture.",
    ],
  },
  {
    category: "Compensation",
    title: "Evaluating Base Salary, Equity Grants, and Remote Allowances",
    readTime: "5 min read",
    points: [
      "Compare total annualized compensation rather than base salary alone.",
      "Ask about vesting schedules, refresh cycles, and home-office stipends.",
      "Benchmark your experience level against live openings on TalentBridge.",
    ],
  },
  {
    category: "Freelancing",
    title: "Writing Winning Project Proposals & Managing Milestone Scopes",
    readTime: "5 min read",
    points: [
      "Open your proposal by addressing the client's specific technical bottleneck.",
      "Break fixed-price bids into clear 1-week deliverable milestones.",
      "Keep your Freelancer Profile updated with live portfolio links and availability.",
    ],
  },
];

export default function CareerResourcesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <BookOpen className="h-3.5 w-3.5" /> Career Resources Hub
        </span>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">
          Career Guides, Interview Playbooks &amp; Salary Insights
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Practical advice curated by hiring leaders to help you stand out in applications, land
          interviews, and grow both full-time and freelance careers.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {GUIDES.map((g) => (
          <article
            key={g.title}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700">
                  {g.category}
                </span>
                <span className="text-slate-400">{g.readTime}</span>
              </div>
              <h2 className="mt-3 text-xl font-bold text-slate-900">{g.title}</h2>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                {g.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4">
              <Link
                href="/jobs"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Explore matching roles <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-8 grid gap-5 rounded-2xl border border-blue-200 bg-blue-50/60 p-6 sm:grid-cols-3">
        <div className="flex items-start gap-3">
          <FileText className="mt-0.5 h-5 w-5 text-blue-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">Complete Your Profile</h3>
            <p className="mt-1 text-xs text-slate-600">
              Candidates at 85%+ completion unlock higher-accuracy estimated job matches.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 text-indigo-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">Smart Match Engine</h3>
            <p className="mt-1 text-xs text-slate-600">
              View estimated match scores tailored to your skills, location, and salary goals.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <TrendingUp className="mt-0.5 h-5 w-5 text-emerald-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">Track Every Stage</h3>
            <p className="mt-1 text-xs text-slate-600">
              Follow real-time updates from Applied through Shortlisted and Interview Scheduled.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
