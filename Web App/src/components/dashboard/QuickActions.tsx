import Link from "next/link";
import { PackagePlus, UserPlus } from "lucide-react";
import { Card } from "@/components/ui/Card";

export function QuickActions() {
  return (
    <Card>
      <h2 className="text-base font-semibold text-foreground">Quick actions</h2>
      <p className="mt-1 text-sm text-muted">Start the next step in your workspace.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link
          href="/clients"
          className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-4 transition-colors hover:border-accent/50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent-secondary">
            <UserPlus className="h-4 w-4" />
          </span>
          <span>
            <span className="block text-sm font-medium text-foreground">Add Client</span>
            <span className="block text-xs text-muted">Open the clients workspace</span>
          </span>
        </Link>
        <Link
          href="/products"
          className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-4 transition-colors hover:border-accent/50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/15 text-accent-secondary">
            <PackagePlus className="h-4 w-4" />
          </span>
          <span>
            <span className="block text-sm font-medium text-foreground">Add Product</span>
            <span className="block text-xs text-muted">Open the product catalog</span>
          </span>
        </Link>
      </div>
    </Card>
  );
}
