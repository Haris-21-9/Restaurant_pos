import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-scrollspy.css";
export const Route = createFileRoute("/ui-scrollspy")({
  head: () => pageHead("Scrollspy"),
  component: UiScrollspyPage,
});
function UiScrollspyPage() {
  return (
    <div className="ui-scrollspy-page">
      <div className="metor-page-heading">
        <h1>Scrollspy</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Scrollspy
        </div>
      </div>
      <AdminPage slug="ui-scrollspy" />
    </div>
  );
}
