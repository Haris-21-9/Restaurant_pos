import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-dropdown.css";
export const Route = createFileRoute("/ui-dropdown")({
  head: () => pageHead("Dropdown"),
  component: UiDropdownPage,
});
function UiDropdownPage() {
  return (
    <div className="ui-dropdown-page">
      <div className="metor-page-heading">
        <h1>Dropdown</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Dropdown
        </div>
      </div>
      <AdminPage slug="ui-dropdown" />
    </div>
  );
}
