import { GuestGuard } from "@/components/auth/GuestGuard";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <GuestGuard>
      <AuthScreen title="Sign in" description="Access your Lattice workspace.">
        <LoginForm />
      </AuthScreen>
    </GuestGuard>
  );
}
