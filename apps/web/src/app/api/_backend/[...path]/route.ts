import { NextRequest, NextResponse } from "next/server";
import { API_BASE_URL } from "@/lib/env";
import { SESSION_COOKIE } from "@/lib/session";

async function handler(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const url = new URL(req.url);
  const target = `${API_BASE_URL}/${path.join("/")}${url.search}`;

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const headers = new Headers(req.headers);
  headers.delete("host");
  headers.delete("cookie");
  if (token) headers.set("authorization", `Bearer ${token}`);

  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.arrayBuffer();
  const res = await fetch(target, {
    method: req.method,
    headers,
    body,
    // Do not cache API calls
    cache: "no-store",
  });

  const out = new NextResponse(res.body, { status: res.status });
  res.headers.forEach((value, key) => {
    if (key.toLowerCase() === "set-cookie") return;
    out.headers.set(key, value);
  });
  return out;
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;

