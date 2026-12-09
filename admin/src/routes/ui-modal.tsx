import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-modal.css";
export const Route = createFileRoute("/ui-modal")({
  head: () => pageHead("Modal"),
  component: UiModalPage,
});
function UiModalPage() {
  return (
    <div className="ui-modal-page">
      <div className="metor-page-heading">
        <h1>Modal</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Modal
        </div>
      </div>
      <AdminPage slug="ui-modal" />
    </div>
  );
}
