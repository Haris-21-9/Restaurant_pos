import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/pages/dashboard";
import { pageHead } from "@/lib/metor/data";
import "../index.css";

export const Route = createFileRoute("/admin/dashboard")({
  head: () => pageHead("Dashboard"),
  component: AdminDashboardRoute,
});

function AdminDashboardRoute() {
  return <DashboardPage />;
}
