import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-icons-solar.css";
export const Route = createFileRoute("/ui-icons-solar")({
  head: () => pageHead("Solar Icons"),
  component: UiIconsSolarPage,
});
function UiIconsSolarPage() {
  return (
    <div className="ui-icons-solar-page">
      <div className="metor-page-heading">
        <h1>Solar Icons</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Solar Icons
        </div>
      </div>
      <AdminPage slug="ui-icons-solar" />
    </div>
  );
}
