"use client";

import { useEffect, useMemo, useState } from "react";

type Badges = {
  smsVerified: boolean;
  photoVerified: boolean;
  photoStatus: "none" | "pending" | "approved" | "rejected";
};

export default function ProfilePage() {
  const [badges, setBadges] = useState<Badges | null>(null);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const photoBadge = useMemo(() => {
    if (!badges) return "—";
    if (badges.photoVerified) return "Photo Verified";
    if (badges.photoStatus === "pending") return "Photo Pending Review";
    if (badges.photoStatus === "rejected") return "Photo Rejected";
    return "Photo Not Verified";
  }, [badges]);

  async function load() {
    const res = await fetch("/api/_backend/verification/me/badges", { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to load badges");
    const data = await res.json();
    setBadges(data);
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  async function requestSms() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/_backend/verification/sms/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      if (!res.ok) throw new Error("SMS request failed");
      setMsg("SMS code requested (dev: code is printed in API logs).");
    } catch (e: any) {
      setMsg(e?.message ?? "Error");
    } finally {
      setBusy(false);
    }
  }

  async function verifySms() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/_backend/verification/sms/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      if (!res.ok) throw new Error("SMS verify failed");
      await load();
      setMsg("SMS Verified.");
    } catch (e: any) {
      setMsg(e?.message ?? "Error");
    } finally {
      setBusy(false);
    }
  }

  async function uploadPhoto() {
    if (!file) return;
    setBusy(true);
    setMsg(null);
    try {
      const contentType = file.type === "image/png" ? "image/png" : "image/jpeg";
      const res = await fetch("/api/_backend/verification/photo/upload-url", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ contentType }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message ?? "Upload URL failed");

      const put = await fetch(data.uploadUrl, {
        method: "PUT",
        headers: { "content-type": contentType },
        body: file,
      });
      if (!put.ok) throw new Error("Upload failed");
      await load();
      setMsg("Photo uploaded. Status: pending review.");
    } catch (e: any) {
      setMsg(e?.message ?? "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="mt-2 text-gray-800">
          Your badges are shown on your profile. Women must be SMS + Photo Verified to be visible.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 p-5">
        <div className="text-lg font-semibold">Badges</div>
        <div className="mt-3 space-y-2 text-sm text-gray-900">
          <div>
            <span className="font-semibold">SMS:</span>{" "}
            {badges ? (badges.smsVerified ? "SMS Verified" : "SMS Not Verified") : "Loading..."}
          </div>
          <div>
            <span className="font-semibold">Photo:</span> {badges ? photoBadge : "Loading..."}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 p-5">
        <div className="text-lg font-semibold">SMS verification</div>
        <div className="mt-4 grid gap-3">
          <input
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
            placeholder="+9715XXXXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <div className="flex gap-3">
            <button
              className="rounded-lg bg-gray-900 px-4 py-2 text-white disabled:opacity-60"
              onClick={requestSms}
              disabled={busy || phone.length < 8}
            >
              Request code
            </button>
            <input
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button
              className="rounded-lg border border-gray-300 px-4 py-2 text-gray-900 disabled:opacity-60"
              onClick={verifySms}
              disabled={busy || code.length < 4}
            >
              Verify
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 p-5">
        <div className="text-lg font-semibold">Photo verification</div>
        <p className="mt-2 text-sm text-gray-800">
          Upload a clear selfie. Admin approves it and you get a Photo Verified badge.
        </p>
        <div className="mt-4 flex items-center gap-3">
          <input
            type="file"
            accept="image/jpeg,image/png"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          <button
            className="rounded-lg bg-gray-900 px-4 py-2 text-white disabled:opacity-60"
            disabled={busy || !file}
            onClick={uploadPhoto}
          >
            Upload
          </button>
        </div>
      </div>

      {msg ? <div className="rounded-lg bg-gray-50 p-3 text-sm text-gray-900">{msg}</div> : null}
    </div>
  );
}

