import { createFileRoute } from "@tanstack/react-router";
import { CommonAdminPage } from "@/pages/common-admin-page";
import { pageHead } from "@/lib/metor/data";
import "./locations.css";

export const Route = createFileRoute("/locations")({
  head: () => pageHead("Locations"),
  component: LocationsRouteComponent,
});

function LocationsRouteComponent() {
  return <CommonAdminPage slug="locations" title="Locations" />;
}
