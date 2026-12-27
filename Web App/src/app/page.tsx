"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/hooks/useAuth";

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    router.replace(user.emailVerified ? "/dashboard" : "/verify-email");
  }, [loading, router, user]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <Spinner label="Opening Lattice" />
    </div>
  );
}
