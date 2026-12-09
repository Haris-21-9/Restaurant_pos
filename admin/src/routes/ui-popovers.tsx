import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-popovers.css";
export const Route = createFileRoute("/ui-popovers")({
  head: () => pageHead("Popovers"),
  component: UiPopoversPage,
});
function UiPopoversPage() {
  return (
    <div className="ui-popovers-page">
      <div className="metor-page-heading">
        <h1>Popovers</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Popovers
        </div>
      </div>
      <AdminPage slug="ui-popovers" />
    </div>
  );
}
