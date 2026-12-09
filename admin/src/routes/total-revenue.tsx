import { createFileRoute } from "@tanstack/react-router";
import { CommonAdminPage } from "@/pages/common-admin-page";
import { pageHead } from "@/lib/metor/data";
import "./total-revenue.css";

export const Route = createFileRoute("/total-revenue")({
  head: () => pageHead("Total Revenue"),
  component: TotalRevenueRouteComponent,
});

function TotalRevenueRouteComponent() {
  return <CommonAdminPage slug="total-revenue" title="Total Revenue" category="Analytics" />;
}
