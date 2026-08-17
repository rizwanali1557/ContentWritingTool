"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard,
  PenTool,
  Bot,
  BookOpen,
  History,
  Settings,
  Sparkles,
  Menu,
  X,
  BarChart3,
  LayoutTemplate,
  CreditCard,
  LogOut,
  User,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState } from "react";
import { useSidebar } from "./SidebarContext";

const mainNav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/content", label: "Single Content Generator", icon: PenTool },
  { href: "/advanced-article", label: "Advanced Article", icon: BookOpen },
  { href: "/pro-advanced-article", label: "Pro Advanced Article", icon: Sparkles },
  { href: "/humanize", label: "AI Humanizer", icon: Bot },
  { href: "/history", label: "Content History", icon: History },
];

const proNav = [
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/templates", label: "Templates", icon: LayoutTemplate },
  { href: "/billing", label: "Billing & Plans", icon: CreditCard },
];

function NavLink({
  href,
  label,
  icon: Icon,
  isActive,
  collapsed,
  onClick,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive: boolean;
  collapsed: boolean;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      title={collapsed ? label : undefined}
      className={`flex items-center gap-3 rounded-input text-sm transition-all ${
        collapsed ? "justify-center px-2 py-2.5" : "px-3 py-2.5"
      } ${
        isActive
          ? "bg-primary/15 text-primary border border-primary/20"
          : "text-text-secondary hover:text-text-primary hover:bg-surface-2"
      }`}
    >
      <Icon className="w-5 h-5 shrink-0" />
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { collapsed, toggleCollapsed } = useSidebar();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);
  const isCollapsed = collapsed && !mobileOpen;

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed top-4 left-4 z-40 p-2 bg-surface border border-border rounded-input"
      >
        <Menu className="w-5 h-5 text-text-primary" />
      </button>

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40"
          onClick={closeMobile}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-screen bg-surface border-r border-border flex flex-col transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-[72px]" : "w-64"
        } ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <button
          onClick={closeMobile}
          className="md:hidden absolute top-4 right-4 text-text-muted z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header — fixed */}
        <div
          className={`shrink-0 flex items-center border-b border-border h-16 ${
            isCollapsed ? "justify-center px-2" : "justify-between px-4"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-indigo-500 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            {!isCollapsed && (
              <span className="font-heading font-semibold text-text-primary truncate">
                ContentAI
              </span>
            )}
          </div>
          {!isCollapsed && (
            <button
              onClick={toggleCollapsed}
              className="hidden md:flex p-1.5 text-text-muted hover:text-text-primary hover:bg-surface-2 rounded-input transition-colors shrink-0"
              title="Collapse sidebar"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Nav — scrollable only */}
        <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-6 scrollbar-thin">
          <div className="space-y-1">
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-2">
                Workspace
              </p>
            )}
            {mainNav.map((item) => (
              <NavLink
                key={item.href}
                {...item}
                collapsed={isCollapsed}
                isActive={pathname === item.href}
                onClick={closeMobile}
              />
            ))}
          </div>

          <div className="space-y-1">
            {!isCollapsed && (
              <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-text-muted mb-2">
                Professional
              </p>
            )}
            {proNav.map((item) => (
              <NavLink
                key={item.href}
                {...item}
                collapsed={isCollapsed}
                isActive={pathname === item.href}
                onClick={closeMobile}
              />
            ))}
            <NavLink
              href="/settings"
              label="Settings"
              icon={Settings}
              collapsed={isCollapsed}
              isActive={pathname === "/settings"}
              onClick={closeMobile}
            />
          </div>
        </nav>

        {/* Expand button when collapsed */}
        {isCollapsed && (
          <div className="shrink-0 px-2 pb-2 hidden md:block">
            <button
              onClick={toggleCollapsed}
              title="Expand sidebar"
              className="w-full flex justify-center p-2 text-text-muted hover:text-text-primary hover:bg-surface-2 rounded-input transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Footer — fixed at bottom */}
        <div className="shrink-0 border-t border-border p-3 space-y-2 bg-surface">
          {!isCollapsed ? (
            <>
              <div className="flex items-center gap-2.5 px-2 py-2">
                <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden shrink-0">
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
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-text-primary truncate">
                    {session?.user?.name || "User"}
                  </p>
                  <p className="text-[11px] text-text-muted truncate">
                    {session?.user?.email}
                  </p>
                </div>
              </div>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-input text-sm font-medium text-danger bg-danger/10 border border-danger/20 hover:bg-danger/20 transition-all"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div
                className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center overflow-hidden"
                title={session?.user?.name || "User"}
              >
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
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                title="Sign Out"
                className="w-full flex items-center justify-center p-2.5 rounded-input text-danger bg-danger/10 border border-danger/20 hover:bg-danger/20 transition-all"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
