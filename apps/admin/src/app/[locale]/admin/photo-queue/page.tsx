"use client";

import { useEffect, useState } from "react";

type QueueItem = {
  user: {
    id: string;
    email: string;
    phone?: string | null;
    smsVerifiedAt?: string | null;
    photoStatus: string;
    photoKey: string;
    viewUrl: string;
  };
  profile?: {
    displayName?: string;
    country?: string;
    city?: string | null;
  } | null;
};

export default function PhotoQueuePage() {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/_backend/verification/admin/photo-queue", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.message ?? "Failed to load queue (need admin role)");
    setItems(data.items ?? []);
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  async function review(userId: string, status: "approved" | "rejected") {
    setBusyId(userId);
    setMsg(null);
    try {
      const res = await fetch("/api/_backend/verification/admin/photo-review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId, status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message ?? "Review failed");
      await load();
    } catch (e: any) {
      setMsg(e?.message ?? "Error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Photo Verification Queue</h1>
        <p className="mt-2 text-gray-800">
          Approve/reject women selfie uploads. Requires <span className="font-semibold">admin</span> role.
        </p>
      </div>

      <div className="space-y-4">
        {items.map((it) => (
          <div key={it.user.id} className="rounded-xl border border-gray-200 p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="space-y-1">
                <div className="font-semibold text-gray-900">
                  {it.profile?.displayName ?? it.user.email}
                </div>
                <div className="text-sm text-gray-800">{it.user.email}</div>
                <div className="text-sm text-gray-800">
                  {it.profile?.country ?? ""} {it.profile?.city ? `· ${it.profile.city}` : ""}
                </div>
                <div className="text-sm text-gray-800">
                  SMS: {it.user.smsVerifiedAt ? "verified" : "not verified"} · Photo: {it.user.photoStatus}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  className="rounded-lg bg-gray-900 px-4 py-2 text-white disabled:opacity-60"
                  disabled={busyId === it.user.id}
                  onClick={() => review(it.user.id, "approved")}
                >
                  Approve
                </button>
                <button
                  className="rounded-lg border border-gray-300 px-4 py-2 text-gray-900 disabled:opacity-60"
                  disabled={busyId === it.user.id}
                  onClick={() => review(it.user.id, "rejected")}
                >
                  Reject
                </button>
              </div>
            </div>

            <div className="mt-4">
              <div className="text-sm font-medium text-gray-900">Selfie</div>
              <div className="mt-2 overflow-hidden rounded-lg border border-gray-200">
                <img src={it.user.viewUrl} alt="Selfie" className="w-full max-w-md" />
              </div>
              <div className="mt-2 text-xs text-gray-800 break-all">key: {it.user.photoKey}</div>
            </div>
          </div>
        ))}

        {items.length === 0 ? (
          <div className="rounded-xl border border-gray-200 p-5 text-gray-900">Queue empty.</div>
        ) : null}
      </div>

      {msg ? <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-900">{msg}</div> : null}
    </div>
  );
}

