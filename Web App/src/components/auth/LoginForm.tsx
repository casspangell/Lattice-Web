"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FirebaseSetupNotice } from "@/components/auth/FirebaseSetupNotice";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/hooks/useAuth";
import { loginUser } from "@/lib/auth";
import { getAuthErrorMessage } from "@/lib/errors";
import { isValidEmail } from "@/lib/utils";

export function LoginForm() {
  const { configured } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }

    if (!password) {
      setError("Enter your password.");
      return;
    }

    setSubmitting(true);

    try {
      const user = await loginUser({ email, password, rememberMe });
      router.replace(user.emailVerified ? "/dashboard" : "/verify-email");
    } catch (loginError) {
      setError(getAuthErrorMessage(loginError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {configured ? null : <FirebaseSetupNotice />}
      {error ? <Alert tone="error">{error}</Alert> : null}

      <Input
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="you@company.com"
        required
      />
      <Input
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        placeholder="Enter your password"
        required
      />

      <div className="flex items-center justify-between gap-3 text-sm">
        <label className="flex items-center gap-2 text-muted">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            className="h-4 w-4 rounded border-border bg-background accent-accent"
          />
          Remember login session
        </label>
        <Link href="/forgot-password" className="text-accent-secondary transition-colors hover:text-foreground">
          Forgot password
        </Link>
      </div>

      <Button type="submit" className="w-full" disabled={!configured || submitting}>
        {submitting ? "Signing in..." : "Sign in"}
      </Button>

      <p className="text-center text-sm text-muted">
        Need an account?{" "}
        <Link href="/register" className="text-accent-secondary transition-colors hover:text-foreground">
          Create one
        </Link>
      </p>
    </form>
  );
}
