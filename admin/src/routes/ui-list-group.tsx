import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-list-group.css";
export const Route = createFileRoute("/ui-list-group")({
  head: () => pageHead("List Group"),
  component: UiListGroupPage,
});
function UiListGroupPage() {
  return (
    <div className="ui-list-group-page">
      <div className="metor-page-heading">
        <h1>List Group</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> List Group
        </div>
      </div>
      <AdminPage slug="ui-list-group" />
    </div>
  );
}
