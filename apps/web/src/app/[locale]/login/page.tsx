"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const params = useParams<{ locale: string }>();
  const locale = params?.locale ?? "en";
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"email" | "code">("email");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function requestOtp() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error("OTP request failed");
      setStage("code");
    } catch (e: any) {
      setError(e?.message ?? "Error");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message ?? "OTP verify failed");
      router.push(`/${locale}/app`);
    } catch (e: any) {
      setError(e?.message ?? "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="mx-auto max-w-md px-6 py-12">
        <h1 className="text-2xl font-bold">Login</h1>
        <p className="mt-2 text-gray-800">Email OTP (dev: OTP is printed in API logs).</p>

        {stage === "email" ? (
          <div className="mt-8 space-y-3">
            <label className="block text-sm font-medium">Email</label>
            <input
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <button
              className="w-full rounded-lg bg-gray-900 px-3 py-2 text-white disabled:opacity-60"
              onClick={requestOtp}
              disabled={busy || email.length < 3}
            >
              Request code
            </button>
          </div>
        ) : (
          <div className="mt-8 space-y-3">
            <div className="text-sm text-gray-800">We sent a code to: {email}</div>
            <label className="block text-sm font-medium">Code</label>
            <input
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
            />
            <button
              className="w-full rounded-lg bg-gray-900 px-3 py-2 text-white disabled:opacity-60"
              onClick={verifyOtp}
              disabled={busy || code.length < 4}
            >
              Verify & continue
            </button>
            <button
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900"
              onClick={() => setStage("email")}
              disabled={busy}
            >
              Change email
            </button>
          </div>
        )}

        {error ? <div className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-gray-900">{error}</div> : null}
      </div>
    </div>
  );
}

