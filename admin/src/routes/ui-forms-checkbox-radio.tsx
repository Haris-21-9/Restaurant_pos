import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-forms-checkbox-radio.css";
export const Route = createFileRoute("/ui-forms-checkbox-radio")({
  head: () => pageHead("Checkbox & Radio"),
  component: UiFormsCheckboxRadioPage,
});
function UiFormsCheckboxRadioPage() {
  return (
    <div className="ui-forms-checkbox-radio-page">
      <div className="metor-page-heading">
        <h1>Checkbox &amp; Radio</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Checkbox &amp; Radio
        </div>
      </div>
      <AdminPage slug="ui-forms-checkbox-radio" />
    </div>
  );
}
