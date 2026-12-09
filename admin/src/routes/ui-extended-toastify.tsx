import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-extended-toastify.css";
export const Route = createFileRoute("/ui-extended-toastify")({
  head: () => pageHead("Toastify"),
  component: UiExtendedToastifyPage,
});
function UiExtendedToastifyPage() {
  return (
    <div className="ui-extended-toastify-page">
      <div className="metor-page-heading">
        <h1>Toastify</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Toastify
        </div>
      </div>
      <AdminPage slug="ui-extended-toastify" />
    </div>
  );
}
