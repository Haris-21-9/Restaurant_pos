import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-progress.css";
export const Route = createFileRoute("/ui-progress")({
  head: () => pageHead("Progress"),
  component: UiProgressPage,
});
function UiProgressPage() {
  return (
    <div className="ui-progress-page">
      <div className="metor-page-heading">
        <h1>Progress</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Progress
        </div>
      </div>
      <AdminPage slug="ui-progress" />
    </div>
  );
}
