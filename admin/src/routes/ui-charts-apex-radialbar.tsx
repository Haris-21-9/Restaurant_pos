import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-radialbar.css";
export const Route = createFileRoute("/ui-charts-apex-radialbar")({
  head: () => pageHead("RadialBar"),
  component: UiChartsApexRadialbarPage,
});
function UiChartsApexRadialbarPage() {
  return (
    <div className="ui-charts-apex-radialbar-page">
      <div className="metor-page-heading">
        <h1>RadialBar</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> RadialBar
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-radialbar" />
    </div>
  );
}
