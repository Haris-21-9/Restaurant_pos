import { createFileRoute } from "@tanstack/react-router";
import { CommonAdminPage } from "@/pages/common-admin-page";
import { pageHead } from "@/lib/metor/data";
import "./media.css";

export const Route = createFileRoute("/media")({
  head: () => pageHead("Media"),
  component: MediaRouteComponent,
});

function MediaRouteComponent() {
  return <CommonAdminPage slug="media" title="Media" />;
}
