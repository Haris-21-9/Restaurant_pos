import { createFileRoute } from "@tanstack/react-router";
import { InvoiceDetailsPage } from "@/components/metor/InvoiceDetailsPage";
import { pageHead } from "@/lib/metor/data";
import "./invoice-details.css";

export const Route = createFileRoute("/invoice-details")({
  head: () => pageHead("Invoice Details & Tax Receipt"),
  component: InvoiceDetailsRouteComponent,
});

function InvoiceDetailsRouteComponent() {
  return (
    <div className="invoice-details-page">
      <InvoiceDetailsPage />
    </div>
  );
}
