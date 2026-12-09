import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-forms-clipboard.css";
export const Route = createFileRoute("/ui-forms-clipboard")({
  head: () => pageHead("Clipboard"),
  component: UiFormsClipboardPage,
});
function UiFormsClipboardPage() {
  return (
    <div className="ui-forms-clipboard-page">
      <div className="metor-page-heading">
        <h1>Clipboard</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Clipboard
        </div>
      </div>
      <AdminPage slug="ui-forms-clipboard" />
    </div>
  );
}
