import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-spinners.css";
export const Route = createFileRoute("/ui-spinners")({
  head: () => pageHead("Spinners"),
  component: UiSpinnersPage,
});
function UiSpinnersPage() {
  return (
    <div className="ui-spinners-page">
      <div className="metor-page-heading">
        <h1>Spinners</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Spinners
        </div>
      </div>
      <AdminPage slug="ui-spinners" />
    </div>
  );
}
