import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "The Laureates — Bayero University Kano",
  description:
    "The Laureates, Bayero University Kano final-year medical school cohort dashboard and portal.",
  applicationName: "Laureates '26",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Laureates '26",
  },
  icons: {
    icon: "/laureates-logo-teal.svg",
    apple: "/laureates-logo-teal.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#1E5768",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F8F7F4] text-[#0F172A] selection:bg-[#DBD3C8]/60 selection:text-[#1E5768]">
        {children}
      </body>
    </html>
  );
}
