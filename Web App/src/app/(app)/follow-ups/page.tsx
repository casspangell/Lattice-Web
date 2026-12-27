import { CalendarClock } from "lucide-react";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export default function FollowUpsPage() {
  return (
    <PlaceholderPage
      title="Follow-ups"
      description="Client follow-ups will live here. This section is ready for the next development phase."
      icon={CalendarClock}
      emptyTitle="Follow-ups are coming soon"
      emptyDescription="You will be able to schedule and review follow-up work for each client from this workspace."
    />
  );
}
