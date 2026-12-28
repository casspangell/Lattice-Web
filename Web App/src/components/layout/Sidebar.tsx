"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { NAV_ITEMS } from "@/components/layout/nav";
import { Button } from "@/components/ui/Button";
import { useAssignments } from "@/hooks/useAssignments";
import { useAuth } from "@/hooks/useAuth";
import { useConversations } from "@/hooks/useConversations";
import { cn, getInitials } from "@/lib/utils";

type SidebarProps = {
  open: boolean;
  onClose: () => void;
};

export function Sidebar({ open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, logout } = useAuth();
  const { assignments } = useAssignments(user?.uid);
  const { conversations } = useConversations(user?.uid);
  const newOrderCount = assignments.filter(
    (assignment) => assignment.status === "active" && assignment.reorderRequested,
  ).length;
  const unreadMessageCount = conversations.reduce(
    (total, conversation) => total + conversation.unreadCountForOwner,
    0,
  );

  const firstName = profile?.firstName || user?.displayName?.split(" ")[0] || "Account";
  const lastName = profile?.lastName || user?.displayName?.split(" ").slice(1).join(" ") || "";
  const email = profile?.email || user?.email || "";

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-30 bg-black/50 transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onClose}
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-border bg-sidebar px-4 py-5 transition-transform duration-200 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="px-2">
          <Logo />
        </div>

        <nav className="mt-8 flex-1 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-200",
                  item.href === "/tutorial" && "mt-10",
                  active
                    ? "bg-card text-foreground"
                    : "text-muted hover:bg-card/70 hover:text-foreground",
                )}
              >
                <span
                  className={cn(
                    "h-5 w-1 rounded-full",
                    active ? "bg-accent" : "bg-transparent",
                  )}
                />
                <Icon className={cn("h-4 w-4", active ? "text-accent-secondary" : "text-muted")} />
                <span className="min-w-0 flex-1">{item.label}</span>
                {item.href === "/assignments" && newOrderCount > 0 ? (
                  <span
                    className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f08a24] px-1.5 text-[11px] font-semibold leading-none text-[#111019]"
                    aria-label={`${newOrderCount} new ${newOrderCount === 1 ? "order" : "orders"}`}
                  >
                    {newOrderCount > 99 ? "99+" : newOrderCount}
                  </span>
                ) : null}
                {item.href === "/follow-ups" && unreadMessageCount > 0 ? (
                  <span
                    className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f08a24] px-1.5 text-[11px] font-semibold leading-none text-[#111019]"
                    aria-label={`${unreadMessageCount} unread ${unreadMessageCount === 1 ? "message" : "messages"}`}
                  >
                    {unreadMessageCount > 99 ? "99+" : unreadMessageCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="rounded-2xl border border-border bg-card p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/20 text-sm font-semibold text-accent-secondary">
              {getInitials(firstName, lastName, email)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-foreground">
                {firstName} {lastName}
              </p>
              <p className="truncate text-xs text-muted">{email}</p>
            </div>
          </div>
          <Button variant="ghost" className="mt-3 w-full justify-start" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>
    </>
  );
}
