import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./pages-maintenance.css";
export const Route = createFileRoute("/pages-maintenance")({
  head: () => pageHead("Maintenance"),
  component: PagesMaintenancePage,
});
function PagesMaintenancePage() {
  return (
    <div className="pages-maintenance-page">
      <div className="metor-page-heading">
        <h1>Maintenance</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Maintenance
        </div>
      </div>
      <AdminPage slug="pages-maintenance" />
    </div>
  );
}
