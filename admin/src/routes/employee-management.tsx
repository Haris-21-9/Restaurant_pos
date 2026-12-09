import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./employee-management.css";

export const Route = createFileRoute("/employee-management")({
  head: () => pageHead("Employee Management"),
  component: EmployeeManagementRouteComponent,
});

function EmployeeManagementRouteComponent() {
  return (
    <div className="employee-management-page">
      <AdminPage slug="employee-management" />
    </div>
  );
}
