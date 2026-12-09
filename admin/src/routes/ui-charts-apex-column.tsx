import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-column.css";
export const Route = createFileRoute("/ui-charts-apex-column")({
  head: () => pageHead("Column"),
  component: UiChartsApexColumnPage,
});
function UiChartsApexColumnPage() {
  return (
    <div className="ui-charts-apex-column-page">
      <div className="metor-page-heading">
        <h1>Column</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Column
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-column" />
    </div>
  );
}
