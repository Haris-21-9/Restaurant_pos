import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-heatmap.css";
export const Route = createFileRoute("/ui-charts-apex-heatmap")({
  head: () => pageHead("Heatmap"),
  component: UiChartsApexHeatmapPage,
});
function UiChartsApexHeatmapPage() {
  return (
    <div className="ui-charts-apex-heatmap-page">
      <div className="metor-page-heading">
        <h1>Heatmap</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Heatmap
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-heatmap" />
    </div>
  );
}
