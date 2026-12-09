import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-treemap.css";
export const Route = createFileRoute("/ui-charts-apex-treemap")({
  head: () => pageHead("Treemap"),
  component: UiChartsApexTreemapPage,
});
function UiChartsApexTreemapPage() {
  return (
    <div className="ui-charts-apex-treemap-page">
      <div className="metor-page-heading">
        <h1>Treemap</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Treemap
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-treemap" />
    </div>
  );
}
