import { NextResponse } from "next/server";
import { requireSessionUser } from "@/lib/auth/session";
import { listMessagesForUser, sendMessage } from "@/lib/data/applications-repo";
import { messageSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  const messages = await listMessagesForUser(auth.user.id);
  return NextResponse.json({ messages });
}

export async function POST(request: Request) {
  const auth = await requireSessionUser();
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const parsed = messageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message" },
        { status: 400 }
      );
    }

    const message = await sendMessage(auth.user, parsed.data);
    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to send message";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
