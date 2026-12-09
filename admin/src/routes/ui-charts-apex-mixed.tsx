import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-mixed.css";
export const Route = createFileRoute("/ui-charts-apex-mixed")({
  head: () => pageHead("Mixed"),
  component: UiChartsApexMixedPage,
});
function UiChartsApexMixedPage() {
  return (
    <div className="ui-charts-apex-mixed-page">
      <div className="metor-page-heading">
        <h1>Mixed</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Mixed
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-mixed" />
    </div>
  );
}
