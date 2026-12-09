import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-alerts.css";
export const Route = createFileRoute("/ui-alerts")({
  head: () => pageHead("Alerts"),
  component: UiAlertsPage,
});
function UiAlertsPage() {
  return (
    <div className="ui-alerts-page">
      <div className="metor-page-heading">
        <h1>Alerts</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Alerts
        </div>
      </div>
      <AdminPage slug="ui-alerts" />
    </div>
  );
}
