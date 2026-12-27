import { GuestGuard } from "@/components/auth/GuestGuard";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { RegisterForm } from "@/components/auth/RegisterForm";

export default function RegisterPage() {
  return (
    <GuestGuard>
      <AuthScreen
        title="Create your account"
        description="Register to start a private Lattice workspace."
      >
        <RegisterForm />
      </AuthScreen>
    </GuestGuard>
  );
}
