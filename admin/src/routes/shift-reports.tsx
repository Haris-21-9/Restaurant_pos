import { createFileRoute } from "@tanstack/react-router";
import { ShiftReportsPage } from "@/components/metor/ShiftReportsPage";
import { pageHead } from "@/lib/metor/data";
import "./shift-reports.css";

export const Route = createFileRoute("/shift-reports")({
  head: () => pageHead("Monthly Shift Reports"),
  component: ShiftReportsRouteComponent,
});

function ShiftReportsRouteComponent() {
  return (
    <div className="shift-reports-route-page">
      <ShiftReportsPage />
    </div>
  );
}
