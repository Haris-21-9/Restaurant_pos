import { createFileRoute } from "@tanstack/react-router";
import { CommonAdminPage } from "@/pages/common-admin-page";
import { pageHead } from "@/lib/metor/data";
import "./manage-apps.css";

export const Route = createFileRoute("/manage-apps")({
  head: () => pageHead("Manage Apps"),
  component: ManageAppsRouteComponent,
});

function ManageAppsRouteComponent() {
  return <CommonAdminPage slug="manage-apps" title="Manage Apps" />;
}
