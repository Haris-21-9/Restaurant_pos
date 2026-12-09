import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-timeline.css";
export const Route = createFileRoute("/ui-charts-apex-timeline")({
  head: () => pageHead("Timeline"),
  component: UiChartsApexTimelinePage,
});
function UiChartsApexTimelinePage() {
  return (
    <div className="ui-charts-apex-timeline-page">
      <div className="metor-page-heading">
        <h1>Timeline</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Timeline
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-timeline" />
    </div>
  );
}
