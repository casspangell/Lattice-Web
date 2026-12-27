import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

type AuthScreenProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function AuthScreen({ title, description, children }: AuthScreenProps) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(280px,420px)_1fr]">
      <aside className="hidden border-r border-border bg-sidebar px-10 py-12 lg:flex lg:flex-col lg:justify-between">
        <Logo href="/login" />
        <div className="space-y-4">
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-accent-secondary">
            Client workspace
          </p>
          <h1 className="max-w-sm text-4xl font-semibold leading-tight text-foreground">
            Keep clients, products, and assignments in one place.
          </h1>
          <p className="max-w-sm text-sm leading-6 text-muted">
            Lattice gives each account a private workspace for managing relationships and catalog
            activity.
          </p>
        </div>
        <p className="text-sm text-muted">Secure access for individual accounts.</p>
      </aside>

      <main className="relative flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <ThemeToggle />
        </div>
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo href="/login" />
          </div>
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h2 className="text-2xl font-semibold text-foreground">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
