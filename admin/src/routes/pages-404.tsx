import { createFileRoute } from "@tanstack/react-router";
import { CommonAdminPage } from "@/pages/common-admin-page";
import { pageHead } from "@/lib/metor/data";
import "./pages-404.css";

export const Route = createFileRoute("/pages-404")({
  head: () => pageHead("404 Error"),
  component: Pages404RouteComponent,
});

function Pages404RouteComponent() {
  return <CommonAdminPage slug="pages-404" title="404 Error" category="Pages" />;
}
