"use client";

import { signOut, useSession } from "next-auth/react";
import { Bell, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function TopBar({ title }: { title: string }) {
  const { data: session } = useSession();

  return (
    <header className="h-16 border-b border-border bg-surface/80 backdrop-blur-sm flex items-center justify-between px-4 md:px-6 sticky top-0 z-30">
      <h1 className="font-heading text-xl text-text-primary ml-12 md:ml-0">
        {title}
      </h1>

      <div className="flex items-center gap-3">
        <button className="p-2 text-text-muted hover:text-text-primary transition-colors rounded-input hover:bg-surface-2">
          <Bell className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-2 rounded-input border border-border">
          <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden shrink-0">
            {session?.user?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={session.user.image}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-4 h-4 text-primary" />
            )}
          </div>
          <span className="text-sm text-text-secondary hidden sm:block">
            {session?.user?.name || session?.user?.email}
          </span>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut className="w-4 h-4" />
        </Button>
      </div>
    </header>
  );
}
