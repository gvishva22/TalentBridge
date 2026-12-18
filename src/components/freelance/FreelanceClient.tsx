"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  FolderPlus,
  Loader2,
  MessageSquare,
  Search,
  Send,
  Star,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { timeAgo } from "@/lib/matching";
import type { FreelanceProject, FreelancerProfile, ProposalRecord } from "@/types/database";

interface FreelanceClientProps {
  initialProjects: FreelanceProject[];
  initialFreelancers: FreelancerProfile[];
}

export function FreelanceClient({
  initialProjects,
  initialFreelancers,
}: FreelanceClientProps) {
  const { user, freelancerProfile, refreshSession } = useAuth();
  const [tab, setTab] = useState<
    "projects" | "freelancers" | "proposals" | "post_project" | "my_profile"
  >("projects");

  const [projects, setProjects] = useState<FreelanceProject[]>(initialProjects);
  const [freelancers, setFreelancers] = useState<FreelancerProfile[]>(initialFreelancers);
  const [proposals, setProposals] = useState<ProposalRecord[]>([]);
  const [searchQ, setSearchQ] = useState("");

  // Proposal Modal state
  const [proposalTarget, setProposalTarget] = useState<FreelanceProject | null>(null);
  const [bidAmount, setBidAmount] = useState("");
  const [deliveryDays, setDeliveryDays] = useState("14");
  const [coverLetter, setCoverLetter] = useState("");
  const [proposalBusy, setProposalBusy] = useState(false);
  const [proposalError, setProposalError] = useState<string | null>(null);

  // Post Project state
  const [projTitle, setProjTitle] = useState("");
  const [projCategory, setProjCategory] = useState("Web Development");
  const [projDesc, setProjDesc] = useState("");
  const [projBudgetType, setProjBudgetType] = useState<"Fixed" | "Hourly">("Fixed");
  const [projBudgetMin, setProjBudgetMin] = useState("1500");
  const [projBudgetMax, setProjBudgetMax] = useState("3500");
  const [projSkills, setProjSkills] = useState("Next.js, TypeScript, Supabase");
  const [projDeadline, setProjDeadline] = useState("");
  const [projBusy, setProjBusy] = useState(false);
  const [projMsg, setProjMsg] = useState<string | null>(null);

  // Freelancer Service Profile state
  const [fpTitle, setFpTitle] = useState(freelancerProfile?.title || "");
  const [fpTagline, setFpTagline] = useState(freelancerProfile?.tagline || "");
  const [fpBio, setFpBio] = useState(freelancerProfile?.bio || "");
  const [fpRate, setFpRate] = useState(String(freelancerProfile?.hourly_rate || 75));
  const [fpSkills, setFpSkills] = useState(
    (freelancerProfile?.skills ?? ["React", "TypeScript"]).join(", ")
  );
  const [fpLocation, setFpLocation] = useState(freelancerProfile?.location || "Remote");
  const [fpAvailability, setFpAvailability] = useState<"Available" | "Busy" | "Unavailable">(
    freelancerProfile?.availability || "Available"
  );
  const [fpBusy, setFpBusy] = useState(false);
  const [fpMsg, setFpMsg] = useState<string | null>(null);

  // Direct Message Modal state
  const [msgTarget, setMsgTarget] = useState<{ id: string; name: string } | null>(null);
  const [msgBody, setMsgBody] = useState("");
  const [msgSent, setMsgSent] = useState(false);

  useEffect(() => {
    if (freelancerProfile) {
      setFpTitle(freelancerProfile.title);
      setFpTagline(freelancerProfile.tagline || "");
      setFpBio(freelancerProfile.bio || "");
      setFpRate(String(freelancerProfile.hourly_rate));
      setFpSkills(freelancerProfile.skills.join(", "));
      setFpLocation(freelancerProfile.location || "");
      setFpAvailability(freelancerProfile.availability);
    }
  }, [freelancerProfile]);

  const loadProposals = async () => {
    if (!user) return;
    const res = await fetch("/api/freelance/proposals", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setProposals(data.proposals ?? []);
    }
  };

  useEffect(() => {
    if (user && tab === "proposals") {
      loadProposals();
    }
  }, [user, tab]);

  const filteredProjects = projects.filter((p) => {
    if (!searchQ.trim()) return true;
    const q = searchQ.toLowerCase();
    return `${p.title} ${p.description} ${p.category} ${p.skills_required.join(" ")}`
      .toLowerCase()
      .includes(q);
  });

  const filteredFreelancers = freelancers.filter((f) => {
    if (!searchQ.trim()) return true;
    const q = searchQ.toLowerCase();
    return `${f.title} ${f.tagline ?? ""} ${f.user?.full_name ?? ""} ${f.skills.join(" ")}`
      .toLowerCase()
      .includes(q);
  });

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposalTarget) return;
    setProposalError(null);
    setProposalBusy(true);
    try {
      const res = await fetch("/api/freelance/proposals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: proposalTarget.id,
          bid_amount: Number(bidAmount),
          delivery_days: Number(deliveryDays),
          cover_letter: coverLetter,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProposalError(data.error || "Unable to submit proposal");
        return;
      }
      setProjects((prev) =>
        prev.map((p) =>
          p.id === proposalTarget.id
            ? { ...p, proposals_count: p.proposals_count + 1 }
            : p
        )
      );
      setProposalTarget(null);
      setCoverLetter("");
      setTab("proposals");
    } finally {
      setProposalBusy(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setProjMsg(null);
    setProjBusy(true);
    try {
      const res = await fetch("/api/freelance/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: projTitle,
          category: projCategory,
          description: projDesc,
          budget_type: projBudgetType,
          budget_min: Number(projBudgetMin),
          budget_max: Number(projBudgetMax),
          skills_required: projSkills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          deadline: projDeadline || null,
          experience_level: "Senior",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProjMsg(data.error || "Failed to post project");
        return;
      }
      setProjects((prev) => [data.project, ...prev]);
      setProjTitle("");
      setProjDesc("");
      setProjMsg("Project published! Freelancers can now submit proposals.");
      setTab("projects");
    } finally {
      setProjBusy(false);
    }
  };

  const handleSaveFreelancerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpMsg(null);
    setFpBusy(true);
    try {
      const res = await fetch("/api/freelance/freelancers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: fpTitle,
          tagline: fpTagline,
          bio: fpBio,
          hourly_rate: Number(fpRate),
          skills: fpSkills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          categories: ["Web Development"],
          portfolio_links: freelancerProfile?.portfolio_links ?? [],
          availability: fpAvailability,
          location: fpLocation,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFpMsg(data.error || "Failed to save profile");
        return;
      }
      setFreelancers((prev) => {
        const exists = prev.some((f) => f.user_id === data.freelancer.user_id);
        return exists
          ? prev.map((f) => (f.user_id === data.freelancer.user_id ? data.freelancer : f))
          : [data.freelancer, ...prev];
      });
      await refreshSession();
      setFpMsg("Your freelancer service profile is live!");
    } finally {
      setFpBusy(false);
    }
  };

  const handleUpdateProposal = async (proposalId: string, status: ProposalRecord["status"]) => {
    const res = await fetch(`/api/freelance/proposals/${proposalId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setProposals((prev) =>
        prev.map((p) => (p.id === proposalId ? { ...p, status } : p))
      );
    }
  };

  const handleSendDirectMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgTarget) return;
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient_id: msgTarget.id,
        subject: "Freelance Collaboration Inquiry",
        body: msgBody,
      }),
    });
    if (res.ok) {
      setMsgSent(true);
      setMsgBody("");
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              Freelance Marketplace
            </span>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Hire Top Freelancers &amp; Win High-Value Projects
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Post scoped projects, review proposals, shortlist specialists, or showcase your own
              freelance services.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab("post_project")}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <FolderPlus className="h-4 w-4" />
              Post a Project
            </button>
            <button
              type="button"
              onClick={() => setTab("my_profile")}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
            >
              <UserPlus className="h-4 w-4" />
              Freelancer Profile
            </button>
          </div>
        </div>

        {/* Navigation Tabs + Search */}
        <div className="mt-6 flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 md:flex-row md:items-center">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "projects", label: `Open Projects (${projects.length})`, icon: Briefcase },
              { id: "freelancers", label: `Freelancers (${freelancers.length})`, icon: Users },
              { id: "proposals", label: "Proposals & Shortlists", icon: CheckCircle2 },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    tab === item.id
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {(tab === "projects" || tab === "freelancers") && (
            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Filter by skill, title, or keyword..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs focus:border-blue-600 focus:bg-white focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* TAB: OPEN PROJECTS */}
      {tab === "projects" && (
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {filteredProjects.map((proj) => (
            <div
              key={proj.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                      {proj.category}
                    </span>
                    <h2 className="mt-2 text-lg font-bold text-slate-900">{proj.title}</h2>
                  </div>
                  <span className="shrink-0 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                    {proj.budget_type === "Hourly"
                      ? `$${proj.budget_min}–$${proj.budget_max}/hr`
                      : `$${proj.budget_min.toLocaleString()}–$${proj.budget_max.toLocaleString()}`}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">{proj.description}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {proj.skills_required.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {timeAgo(proj.created_at)}
                  </span>
                  {proj.deadline && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Due {proj.deadline}
                    </span>
                  )}
                  <span>{proj.proposals_count} proposals</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setProposalError(null);
                    setBidAmount(String(proj.budget_min));
                    setProposalTarget(proj);
                  }}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Submit Proposal
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: FREELANCER PROFILES */}
      {tab === "freelancers" && (
        <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredFreelancers.map((fp) => (
            <div
              key={fp.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-base font-bold text-white">
                      {(fp.user?.full_name || "F").charAt(0)}
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        {fp.user?.full_name || "Freelance Specialist"}
                      </h2>
                      <p className="text-xs font-medium text-indigo-700">{fp.title}</p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-900">
                    ${fp.hourly_rate}/hr
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {fp.rating.toFixed(1)}
                  </span>
                  <span>{fp.completed_projects} projects completed</span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                    {fp.availability}
                  </span>
                </div>

                <p className="mt-3 text-sm text-slate-600 line-clamp-3">
                  {fp.bio || fp.tagline}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {fp.skills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                    >
                      {sk}
                    </span>
                  ))}
                </div>

                {fp.portfolio_links.length > 0 && (
                  <div className="mt-3 space-y-1">
                    {fp.portfolio_links.map((link) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline mr-3"
                      >
                        {link.title} <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMsgSent(false);
                    setMsgTarget({
                      id: fp.user_id,
                      name: fp.user?.full_name || fp.title,
                    });
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:text-blue-700"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Contact Freelancer
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB: PROPOSALS & SHORTLISTS */}
      {tab === "proposals" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          {!user ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600">
                Sign in to view your submitted proposals or shortlist freelancers on your projects.
              </p>
              <Link
                href="/login?next=/freelance"
                className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Sign In
              </Link>
            </div>
          ) : proposals.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No proposals found yet. Submit a proposal on an open project or post a project to
              receive bids.
            </p>
          ) : (
            <div className="space-y-4">
              {proposals.map((prop) => {
                const isClient = prop.project?.client_id === user.id;
                return (
                  <div
                    key={prop.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {prop.project?.title || "Freelance Project"}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            prop.status === "Shortlisted" || prop.status === "Accepted"
                              ? "bg-emerald-50 text-emerald-700"
                              : prop.status === "Rejected"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-blue-50 text-blue-700"
                          }`}
                        >
                          {prop.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        Freelancer: {prop.freelancer?.full_name} · Bid: $
                        {prop.bid_amount.toLocaleString()} · Delivery: {prop.delivery_days} days
                      </p>
                      <p className="mt-2 text-sm text-slate-700">{prop.cover_letter}</p>
                    </div>

                    {isClient && (
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateProposal(prop.id, "Shortlisted")}
                          className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          Shortlist
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateProposal(prop.id, "Accepted")}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateProposal(prop.id, "Rejected")}
                          className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: POST PROJECT */}
      {tab === "post_project" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          {!user ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600">Please sign in to post a freelance project.</p>
              <Link
                href="/login?next=/freelance"
                className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Sign In to Post
              </Link>
            </div>
          ) : (
            <form onSubmit={handleCreateProject} className="max-w-2xl space-y-4">
              <h2 className="text-xl font-bold text-slate-900">Post a Freelance Project</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Project Title</label>
                <input
                  type="text"
                  required
                  value={projTitle}
                  onChange={(e) => setProjTitle(e.target.value)}
                  placeholder="e.g. Build SaaS Billing Dashboard in Next.js"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Category</label>
                  <select
                    value={projCategory}
                    onChange={(e) => setProjCategory(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option>Web Development</option>
                    <option>UI/UX Design</option>
                    <option>AI &amp; Automation</option>
                    <option>Cybersecurity &amp; DevOps</option>
                    <option>Mobile Apps</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Budget Type</label>
                  <select
                    value={projBudgetType}
                    onChange={(e) => setProjBudgetType(e.target.value as "Fixed" | "Hourly")}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value="Fixed">Fixed Price ($)</option>
                    <option value="Hourly">Hourly Rate ($/hr)</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Min Budget</label>
                  <input
                    type="number"
                    required
                    value={projBudgetMin}
                    onChange={(e) => setProjBudgetMin(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Max Budget</label>
                  <input
                    type="number"
                    required
                    value={projBudgetMax}
                    onChange={(e) => setProjBudgetMax(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Deadline</label>
                  <input
                    type="date"
                    value={projDeadline}
                    onChange={(e) => setProjDeadline(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Required Skills (comma-separated)
                </label>
                <input
                  type="text"
                  required
                  value={projSkills}
                  onChange={(e) => setProjSkills(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Project Description &amp; Deliverables
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={30}
                  value={projDesc}
                  onChange={(e) => setProjDesc(e.target.value)}
                  placeholder="Describe scope, deliverables, and expected milestones..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              {projMsg && <p className="text-sm font-medium text-blue-700">{projMsg}</p>}
              <button
                type="submit"
                disabled={projBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                {projBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                Publish Project
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB: MY FREELANCER PROFILE */}
      {tab === "my_profile" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          {!user ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600">
                Sign in to publish your freelance service profile.
              </p>
              <Link
                href="/login?next=/freelance"
                className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSaveFreelancerProfile} className="max-w-2xl space-y-4">
              <h2 className="text-xl font-bold text-slate-900">Your Freelancer Service Profile</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Service Headline
                </label>
                <input
                  type="text"
                  required
                  value={fpTitle}
                  onChange={(e) => setFpTitle(e.target.value)}
                  placeholder="e.g. Full-Stack Next.js & Supabase Specialist"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Tagline</label>
                <input
                  type="text"
                  value={fpTagline}
                  onChange={(e) => setFpTagline(e.target.value)}
                  placeholder="Short pitch shown on your marketplace card"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Hourly Rate ($ USD)
                  </label>
                  <input
                    type="number"
                    required
                    value={fpRate}
                    onChange={(e) => setFpRate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Availability</label>
                  <select
                    value={fpAvailability}
                    onChange={(e) =>
                      setFpAvailability(e.target.value as "Available" | "Busy" | "Unavailable")
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value="Available">Available</option>
                    <option value="Busy">Busy</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Location</label>
                  <input
                    type="text"
                    value={fpLocation}
                    onChange={(e) => setFpLocation(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  required
                  value={fpSkills}
                  onChange={(e) => setFpSkills(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Bio &amp; Services</label>
                <textarea
                  rows={4}
                  value={fpBio}
                  onChange={(e) => setFpBio(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
              </div>
              {fpMsg && <p className="text-sm font-medium text-emerald-700">{fpMsg}</p>}
              <button
                type="submit"
                disabled={fpBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                {fpBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Freelancer Profile
              </button>
            </form>
          )}
        </div>
      )}

      {/* Proposal Modal */}
      {proposalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="relative w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setProposalTarget(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            {!user ? (
              <div className="py-6 text-center">
                <h3 className="text-lg font-bold text-slate-900">Sign in to submit a proposal</h3>
                <p className="mt-1 text-sm text-slate-600">
                  Log in to bid on &ldquo;{proposalTarget.title}&rdquo;.
                </p>
                <Link
                  href="/login?next=/freelance"
                  className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
                >
                  Login to Continue
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmitProposal} className="space-y-4">
                <h3 className="text-lg font-bold text-slate-900">
                  Submit Proposal: {proposalTarget.title}
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Bid Amount ($ {proposalTarget.budget_type})
                    </label>
                    <div className="relative mt-1">
                      <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="number"
                        required
                        value={bidAmount}
                        onChange={(e) => setBidAmount(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 py-2 pl-8 pr-3 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Delivery Timeline (Days)
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={deliveryDays}
                      onChange={(e) => setDeliveryDays(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Proposal Cover Letter
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={20}
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Explain your approach, relevant portfolio work, and milestones..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                {proposalError && <p className="text-xs text-rose-600">{proposalError}</p>}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setProposalTarget(null)}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={proposalBusy}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    {proposalBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Send Proposal
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Message Freelancer Modal */}
      {msgTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setMsgTarget(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="text-lg font-bold text-slate-900">Message {msgTarget.name}</h3>
            {!user ? (
              <div className="mt-4">
                <p className="text-sm text-slate-600">Sign in to message this freelancer.</p>
                <Link
                  href="/login?next=/freelance"
                  className="mt-3 inline-block rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Login
                </Link>
              </div>
            ) : msgSent ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                Message sent! Continue the conversation in your{" "}
                <Link href="/messages" className="font-semibold underline">
                  Messages Inbox
                </Link>
                .
              </div>
            ) : (
              <form onSubmit={handleSendDirectMessage} className="mt-4 space-y-3">
                <textarea
                  rows={4}
                  required
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="Share project details, timeline, and budget..."
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Send className="h-3.5 w-3.5" /> Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
