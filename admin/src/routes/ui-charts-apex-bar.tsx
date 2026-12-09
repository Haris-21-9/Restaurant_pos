import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-bar.css";
export const Route = createFileRoute("/ui-charts-apex-bar")({
  head: () => pageHead("Bar"),
  component: UiChartsApexBarPage,
});
function UiChartsApexBarPage() {
  return (
    <div className="ui-charts-apex-bar-page">
      <div className="metor-page-heading">
        <h1>Bar</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Bar
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-bar" />
    </div>
  );
}
