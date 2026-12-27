"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { FirebaseSetupNotice } from "@/components/auth/FirebaseSetupNotice";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/hooks/useAuth";
import { requestPasswordReset } from "@/lib/auth";
import { getAuthErrorMessage } from "@/lib/errors";
import { isValidEmail } from "@/lib/utils";

export function ForgotPasswordForm() {
  const { configured } = useAuth();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }

    setSubmitting(true);

    try {
      await requestPasswordReset(email);
      setSuccess("If an account exists for that email, a password reset link has been sent.");
    } catch (resetError) {
      const message = getAuthErrorMessage(resetError);
      if (message.includes("No account was found")) {
        setSuccess("If an account exists for that email, a password reset link has been sent.");
      } else {
        setError(message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {configured ? null : <FirebaseSetupNotice />}
      {error ? <Alert tone="error">{error}</Alert> : null}
      {success ? <Alert tone="success">{success}</Alert> : null}

      <Input
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />

      <Button type="submit" className="w-full" disabled={!configured || submitting}>
        {submitting ? "Sending reset link..." : "Send reset link"}
      </Button>

      <p className="text-center text-sm text-muted">
        Remembered your password?{" "}
        <Link href="/login" className="text-accent-secondary transition-colors hover:text-foreground">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
