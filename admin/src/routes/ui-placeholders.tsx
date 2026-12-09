import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-placeholders.css";
export const Route = createFileRoute("/ui-placeholders")({
  head: () => pageHead("Placeholders"),
  component: UiPlaceholdersPage,
});
function UiPlaceholdersPage() {
  return (
    <div className="ui-placeholders-page">
      <div className="metor-page-heading">
        <h1>Placeholders</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Placeholders
        </div>
      </div>
      <AdminPage slug="ui-placeholders" />
    </div>
  );
}
