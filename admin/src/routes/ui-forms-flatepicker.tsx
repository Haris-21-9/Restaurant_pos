import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-forms-flatepicker.css";
export const Route = createFileRoute("/ui-forms-flatepicker")({
  head: () => pageHead("Flatepicker"),
  component: UiFormsFlatepickerPage,
});
function UiFormsFlatepickerPage() {
  return (
    <div className="ui-forms-flatepicker-page">
      <div className="metor-page-heading">
        <h1>Flatepicker</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Flatepicker
        </div>
      </div>
      <AdminPage slug="ui-forms-flatepicker" />
    </div>
  );
}
