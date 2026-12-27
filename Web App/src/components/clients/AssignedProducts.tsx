import { Package } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export function AssignedProducts() {
  return (
    <EmptyState
      icon={Package}
      title="No assigned products"
      description="Product assignments will appear here after the catalog and assignment tools are added."
    />
  );
}
