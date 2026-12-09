import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./pages-pricing.css";
export const Route = createFileRoute("/pages-pricing")({
  head: () => pageHead("Pricing"),
  component: PagesPricingPage,
});
function PagesPricingPage() {
  return (
    <div className="pages-pricing-page">
      <div className="metor-page-heading">
        <h1>Pricing</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Pricing
        </div>
      </div>
      <AdminPage slug="pages-pricing" />
    </div>
  );
}
