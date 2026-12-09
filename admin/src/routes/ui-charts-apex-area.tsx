import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-area.css";
export const Route = createFileRoute("/ui-charts-apex-area")({
  head: () => pageHead("Area"),
  component: UiChartsApexAreaPage,
});
function UiChartsApexAreaPage() {
  return (
    <div className="ui-charts-apex-area-page">
      <div className="metor-page-heading">
        <h1>Area</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Area
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-area" />
    </div>
  );
}
