import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

test("Supabase migration contains all 16 required relational tables and RLS", () => {
  const sql = fs.readFileSync(
    path.join(root, "supabase", "migrations", "001_initial_schema.sql"),
    "utf8"
  );

  const requiredTables = [
    "users",
    "candidate_profiles",
    "recruiter_profiles",
    "companies",
    "jobs",
    "job_skills",
    "applications",
    "resumes",
    "saved_jobs",
    "notifications",
    "interviews",
    "freelancer_profiles",
    "projects",
    "proposals",
    "messages",
    "reports",
  ];

  for (const table of requiredTables) {
    assert.ok(
      sql.includes(`CREATE TABLE public.${table}`),
      `Missing table definition: public.${table}`
    );
    assert.ok(
      sql.includes(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`),
      `Missing RLS enablement for: public.${table}`
    );
  }

  assert.ok(sql.includes("('resumes', 'resumes', false)"), "Resumes bucket must be private");
});

test("All company SVG logos exist in public/logos", () => {
  const expectedLogos = [
    "stripeflow.svg",
    "aethermind.svg",
    "velohealth.svg",
    "northstar.svg",
    "pixelcraft.svg",
    "kinetix.svg",
  ];
  for (const file of expectedLogos) {
    const fullPath = path.join(root, "public", "logos", file);
    assert.ok(fs.existsSync(fullPath), `Missing logo asset: ${file}`);
  }
});
