import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/env";
import { SESSION_COOKIE } from "@/lib/session";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const res = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  const out = NextResponse.json(data, { status: res.status });

  if (res.ok && data?.accessToken) {
    out.cookies.set(SESSION_COOKIE, data.accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
    });
  }

  return out;
}

