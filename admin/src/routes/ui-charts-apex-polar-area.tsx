import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-polar-area.css";
export const Route = createFileRoute("/ui-charts-apex-polar-area")({
  head: () => pageHead("Polar Area"),
  component: UiChartsApexPolarAreaPage,
});
function UiChartsApexPolarAreaPage() {
  return (
    <div className="ui-charts-apex-polar-area-page">
      <div className="metor-page-heading">
        <h1>Polar Area</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Polar Area
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-polar-area" />
    </div>
  );
}
