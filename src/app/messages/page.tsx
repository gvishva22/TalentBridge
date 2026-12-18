"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Mail, Send } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { timeAgo } from "@/lib/matching";
import type { MessageRecord } from "@/types/database";

export default function MessagesPage() {
  const { user, loading: authLoading } = useAuth();
  const [messages, setMessages] = useState<MessageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyRecipientId, setReplyRecipientId] = useState("");
  const [replySubject, setReplySubject] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [sending, setSending] = useState(false);

  const loadMessages = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/messages", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadMessages();
    else setLoading(false);
  }, [user]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyRecipientId || !replyBody.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient_id: replyRecipientId,
          subject: replySubject || "Re: Recruitment Conversation",
          body: replyBody,
        }),
      });
      if (res.ok) {
        setReplyBody("");
        setReplyRecipientId("");
        setReplySubject("");
        await loadMessages();
      }
    } finally {
      setSending(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Sign in to view your messages</h1>
        <Link
          href="/login?next=/messages"
          className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          Login
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Mail className="h-6 w-6 text-blue-600" /> Messages
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Direct communication between candidates, recruiters, and freelance clients.
        </p>

        {replyRecipientId && (
          <form
            onSubmit={handleSend}
            className="mt-5 space-y-3 rounded-xl border border-blue-200 bg-blue-50/50 p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-800">Reply: {replySubject}</span>
              <button
                type="button"
                onClick={() => setReplyRecipientId("")}
                className="text-xs text-slate-500 hover:text-slate-900"
              >
                Cancel
              </button>
            </div>
            <textarea
              rows={3}
              required
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
              placeholder="Write your reply..."
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
            />
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Send className="h-3.5 w-3.5" /> Send Reply
            </button>
          </form>
        )}

        <div className="mt-6 space-y-3">
          {messages.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No messages yet. Recruiters and freelance clients can reach out to you here.
            </p>
          ) : (
            messages.map((m) => {
              const isIncoming = m.recipient_id === user.id;
              const other = isIncoming ? m.sender : m.recipient;
              return (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                        {isIncoming ? "From" : "To"}: {other?.full_name || "User"}
                      </span>
                      {m.subject && (
                        <h3 className="text-sm font-bold text-slate-900">{m.subject}</h3>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">{timeAgo(m.created_at)}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">{m.body}</p>
                  {other && (
                    <button
                      type="button"
                      onClick={() => {
                        setReplyRecipientId(other.id);
                        setReplySubject(m.subject || "Conversation");
                      }}
                      className="mt-3 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Reply to {other.full_name}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
