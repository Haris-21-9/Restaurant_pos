import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-forms-input-mask.css";
export const Route = createFileRoute("/ui-forms-input-mask")({
  head: () => pageHead("Input Mask"),
  component: UiFormsInputMaskPage,
});
function UiFormsInputMaskPage() {
  return (
    <div className="ui-forms-input-mask-page">
      <div className="metor-page-heading">
        <h1>Input Mask</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Input Mask
        </div>
      </div>
      <AdminPage slug="ui-forms-input-mask" />
    </div>
  );
}
