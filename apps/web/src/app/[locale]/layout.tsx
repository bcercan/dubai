import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { localeDir, type AppLocale, isLocale } from "../../i18n/routing";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    // Next will render 404 automatically if we throw here,
    // but keeping it simple for now.
    // eslint-disable-next-line no-throw-literal
    throw new Error("Invalid locale");
  }

  const messages = await getMessages();
  const dir = localeDir(locale as AppLocale);

  return (
    <html lang={locale} dir={dir}>
      <body className="antialiased">
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}

