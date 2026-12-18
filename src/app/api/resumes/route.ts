import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSessionUser } from "@/lib/auth/session";
import { addResumeRecord, getCandidateProfileBundle } from "@/lib/data/applications-repo";

const schema = z.object({
  file_name: z.string().min(1),
  file_path: z.string().min(1),
  file_url: z.string().min(1),
  file_size: z.number().int().min(1),
  mime_type: z.string().default("application/pdf"),
  is_default: z.boolean().optional(),
});

export async function GET() {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;
  const bundle = await getCandidateProfileBundle(auth.user.id);
  return NextResponse.json({ resumes: bundle.resumes });
}

export async function POST(request: Request) {
  const auth = await requireSessionUser(["candidate", "admin"]);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid resume metadata" }, { status: 400 });
    }
    const resume = await addResumeRecord(auth.user.id, parsed.data);
    return NextResponse.json({ resume }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to save resume";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
