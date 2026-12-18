import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { saveLocalUpload } from "@/lib/data/local-store";
import { addResumeRecord } from "@/lib/data/applications-repo";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
]);

export async function POST(request: Request) {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const bucket = String(formData.get("bucket") || "resumes");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (!["resumes", "avatars", "company-logos"].includes(bucket)) {
      return NextResponse.json({ error: "Invalid storage bucket" }, { status: 400 });
    }

    if (bucket === "resumes") {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        return NextResponse.json(
          { error: "Resumes must be uploaded in PDF format." },
          { status: 400 }
        );
      }
      if (file.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Resume file must be 5 MB or smaller." },
          { status: 400 }
        );
      }
    } else {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: "Please upload a PNG, JPG, WebP, or SVG image." },
          { status: 400 }
        );
      }
      if (file.size > 3 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Image must be 3 MB or smaller." },
          { status: 400 }
        );
      }
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const objectPath = `${auth.user.id}/${Date.now()}-${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    let fileUrl = "";

    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        return NextResponse.json({ error: "Storage unavailable" }, { status: 500 });
      }
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(objectPath, buffer, {
          contentType: file.type || "application/octet-stream",
          upsert: true,
        });

      if (uploadError) {
        return NextResponse.json({ error: uploadError.message }, { status: 400 });
      }

      if (bucket === "resumes") {
        const { data: signed } = await supabase.storage
          .from("resumes")
          .createSignedUrl(objectPath, 60 * 60 * 24 * 7);
        fileUrl = signed?.signedUrl || objectPath;
      } else {
        const { data: pub } = supabase.storage.from(bucket).getPublicUrl(objectPath);
        fileUrl = pub.publicUrl;
      }
    } else {
      fileUrl = saveLocalUpload(bucket, objectPath, buffer);
    }

    let resumeRecord = null;
    if (bucket === "resumes") {
      resumeRecord = await addResumeRecord(auth.user.id, {
        file_name: file.name,
        file_path: objectPath,
        file_url: fileUrl,
        file_size: file.size,
        mime_type: "application/pdf",
        is_default: true,
      });
    }

    return NextResponse.json({
      file_name: file.name,
      file_path: objectPath,
      file_url: fileUrl,
      file_size: file.size,
      mime_type: file.type,
      resume: resumeRecord,
    });
  } catch {
    return NextResponse.json({ error: "File upload failed" }, { status: 500 });
  }
}
