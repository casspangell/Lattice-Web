"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useAuth } from "@/hooks/useAuth";
import { reloadCurrentUser, resendVerificationEmail } from "@/lib/auth";
import { getAuthErrorMessage } from "@/lib/errors";

export function VerifyEmailPanel() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!user) {
      router.replace("/login");
      return;
    }

    if (user.emailVerified) {
      router.replace("/dashboard");
    }
  }, [loading, router, user]);

  async function handleResend() {
    if (!user) {
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      await resendVerificationEmail(user);
      setMessage("Verification email sent. Check your inbox and spam folder.");
    } catch (resendError) {
      setError(getAuthErrorMessage(resendError));
    } finally {
      setBusy(false);
    }
  }

  async function handleRefresh() {
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const refreshed = await reloadCurrentUser();

      if (refreshed?.emailVerified) {
        router.replace("/dashboard");
        return;
      }

      setMessage("Your email is not verified yet. Open the link in the email, then try again.");
    } catch (refreshError) {
      setError(getAuthErrorMessage(refreshError));
    } finally {
      setBusy(false);
    }
  }

  if (loading || !user || user.emailVerified) {
    return <Spinner label="Checking verification status" />;
  }

  return (
    <div className="space-y-4">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      <p className="text-sm leading-6 text-muted">
        We sent a verification link to <span className="text-foreground">{user.email}</span>. Verify
        your email to open the dashboard.
      </p>
      <Button className="w-full" onClick={handleRefresh} disabled={busy}>
        {busy ? "Checking..." : "I have verified my email"}
      </Button>
      <Button className="w-full" variant="secondary" onClick={handleResend} disabled={busy}>
        Resend verification email
      </Button>
      <Button
        className="w-full"
        variant="ghost"
        onClick={async () => {
          await logout();
          router.replace("/login");
        }}
      >
        Use a different account
      </Button>
    </div>
  );
}
