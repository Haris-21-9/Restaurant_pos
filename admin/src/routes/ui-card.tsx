import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-card.css";
export const Route = createFileRoute("/ui-card")({
  head: () => pageHead("Card"),
  component: UiCardPage,
});
function UiCardPage() {
  return (
    <div className="ui-card-page">
      <div className="metor-page-heading">
        <h1>Card</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Card
        </div>
      </div>
      <AdminPage slug="ui-card" />
    </div>
  );
}
