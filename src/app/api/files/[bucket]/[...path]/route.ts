import fs from "fs";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { buildSampleResumePdf, getLocalUploadPath, readLocalDb } from "@/lib/data/local-store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ bucket: string; path: string[] }> }
) {
  const { bucket, path: pathParts } = await context.params;
  const relativePath = pathParts.join("/");

  // Enforce private resume access control matching Supabase RLS
  if (bucket === "resumes") {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const db = readLocalDb();
    const resume = db.resumes.find((r) => r.file_path === relativePath);
    const isOwner = resume?.user_id === user.id || relativePath.startsWith(`${user.id}/`);
    const isAdmin = user.role === "admin";
    const isAuthorizedRecruiter =
      user.role === "recruiter" &&
      Boolean(
        resume &&
          db.applications.some((a) => {
            if (a.resume_id !== resume.id && a.candidate_id !== resume.user_id) return false;
            const job = db.jobs.find((j) => j.id === a.job_id);
            return job?.recruiter_id === user.id;
          })
      );

    if (!isOwner && !isAdmin && !isAuthorizedRecruiter) {
      return NextResponse.json({ error: "Forbidden: private resume" }, { status: 403 });
    }

    // Serve synthetic sample PDFs for pre-seeded demo resumes
    if (relativePath === "demo/maya-lin-resume.pdf") {
      const pdf = buildSampleResumePdf(
        "Maya Lin",
        "Senior Full-Stack Engineer - React, Next.js, TypeScript & PostgreSQL",
        ["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "Supabase", "AWS"]
      );
      return new NextResponse(new Uint8Array(pdf), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'inline; filename="Maya_Lin_Senior_FullStack_Resume_2026.pdf"',
        },
      });
    }

    if (relativePath === "demo/arjun-mehta-resume.pdf") {
      const pdf = buildSampleResumePdf(
        "Arjun Mehta",
        "Staff Product Designer - Design Systems & Enterprise SaaS",
        ["Figma", "Design Systems", "Product Design", "Prototyping", "React", "UX Research"]
      );
      return new NextResponse(new Uint8Array(pdf), {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'inline; filename="Arjun_Mehta_Staff_Product_Designer.pdf"',
        },
      });
    }
  }

  const fullPath = getLocalUploadPath(bucket, relativePath);
  if (!fs.existsSync(fullPath)) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const data = fs.readFileSync(fullPath);
  const lower = relativePath.toLowerCase();
  const contentType = lower.endsWith(".pdf")
    ? "application/pdf"
    : lower.endsWith(".png")
    ? "image/png"
    : lower.endsWith(".svg")
    ? "image/svg+xml"
    : lower.endsWith(".webp")
    ? "image/webp"
    : "image/jpeg";

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition":
        bucket === "resumes" ? `inline; filename="${pathParts[pathParts.length - 1]}"` : "inline",
    },
  });
}
