import { ClipboardList } from "lucide-react";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export default function AssignmentsPage() {
  return (
    <PlaceholderPage
      title="Assignments"
      description="Individual product assignments will live here. This section is ready for the next development phase."
      icon={ClipboardList}
      emptyTitle="Assignments are coming soon"
      emptyDescription="You will be able to assign catalog products to clients and track which assignments are active."
    />
  );
}
