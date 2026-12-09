import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-collapse.css";
export const Route = createFileRoute("/ui-collapse")({
  head: () => pageHead("Collapse"),
  component: UiCollapsePage,
});
function UiCollapsePage() {
  return (
    <div className="ui-collapse-page">
      <div className="metor-page-heading">
        <h1>Collapse</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Collapse
        </div>
      </div>
      <AdminPage slug="ui-collapse" />
    </div>
  );
}
