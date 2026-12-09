import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./pages-faqs.css";
export const Route = createFileRoute("/pages-faqs")({
  head: () => pageHead("FAQs"),
  component: PagesFaqsPage,
});
function PagesFaqsPage() {
  return (
    <div className="pages-faqs-page">
      <div className="metor-page-heading">
        <h1>FAQs</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> FAQs
        </div>
      </div>
      <AdminPage slug="pages-faqs" />
    </div>
  );
}
