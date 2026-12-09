import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-extended-ratings.css";
export const Route = createFileRoute("/ui-extended-ratings")({
  head: () => pageHead("Ratings"),
  component: UiExtendedRatingsPage,
});
function UiExtendedRatingsPage() {
  return (
    <div className="ui-extended-ratings-page">
      <div className="metor-page-heading">
        <h1>Ratings</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Ratings
        </div>
      </div>
      <AdminPage slug="ui-extended-ratings" />
    </div>
  );
}
