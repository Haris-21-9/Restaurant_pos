import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-tables-gridjs.css";
export const Route = createFileRoute("/ui-tables-gridjs")({
  head: () => pageHead("Grid Js"),
  component: UiTablesGridjsPage,
});
function UiTablesGridjsPage() {
  return (
    <div className="ui-tables-gridjs-page">
      <div className="metor-page-heading">
        <h1>Grid Js</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Grid Js
        </div>
      </div>
      <AdminPage slug="ui-tables-gridjs" />
    </div>
  );
}
