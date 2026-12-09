import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-forms-validation.css";
export const Route = createFileRoute("/ui-forms-validation")({
  head: () => pageHead("Validation"),
  component: UiFormsValidationPage,
});
function UiFormsValidationPage() {
  return (
    <div className="ui-forms-validation-page">
      <div className="metor-page-heading">
        <h1>Validation</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Validation
        </div>
      </div>
      <AdminPage slug="ui-forms-validation" />
    </div>
  );
}
