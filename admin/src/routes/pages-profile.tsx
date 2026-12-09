import { createFileRoute } from "@tanstack/react-router";
import { CommonAdminPage } from "@/pages/common-admin-page";
import { pageHead } from "@/lib/metor/data";
import "./pages-profile.css";

export const Route = createFileRoute("/pages-profile")({
  head: () => pageHead("Profile"),
  component: PagesProfileRouteComponent,
});

function PagesProfileRouteComponent() {
  return <CommonAdminPage slug="pages-profile" title="Profile" category="Pages" />;
}
