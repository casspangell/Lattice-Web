"use client";

import Link from "next/link";
import { ClipboardCheck, Package, PackagePlus, UserCheck, Users } from "lucide-react";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { RecentActivity } from "@/components/dashboard/RecentActivity";
import { StatCard } from "@/components/dashboard/StatCard";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { useAssignments } from "@/hooks/useAssignments";
import { useAuth } from "@/hooks/useAuth";
import { useDashboardData } from "@/hooks/useDashboardData";

export default function DashboardPage() {
  const { user } = useAuth();
  const { stats, activity, loading, error, reload } = useDashboardData(user?.uid);
  const { assignments, loading: assignmentsLoading } = useAssignments(user?.uid);
  const refillRequests = assignments.filter(
    (assignment) => assignment.status === "active" && assignment.reorderRequested,
  ).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Dashboard</h2>
        <p className="mt-2 text-sm text-muted">
          Live totals from your workspace. Archived clients are excluded from client totals.
        </p>
      </div>

      {error ? (
        <div className="space-y-3">
          <Alert tone="error">{error}</Alert>
          <Button variant="secondary" onClick={() => void reload()}>
            Try again
          </Button>
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Clients" value={stats.totalClients} icon={Users} loading={loading} />
        <StatCard
          label="Active Clients"
          value={stats.activeClients}
          icon={UserCheck}
          loading={loading}
        />
        <StatCard
          label="Total Products"
          value={stats.totalProducts}
          icon={Package}
          loading={loading}
        />
        <StatCard
          label="Total Assignments"
          value={stats.totalAssignments}
          icon={ClipboardCheck}
          loading={loading}
        />
        <StatCard
          label="Active Product Assignments"
          value={stats.activeAssignments}
          icon={ClipboardCheck}
          loading={loading}
        />
        <Link href="/assignments?refill=1" className="block">
          <StatCard
            label="Refill requests"
            value={refillRequests}
            icon={PackagePlus}
            loading={assignmentsLoading}
          />
        </Link>
      </section>

      <QuickActions />
      <RecentActivity items={activity} loading={loading} />
    </div>
  );
}
