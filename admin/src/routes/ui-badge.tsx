import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-badge.css";
export const Route = createFileRoute("/ui-badge")({
  head: () => pageHead("Badge"),
  component: UiBadgePage,
});
function UiBadgePage() {
  return (
    <div className="ui-badge-page">
      <div className="metor-page-heading">
        <h1>Badge</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Badge
        </div>
      </div>
      <AdminPage slug="ui-badge" />
    </div>
  );
}
