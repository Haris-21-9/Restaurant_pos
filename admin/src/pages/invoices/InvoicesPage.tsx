import { InvoicesListingPage } from "@/components/metor/InvoicesListingPage";
import { InvoiceDetailsPage } from "@/components/metor/InvoiceDetailsPage";
import { InvoicesPageProps } from "./InvoicesPage.types";
import "./InvoicesPage.css";

export function InvoicesPage({ slug }: InvoicesPageProps) {
  if (slug === "invoice-details") {
    return <InvoiceDetailsPage />;
  }
  return <InvoicesListingPage />;
}

export default InvoicesPage;
