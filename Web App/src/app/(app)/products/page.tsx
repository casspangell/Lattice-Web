import { Package } from "lucide-react";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";

export default function ProductsPage() {
  return (
    <PlaceholderPage
      title="Product Catalog"
      description="Your product catalog will live here. This section is ready for the next development phase."
      icon={Package}
      emptyTitle="Product catalog is coming soon"
      emptyDescription="You will be able to add products, keep catalog details organized, and prepare items for client assignment."
    />
  );
}
