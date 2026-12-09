import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./riders.css";

export const Route = createFileRoute("/riders")({
  head: () => pageHead("Employee Management"),
  component: RidersRouteComponent,
});

function RidersRouteComponent() {
  return (
    <div className="riders-page">
      <AdminPage slug="riders" />
    </div>
  );
}
