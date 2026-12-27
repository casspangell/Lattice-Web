import { AuthScreen } from "@/components/auth/AuthScreen";
import { VerifyEmailPanel } from "@/components/auth/VerifyEmailPanel";

export default function VerifyEmailPage() {
  return (
    <AuthScreen
      title="Verify your email"
      description="Confirm your email address before opening the dashboard."
    >
      <VerifyEmailPanel />
    </AuthScreen>
  );
}
