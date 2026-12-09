import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-boxplot.css";
export const Route = createFileRoute("/ui-charts-apex-boxplot")({
  head: () => pageHead("Boxplot"),
  component: UiChartsApexBoxplotPage,
});
function UiChartsApexBoxplotPage() {
  return (
    <div className="ui-charts-apex-boxplot-page">
      <div className="metor-page-heading">
        <h1>Boxplot</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Boxplot
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-boxplot" />
    </div>
  );
}
