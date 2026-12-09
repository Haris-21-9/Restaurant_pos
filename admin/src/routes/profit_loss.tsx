import { createFileRoute } from "@tanstack/react-router";
import { CommonAdminPage } from "@/pages/common-admin-page";
import { pageHead } from "@/lib/metor/data";
import "./profit-loss.css";

export const Route = createFileRoute("/profit_loss")({
  head: () => pageHead("Profit & Loss (P&L)"),
  component: ProfitLossUnderscoreRouteComponent,
});

function ProfitLossUnderscoreRouteComponent() {
  return <CommonAdminPage slug="profit-loss" title="Profit & Loss (P&L)" category="Analytics" />;
}

