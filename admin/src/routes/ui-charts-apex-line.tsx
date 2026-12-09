import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-line.css";
export const Route = createFileRoute("/ui-charts-apex-line")({
  head: () => pageHead("Line"),
  component: UiChartsApexLinePage,
});
function UiChartsApexLinePage() {
  return (
    <div className="ui-charts-apex-line-page">
      <div className="metor-page-heading">
        <h1>Line</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Line
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-line" />
    </div>
  );
}
