import { createFileRoute } from "@tanstack/react-router";
import { DeliveryManagement } from "@/components/DeliveryManagement";
import { pageHead } from "@/lib/metor/data";
import "./delivery.css";

export const Route = createFileRoute("/delivery")({
  head: () => pageHead("Fleet & Delivery Audit"),
  component: DeliveryRouteComponent,
});

function DeliveryRouteComponent() {
  return (
    <div className="delivery-route-page">
      <DeliveryManagement />
    </div>
  );
}

