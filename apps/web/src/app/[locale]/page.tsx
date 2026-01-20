import Link from "next/link";
import { useTranslations } from "next-intl";

export default function HomePage() {
  const t = useTranslations("Home");
  const nav = useTranslations("Nav");

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex items-center justify-between">
          <div className="font-semibold">{t("title")}</div>
          <div className="flex gap-3 text-sm">
            <Link className="underline" href="/ar">
              {nav("switchToArabic")}
            </Link>
            <Link className="underline" href="/en">
              {nav("switchToEnglish")}
            </Link>
          </div>
        </div>

        <div className="mt-14">
          <h1 className="text-4xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-4 text-lg text-gray-800">{t("subtitle")}</p>

          <div className="mt-8 flex gap-3">
            <Link className="rounded-lg bg-gray-900 px-4 py-2 text-white" href="/en/login">
              Login
            </Link>
            <Link className="rounded-lg border border-gray-300 px-4 py-2 text-gray-900" href="/en/app">
              App
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

