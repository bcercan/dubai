"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function MatchesPage() {
  const params = useParams<{ locale: string }>();
  const locale = params?.locale ?? "en";
  const [items, setItems] = useState<any[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/_backend/matching/matches", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message ?? "Matches failed");
    setItems(data.items ?? []);
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Matches</h1>
        <p className="mt-2 text-gray-800">Your matches list.</p>
      </div>

      <div className="space-y-3">
        {items.map((it) => (
          <div key={it.match.id} className="rounded-xl border border-gray-200 p-5">
            <div className="font-semibold text-gray-900">
              {it.other?.profile?.displayName ?? it.other?.id}
            </div>
            <div className="mt-1 text-sm text-gray-800">
              {it.other?.profile?.country ?? ""} {it.other?.profile?.city ? `· ${it.other.profile.city}` : ""}
            </div>
            <div className="mt-4">
              <Link className="underline" href={`/${locale}/app/chat/${it.match.id}`}>
                Open chat
              </Link>
            </div>
          </div>
        ))}
        {items.length === 0 ? (
          <div className="rounded-xl border border-gray-200 p-5 text-gray-900">No matches yet.</div>
        ) : null}
      </div>

      {msg ? <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-900">{msg}</div> : null}
    </div>
  );
}

