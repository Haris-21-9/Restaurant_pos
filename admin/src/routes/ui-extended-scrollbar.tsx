import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-extended-scrollbar.css";
export const Route = createFileRoute("/ui-extended-scrollbar")({
  head: () => pageHead("Scrollbar"),
  component: UiExtendedScrollbarPage,
});
function UiExtendedScrollbarPage() {
  return (
    <div className="ui-extended-scrollbar-page">
      <div className="metor-page-heading">
        <h1>Scrollbar</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Scrollbar
        </div>
      </div>
      <AdminPage slug="ui-extended-scrollbar" />
    </div>
  );
}
