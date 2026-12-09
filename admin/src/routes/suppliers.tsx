import { createFileRoute } from "@tanstack/react-router";
import { SupplierManagementPage } from "@/components/metor/SupplierManagementPage";
import { pageHead } from "@/lib/metor/data";

export const Route = createFileRoute("/suppliers")({
  head: () => pageHead("Supplier Management"),
  component: SuppliersRouteComponent,
});

function SuppliersRouteComponent() {
  return (
    <div className="suppliers-route-page">
      <SupplierManagementPage />
    </div>
  );
}
