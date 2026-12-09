import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-bubble.css";
export const Route = createFileRoute("/ui-charts-apex-bubble")({
  head: () => pageHead("Bubble"),
  component: UiChartsApexBubblePage,
});
function UiChartsApexBubblePage() {
  return (
    <div className="ui-charts-apex-bubble-page">
      <div className="metor-page-heading">
        <h1>Bubble</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Bubble
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-bubble" />
    </div>
  );
}
