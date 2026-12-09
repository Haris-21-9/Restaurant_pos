import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-breadcrumb.css";
export const Route = createFileRoute("/ui-breadcrumb")({
  head: () => pageHead("Breadcrumb"),
  component: UiBreadcrumbPage,
});
function UiBreadcrumbPage() {
  return (
    <div className="ui-breadcrumb-page">
      <div className="metor-page-heading">
        <h1>Breadcrumb</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Breadcrumb
        </div>
      </div>
      <AdminPage slug="ui-breadcrumb" />
    </div>
  );
}
