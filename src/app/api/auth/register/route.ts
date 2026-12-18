import crypto from "crypto";
import { NextResponse } from "next/server";
import { registerSchema } from "@/lib/validation";
import { getAppUrl, isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { readLocalDb, writeLocalDb } from "@/lib/data/local-store";
import { DEMO_SESSION_COOKIE } from "@/lib/auth/session";
import { slugify } from "@/lib/matching";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    const { email, password, full_name, role, company_name } = parsed.data;
    const now = new Date().toISOString();

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json({ error: "Auth client unavailable" }, { status: 500 });
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${getAppUrl()}/api/auth/callback`,
          data: {
            full_name,
            role,
          },
        },
      });

      if (error || !data.user) {
        return NextResponse.json(
          { error: error?.message || "Failed to create account" },
          { status: 400 }
        );
      }

      // If recruiter supplied company name and session exists, create company
      if (role === "recruiter" && company_name && data.session) {
        const { data: comp } = await supabase
          .from("companies")
          .insert({
            name: company_name,
            slug: `${slugify(company_name)}-${Math.random().toString(36).slice(2, 6)}`,
            industry: "Technology",
            logo_url: "/logos/stripeflow.svg",
            created_by: data.user.id,
          })
          .select("id")
          .single();
        if (comp) {
          await supabase
            .from("recruiter_profiles")
            .upsert({ user_id: data.user.id, company_id: comp.id, is_primary_admin: true });
        }
      }

      return NextResponse.json({
        user: {
          id: data.user.id,
          email,
          full_name,
          role,
        },
        requiresEmailConfirmation: !data.session,
      });
    }

    // Local demo registration
    const db = readLocalDb();
    const exists = db.users.some((u) => u.email.toLowerCase() === email.toLowerCase().trim());
    if (exists) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const userId = crypto.randomUUID();
    const newUser = {
      id: userId,
      email: email.trim().toLowerCase(),
      full_name: full_name.trim(),
      role,
      avatar_url: null,
      phone: null,
      headline:
        role === "recruiter"
          ? `Talent Partner${company_name ? ` at ${company_name}` : ""}`
          : "Job Seeker on TalentBridge",
      is_active: true,
      password_hash: password,
      created_at: now,
      updated_at: now,
    };

    db.users.push(newUser);

    if (role === "candidate") {
      db.candidate_profiles.push({
        id: crypto.randomUUID(),
        user_id: userId,
        bio: null,
        location: null,
        preferred_locations: ["Remote"],
        expected_salary_min: null,
        expected_salary_max: null,
        salary_currency: "USD",
        experience_years: 0,
        current_title: null,
        education: [],
        experience: [],
        skills: [],
        career_interests: [],
        portfolio_url: null,
        linkedin_url: null,
        github_url: null,
        open_to_work: true,
        profile_completion: 15,
        updated_at: now,
      });
    } else if (role === "recruiter") {
      let companyId: string | null = null;
      if (company_name && company_name.trim().length >= 2) {
        companyId = crypto.randomUUID();
        db.companies.push({
          id: companyId,
          name: company_name.trim(),
          slug: `${slugify(company_name)}-${Math.random().toString(36).slice(2, 6)}`,
          logo_url: "/logos/stripeflow.svg",
          tagline: null,
          description: null,
          industry: "Technology",
          company_size: "11-50",
          website: null,
          headquarters: null,
          office_locations: [],
          founded_year: null,
          is_verified: false,
          verified_at: null,
          created_by: userId,
          created_at: now,
          updated_at: now,
        });
      }
      db.recruiter_profiles.push({
        id: crypto.randomUUID(),
        user_id: userId,
        company_id: companyId,
        title: "Talent Acquisition Specialist",
        department: "Recruiting",
        is_primary_admin: true,
        created_at: now,
        updated_at: now,
      });
    }

    writeLocalDb(db);
    const { password_hash: _p, ...safeUser } = newUser;
    void _p;
    const response = NextResponse.json({ user: safeUser, requiresEmailConfirmation: false }, { status: 201 });
    response.cookies.set(DEMO_SESSION_COOKIE, userId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
