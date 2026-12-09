import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-buttons.css";
export const Route = createFileRoute("/ui-buttons")({
  head: () => pageHead("Buttons"),
  component: UiButtonsPage,
});
function UiButtonsPage() {
  return (
    <div className="ui-buttons-page">
      <div className="metor-page-heading">
        <h1>Buttons</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Buttons
        </div>
      </div>
      <AdminPage slug="ui-buttons" />
    </div>
  );
}
