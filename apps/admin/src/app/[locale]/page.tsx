import { useTranslations } from "next-intl";
import Link from "next/link";

export default function AdminHome() {
  const t = useTranslations("Home");

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-3 text-gray-800">{t("subtitle")}</p>
        <div className="mt-6 flex gap-3">
          <Link className="rounded-lg bg-gray-900 px-4 py-2 text-white" href="/en/login">
            Login
          </Link>
          <Link className="rounded-lg border border-gray-300 px-4 py-2 text-gray-900" href="/en/admin/photo-queue">
            Photo Queue
          </Link>
        </div>
      </div>
    </div>
  );
}

