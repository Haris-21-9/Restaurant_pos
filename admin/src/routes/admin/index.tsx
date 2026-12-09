import { createFileRoute } from "@tanstack/react-router";
import { DashboardPage } from "@/pages/dashboard";
import { pageHead } from "@/lib/metor/data";
import "../index.css";

export const Route = createFileRoute("/admin/")({
  head: () => pageHead("Dashboard"),
  component: AdminIndexRoute,
});

function AdminIndexRoute() {
  return <DashboardPage />;
}
