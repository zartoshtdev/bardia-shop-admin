import type { Metadata } from "next";

import "@fontsource-variable/vazirmatn/wght.css";
import "./globals.css";

import Providers from "./providers";

export const metadata: Metadata = {
  title: "پنل مدیریت فروشگاه",

  description: "سامانه مدیریت فروشگاه",

  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
