"use client";

import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";

export default function SettingsPage() {
  const { user, profile, logout } = useAuth();
  const router = useRouter();

  const firstName = profile?.firstName || "—";
  const lastName = profile?.lastName || "—";
  const email = profile?.email || user?.email || "—";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Settings</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Review the account details for this workspace. Additional preferences will be added in a
          later phase.
        </p>
      </div>

      <Card className="max-w-2xl space-y-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">First name</p>
          <p className="mt-1 text-sm text-foreground">{firstName}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Last name</p>
          <p className="mt-1 text-sm text-foreground">{lastName}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Email</p>
          <p className="mt-1 text-sm text-foreground">{email}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">Email verification</p>
          <p className="mt-1 text-sm text-foreground">
            {user?.emailVerified ? "Verified" : "Not verified"}
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={async () => {
            await logout();
            router.replace("/login");
          }}
        >
          Logout
        </Button>
      </Card>
    </div>
  );
}
