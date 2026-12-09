import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-forms-choices.css";
export const Route = createFileRoute("/ui-forms-choices")({
  head: () => pageHead("Choice Select"),
  component: UiFormsChoicesPage,
});
function UiFormsChoicesPage() {
  return (
    <div className="ui-forms-choices-page">
      <div className="metor-page-heading">
        <h1>Choice Select</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Choice Select
        </div>
      </div>
      <AdminPage slug="ui-forms-choices" />
    </div>
  );
}
