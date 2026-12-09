import { createFileRoute } from "@tanstack/react-router";
import { InvoicesListingPage } from "@/components/metor/InvoicesListingPage";
import { pageHead } from "@/lib/metor/data";
import "./invoices.css";

export const Route = createFileRoute("/invoices")({
  head: () => pageHead("Restaurant Invoices"),
  component: InvoicesRouteComponent,
});

function InvoicesRouteComponent() {
  return (
    <div className="invoices-page">
      <InvoicesListingPage />
    </div>
  );
}
