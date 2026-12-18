"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type {
  CandidateProfile,
  Company,
  FreelancerProfile,
  ResumeRecord,
  UserRecord,
} from "@/types/database";

interface AuthContextValue {
  user: UserRecord | null;
  candidateProfile: CandidateProfile | null;
  resumes: ResumeRecord[];
  company: Company | null;
  freelancerProfile: FreelancerProfile | null;
  savedJobIds: string[];
  unreadNotifications: number;
  supabaseConfigured: boolean;
  loading: boolean;
  refreshSession: () => Promise<void>;
  toggleSaveJob: (jobId: string) => Promise<{ ok: boolean; saved?: boolean; requiresAuth?: boolean }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  candidateProfile: null,
  resumes: [],
  company: null,
  freelancerProfile: null,
  savedJobIds: [],
  unreadNotifications: 0,
  supabaseConfigured: false,
  loading: true,
  refreshSession: async () => {},
  toggleSaveJob: async () => ({ ok: false }),
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserRecord | null>(null);
  const [candidateProfile, setCandidateProfile] = useState<CandidateProfile | null>(null);
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [company, setCompany] = useState<Company | null>(null);
  const [freelancerProfile, setFreelancerProfile] = useState<FreelancerProfile | null>(null);
  const [savedJobIds, setSavedJobIds] = useState<string[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user ?? null);
      setCandidateProfile(data.candidateProfile ?? null);
      setResumes(data.resumes ?? []);
      setCompany(data.company ?? null);
      setFreelancerProfile(data.freelancerProfile ?? null);
      setSavedJobIds(data.savedJobIds ?? []);
      setUnreadNotifications(data.unreadNotifications ?? 0);
      setSupabaseConfigured(Boolean(data.supabaseConfigured));
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const toggleSaveJob = useCallback(
    async (jobId: string) => {
      if (!user) {
        return { ok: false, requiresAuth: true };
      }
      const res = await fetch("/api/saved-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job_id: jobId }),
      });
      if (!res.ok) return { ok: false };
      const data = await res.json();
      setSavedJobIds((prev) =>
        data.saved ? Array.from(new Set([...prev, jobId])) : prev.filter((id) => id !== jobId)
      );
      return { ok: true, saved: data.saved };
    },
    [user]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setCandidateProfile(null);
    setResumes([]);
    setCompany(null);
    setFreelancerProfile(null);
    setSavedJobIds([]);
    setUnreadNotifications(0);
    window.location.href = "/";
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        candidateProfile,
        resumes,
        company,
        freelancerProfile,
        savedJobIds,
        unreadNotifications,
        supabaseConfigured,
        loading,
        refreshSession,
        toggleSaveJob,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
