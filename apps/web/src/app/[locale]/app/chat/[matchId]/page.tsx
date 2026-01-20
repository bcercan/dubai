"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

type Msg = {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
  translations?: { targetLang: string; text: string }[];
};

export default function ChatPage() {
  const params = useParams<{ locale: string; matchId: string }>();
  const locale = params?.locale ?? "en";
  const matchId = params?.matchId ?? "";

  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const targetLang = useMemo(() => (locale === "ar" ? "ar" : "en"), [locale]);

  async function load() {
    const res = await fetch(`/api/_backend/chat/${matchId}/messages?limit=100`, { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message ?? "Load messages failed");
    setMessages(data.messages ?? []);
  }

  useEffect(() => {
    if (!matchId) return;
    load().catch((e) => setMsg(e.message));
    const t = setInterval(() => load().catch(() => {}), 4000);
    return () => clearInterval(t);
  }, [matchId]);

  async function send() {
    if (!text.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/_backend/chat/${matchId}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message ?? "Send failed");
      setText("");
      await load();
    } catch (e: any) {
      setMsg(e?.message ?? "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Chat</h1>
        <p className="mt-2 text-gray-800">Auto-translation is stored per message (polling demo).</p>
      </div>

      <div className="space-y-2 rounded-xl border border-gray-200 p-4">
        {messages.map((m) => {
          const tr = m.translations?.find((x) => x.targetLang === targetLang)?.text;
          return (
            <div key={m.id} className="rounded-lg bg-gray-50 p-3 text-sm text-gray-900">
              <div className="text-gray-900">{tr ?? m.text}</div>
              {tr ? <div className="mt-1 text-xs text-gray-800">Original: {m.text}</div> : null}
            </div>
          );
        })}
        {messages.length === 0 ? <div className="text-gray-900">No messages yet.</div> : null}
      </div>

      <div className="flex gap-3">
        <input
          className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
        />
        <button
          className="rounded-lg bg-gray-900 px-4 py-2 text-white disabled:opacity-60"
          disabled={busy || !text.trim()}
          onClick={send}
        >
          Send
        </button>
      </div>

      {msg ? <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-900">{msg}</div> : null}
    </div>
  );
}

