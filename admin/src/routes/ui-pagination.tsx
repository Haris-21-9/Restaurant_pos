import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-pagination.css";
export const Route = createFileRoute("/ui-pagination")({
  head: () => pageHead("Pagination"),
  component: UiPaginationPage,
});
function UiPaginationPage() {
  return (
    <div className="ui-pagination-page">
      <div className="metor-page-heading">
        <h1>Pagination</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Pagination
        </div>
      </div>
      <AdminPage slug="ui-pagination" />
    </div>
  );
}
