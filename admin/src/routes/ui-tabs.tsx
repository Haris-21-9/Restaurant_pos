import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-tabs.css";
export const Route = createFileRoute("/ui-tabs")({
  head: () => pageHead("Tabs"),
  component: UiTabsPage,
});
function UiTabsPage() {
  return (
    <div className="ui-tabs-page">
      <div className="metor-page-heading">
        <h1>Tabs</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Tabs
        </div>
      </div>
      <AdminPage slug="ui-tabs" />
    </div>
  );
}
