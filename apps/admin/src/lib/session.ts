import { cookies } from "next/headers";

export const SESSION_COOKIE = "dm_token";

export async function getAccessToken() {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value ?? null;
}

