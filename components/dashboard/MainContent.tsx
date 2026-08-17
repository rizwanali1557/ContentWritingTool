"use client";

import { useSidebar } from "./SidebarContext";

export function MainContent({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar();

  return (
    <main
      className={`flex-1 flex flex-col min-w-0 min-h-screen transition-all duration-300 ease-in-out ${
        collapsed ? "md:ml-[72px]" : "md:ml-64"
      }`}
    >
      {children}
    </main>
  );
}
