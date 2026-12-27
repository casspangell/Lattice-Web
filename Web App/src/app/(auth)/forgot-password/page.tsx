import { GuestGuard } from "@/components/auth/GuestGuard";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export default function ForgotPasswordPage() {
  return (
    <GuestGuard>
      <AuthScreen
        title="Reset password"
        description="Enter your email and we will send a reset link if an account exists."
      >
        <ForgotPasswordForm />
      </AuthScreen>
    </GuestGuard>
  );
}
