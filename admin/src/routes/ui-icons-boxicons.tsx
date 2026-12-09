import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-icons-boxicons.css";
export const Route = createFileRoute("/ui-icons-boxicons")({
  head: () => pageHead("Boxicons"),
  component: UiIconsBoxiconsPage,
});
function UiIconsBoxiconsPage() {
  return (
    <div className="ui-icons-boxicons-page">
      <div className="metor-page-heading">
        <h1>Boxicons</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Boxicons
        </div>
      </div>
      <AdminPage slug="ui-icons-boxicons" />
    </div>
  );
}
