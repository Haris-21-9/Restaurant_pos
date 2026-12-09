import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-forms-basic.css";
export const Route = createFileRoute("/ui-forms-basic")({
  head: () => pageHead("Basic Elements"),
  component: UiFormsBasicPage,
});
function UiFormsBasicPage() {
  return (
    <div className="ui-forms-basic-page">
      <div className="metor-page-heading">
        <h1>Basic Elements</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Basic Elements
        </div>
      </div>
      <AdminPage slug="ui-forms-basic" />
    </div>
  );
}
