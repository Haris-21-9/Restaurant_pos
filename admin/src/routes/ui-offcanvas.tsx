import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-offcanvas.css";
export const Route = createFileRoute("/ui-offcanvas")({
  head: () => pageHead("Offcanvas"),
  component: UiOffcanvasPage,
});
function UiOffcanvasPage() {
  return (
    <div className="ui-offcanvas-page">
      <div className="metor-page-heading">
        <h1>Offcanvas</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Offcanvas
        </div>
      </div>
      <AdminPage slug="ui-offcanvas" />
    </div>
  );
}
