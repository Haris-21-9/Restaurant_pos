import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-tooltips.css";
export const Route = createFileRoute("/ui-tooltips")({
  head: () => pageHead("Tooltips"),
  component: UiTooltipsPage,
});
function UiTooltipsPage() {
  return (
    <div className="ui-tooltips-page">
      <div className="metor-page-heading">
        <h1>Tooltips</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Tooltips
        </div>
      </div>
      <AdminPage slug="ui-tooltips" />
    </div>
  );
}
