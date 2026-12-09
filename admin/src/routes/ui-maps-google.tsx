import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-maps-google.css";
export const Route = createFileRoute("/ui-maps-google")({
  head: () => pageHead("Google Maps"),
  component: UiMapsGooglePage,
});
function UiMapsGooglePage() {
  return (
    <div className="ui-maps-google-page">
      <div className="metor-page-heading">
        <h1>Google Maps</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Google Maps
        </div>
      </div>
      <AdminPage slug="ui-maps-google" />
    </div>
  );
}
