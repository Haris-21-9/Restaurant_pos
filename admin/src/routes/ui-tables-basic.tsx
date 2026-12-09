import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-tables-basic.css";
export const Route = createFileRoute("/ui-tables-basic")({
  head: () => pageHead("Basic Tables"),
  component: UiTablesBasicPage,
});
function UiTablesBasicPage() {
  return (
    <div className="ui-tables-basic-page">
      <div className="metor-page-heading">
        <h1>Basic Tables</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Basic Tables
        </div>
      </div>
      <AdminPage slug="ui-tables-basic" />
    </div>
  );
}
