import { createFileRoute } from "@tanstack/react-router";
import { OrdersPage } from "@/pages/orders";
import { pageHead } from "@/lib/metor/data";
import "./orders.css";

export const Route = createFileRoute("/orders")({
  head: () => pageHead("Orders"),
  component: OrdersRouteComponent,
});

function OrdersRouteComponent() {
  return <OrdersPage slug="orders" />;
}
