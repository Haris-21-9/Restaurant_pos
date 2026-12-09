import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-scatter.css";
export const Route = createFileRoute("/ui-charts-apex-scatter")({
  head: () => pageHead("Scatter"),
  component: UiChartsApexScatterPage,
});
function UiChartsApexScatterPage() {
  return (
    <div className="ui-charts-apex-scatter-page">
      <div className="metor-page-heading">
        <h1>Scatter</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Scatter
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-scatter" />
    </div>
  );
}
