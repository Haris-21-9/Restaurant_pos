import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-extended-sweetalert.css";
export const Route = createFileRoute("/ui-extended-sweetalert")({
  head: () => pageHead("Sweet Alert"),
  component: UiExtendedSweetalertPage,
});
function UiExtendedSweetalertPage() {
  return (
    <div className="ui-extended-sweetalert-page">
      <div className="metor-page-heading">
        <h1>Sweet Alert</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Sweet Alert
        </div>
      </div>
      <AdminPage slug="ui-extended-sweetalert" />
    </div>
  );
}
