"use client";

import { useEffect, useState } from "react";

type DiscoveryItem = {
  user: { id: string; role: string; locale: string; kycStatus?: string };
  profile: any;
  score: number;
  algoVer: string;
};

export default function DiscoverPage() {
  const [items, setItems] = useState<DiscoveryItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    const res = await fetch("/api/_backend/matching/discovery?limit=20", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message ?? "Discovery failed");
    setItems(data.items ?? []);
    setIdx(0);
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const current = items[idx];

  async function swipe(decision: "like" | "pass") {
    if (!current) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/_backend/matching/swipe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ toUserId: current.user.id, decision }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message ?? "Swipe failed");
      if (data.matched) setMsg("It's a match!");
      setIdx((v) => v + 1);
    } catch (e: any) {
      setMsg(e?.message ?? "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Discover</h1>
        <p className="mt-2 text-gray-800">Swipe like/pass. Women are shown only when SMS+Photo verified.</p>
      </div>

      {current ? (
        <div className="rounded-xl border border-gray-200 p-6">
          <div className="text-lg font-semibold text-gray-900">
            {current.profile?.displayName ?? "Unknown"}{" "}
            <span className="text-sm font-normal text-gray-800">score {current.score.toFixed(2)}</span>
          </div>
          <div className="mt-2 text-sm text-gray-800">
            {current.profile?.country ?? ""} {current.profile?.city ? `· ${current.profile.city}` : ""}
          </div>
          {current.profile?.bio ? <p className="mt-4 text-gray-900">{current.profile.bio}</p> : null}

          <div className="mt-6 flex gap-3">
            <button
              className="rounded-lg border border-gray-300 px-4 py-2 text-gray-900 disabled:opacity-60"
              onClick={() => swipe("pass")}
              disabled={busy}
            >
              Pass
            </button>
            <button
              className="rounded-lg bg-gray-900 px-4 py-2 text-white disabled:opacity-60"
              onClick={() => swipe("like")}
              disabled={busy}
            >
              Like
            </button>
          </div>
          <div className="mt-4 text-sm text-gray-800">
            {idx + 1} / {items.length}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 p-6 text-gray-900">
          No more candidates.{" "}
          <button className="underline" onClick={() => load()} disabled={busy}>
            Refresh
          </button>
        </div>
      )}

      {msg ? <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-900">{msg}</div> : null}
    </div>
  );
}

