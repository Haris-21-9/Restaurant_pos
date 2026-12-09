import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-maps-vector.css";
export const Route = createFileRoute("/ui-maps-vector")({
  head: () => pageHead("Vector Maps"),
  component: UiMapsVectorPage,
});
function UiMapsVectorPage() {
  return (
    <div className="ui-maps-vector-page">
      <div className="metor-page-heading">
        <h1>Vector Maps</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Vector Maps
        </div>
      </div>
      <AdminPage slug="ui-maps-vector" />
    </div>
  );
}
