import Link from "next/link";
import { Briefcase, Github, Globe, Linkedin, Mail, Twitter } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Briefcase className="h-5 w-5" />
              </div>
              <span className="text-lg font-bold text-white">TalentBridge</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Centralized career and talent marketplace connecting ambitious professionals, verified
              employers, and independent specialists worldwide.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="rounded-lg bg-slate-800 p-2 text-slate-400 transition-colors hover:bg-blue-600 hover:text-white"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Twitter"
                className="rounded-lg bg-slate-800 p-2 text-slate-400 transition-colors hover:bg-blue-600 hover:text-white"
              >
                <Twitter className="h-4 w-4" />
              </a>
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                aria-label="GitHub"
                className="rounded-lg bg-slate-800 p-2 text-slate-400 transition-colors hover:bg-blue-600 hover:text-white"
              >
                <Github className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              For Job Seekers
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/jobs" className="hover:text-white transition-colors">
                  Browse All Jobs
                </Link>
              </li>
              <li>
                <Link href="/jobs?workMode=Remote" className="hover:text-white transition-colors">
                  Remote Opportunities
                </Link>
              </li>
              <li>
                <Link href="/companies" className="hover:text-white transition-colors">
                  Explore Verified Companies
                </Link>
              </li>
              <li>
                <Link href="/resources" className="hover:text-white transition-colors">
                  Career Tips &amp; Guides
                </Link>
              </li>
              <li>
                <Link href="/dashboard/candidate" className="hover:text-white transition-colors">
                  Candidate Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
              Employers &amp; Freelance
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/dashboard/recruiter" className="hover:text-white transition-colors">
                  Recruiter Console
                </Link>
              </li>
              <li>
                <Link href="/freelance" className="hover:text-white transition-colors">
                  Freelance Marketplace
                </Link>
              </li>
              <li>
                <Link href="/register?role=recruiter" className="hover:text-white transition-colors">
                  Post a Job Vacancy
                </Link>
              </li>
              <li>
                <Link href="/dashboard/admin" className="hover:text-white transition-colors">
                  Trust &amp; Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Contact</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-blue-400" />
                <span>support@talentbridge.io</span>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-blue-400" />
                <span>San Francisco · London · Bengaluru</span>
              </li>
            </ul>
            <p className="mt-4 text-xs text-slate-500">
              Protected by role-based access control and Supabase Row Level Security.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} TalentBridge Inc. All rights reserved.</p>
          <div className="flex gap-5">
            <Link href="/resources" className="hover:text-slate-300">
              Hiring Standards
            </Link>
            <Link href="/jobs" className="hover:text-slate-300">
              Job Marketplace
            </Link>
            <Link href="/freelance" className="hover:text-slate-300">
              Freelance Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
