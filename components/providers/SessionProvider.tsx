"use client";

import { SessionProvider as NextAuthSessionProvider } from "next-auth/react";
import { TopProgressBar } from "@/components/ui/TopProgressBar";

export function SessionProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextAuthSessionProvider>
      <TopProgressBar />
      {children}
    </NextAuthSessionProvider>
  );
}
