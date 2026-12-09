import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-forms-editors.css";
export const Route = createFileRoute("/ui-forms-editors")({
  head: () => pageHead("Editors"),
  component: UiFormsEditorsPage,
});
function UiFormsEditorsPage() {
  return (
    <div className="ui-forms-editors-page">
      <div className="metor-page-heading">
        <h1>Editors</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Editors
        </div>
      </div>
      <AdminPage slug="ui-forms-editors" />
    </div>
  );
}
