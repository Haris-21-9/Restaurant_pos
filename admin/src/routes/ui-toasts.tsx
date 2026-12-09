import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-toasts.css";
export const Route = createFileRoute("/ui-toasts")({
  head: () => pageHead("Toasts"),
  component: UiToastsPage,
});
function UiToastsPage() {
  return (
    <div className="ui-toasts-page">
      <div className="metor-page-heading">
        <h1>Toasts</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Toasts
        </div>
      </div>
      <AdminPage slug="ui-toasts" />
    </div>
  );
}
