import type { Metadata } from "next";
import { Sora, DM_Sans } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { SessionProvider } from "@/components/providers/SessionProvider";
import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  variable: "--font-sora",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ContentAI — AI Content Writing Dashboard",
  description:
    "Professional AI-powered content writing, humanization, and SEO optimization tool",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sora.variable} ${dmSans.variable}`}>
      <body>
        <SessionProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "#111318",
                color: "#F0F2FF",
                border: "1px solid #2A2D3A",
              },
            }}
          />
        </SessionProvider>
      </body>
    </html>
  );
}
