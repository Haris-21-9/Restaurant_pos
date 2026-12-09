import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./pages-timeline.css";
export const Route = createFileRoute("/pages-timeline")({
  head: () => pageHead("Timeline"),
  component: PagesTimelinePage,
});
function PagesTimelinePage() {
  return (
    <div className="pages-timeline-page">
      <div className="metor-page-heading">
        <h1>Timeline</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Timeline
        </div>
      </div>
      <AdminPage slug="pages-timeline" />
    </div>
  );
}
