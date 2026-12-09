import { createFileRoute } from "@tanstack/react-router";
import { SupplierManagementPage } from "@/components/metor/SupplierManagementPage";
import { pageHead } from "@/lib/metor/data";
import "./customers.css";

export const Route = createFileRoute("/customers")({
  head: () => pageHead("Supplier Management"),
  component: CustomersRouteComponent,
});

function CustomersRouteComponent() {
  return (
    <div className="customers-page-wrapper">
      <SupplierManagementPage />
    </div>
  );
}
