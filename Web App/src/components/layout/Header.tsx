"use client";

import { useState } from "react";
import { Bell, Menu } from "lucide-react";
import { UserMenu } from "@/components/layout/UserMenu";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useAuth } from "@/hooks/useAuth";
import { formatFullDate, getGreeting } from "@/lib/utils";

type HeaderProps = {
  onMenuClick: () => void;
};

export function Header({ onMenuClick }: HeaderProps) {
  const { user, profile } = useAuth();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const firstName = profile?.firstName || user?.displayName?.split(" ")[0] || "there";

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 px-4 py-4 backdrop-blur sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="rounded-xl border border-border bg-card p-2 text-muted transition-colors hover:text-foreground lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-lg font-semibold text-foreground sm:text-xl">
              {getGreeting()}, {firstName}
            </h1>
            <p className="text-sm text-muted">{formatFullDate()}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotificationsOpen((current) => !current)}
              className="rounded-xl border border-border bg-card p-2 text-muted transition-colors hover:text-foreground"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
            </button>
            {notificationsOpen ? (
              <div className="absolute right-0 z-20 mt-2 w-64 rounded-2xl border border-border bg-card p-4 text-sm text-muted shadow-xl">
                No notifications yet.
              </div>
            ) : null}
          </div>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
