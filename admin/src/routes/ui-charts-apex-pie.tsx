import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-pie.css";
export const Route = createFileRoute("/ui-charts-apex-pie")({
  head: () => pageHead("Pie"),
  component: UiChartsApexPiePage,
});
function UiChartsApexPiePage() {
  return (
    <div className="ui-charts-apex-pie-page">
      <div className="metor-page-heading">
        <h1>Pie</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Pie
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-pie" />
    </div>
  );
}
