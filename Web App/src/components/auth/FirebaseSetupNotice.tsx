import { Alert } from "@/components/ui/Alert";

export function FirebaseSetupNotice() {
  return (
    <Alert tone="info">
      Firebase is not configured yet. Copy .env.example to .env.local and add your project keys, then
      restart the development server.
    </Alert>
  );
}
