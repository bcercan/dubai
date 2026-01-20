import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccessToken } from "@/lib/session";

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const token = await getAccessToken();
  if (!token) redirect(`/${locale}/login`);

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="border-b border-gray-200">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href={`/${locale}/admin/photo-queue`} className="font-semibold">
            DubaiMatcher Admin
          </Link>
          <nav className="flex gap-4 text-sm">
            <Link className="underline" href={`/${locale}/admin/photo-queue`}>
              Photo Queue
            </Link>
            <form action="/api/auth/logout" method="post">
              <button className="underline" type="submit">
                Logout
              </button>
            </form>
          </nav>
        </div>
      </div>
      <div className="mx-auto max-w-5xl px-6 py-8">{children}</div>
    </div>
  );
}

