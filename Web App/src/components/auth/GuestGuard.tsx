"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/hooks/useAuth";

export function GuestGuard({ children }: { children: ReactNode }) {
  const { user, loading, registering } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || registering || !user) {
      return;
    }

    router.replace(user.emailVerified ? "/dashboard" : "/verify-email");
  }, [loading, registering, router, user]);

  if (loading || (user && !registering)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Spinner label="Loading" />
      </div>
    );
  }

  return children;
}
