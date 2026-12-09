import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-radar.css";
export const Route = createFileRoute("/ui-charts-apex-radar")({
  head: () => pageHead("Radar"),
  component: UiChartsApexRadarPage,
});
function UiChartsApexRadarPage() {
  return (
    <div className="ui-charts-apex-radar-page">
      <div className="metor-page-heading">
        <h1>Radar</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Radar
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-radar" />
    </div>
  );
}
