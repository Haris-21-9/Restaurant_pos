import { createFileRoute } from "@tanstack/react-router";
import OffersAdminPage from "../../app/admin/offers/page";
import { pageHead } from "@/lib/metor/data";
import "./offers.css";

export const Route = createFileRoute("/offers")({
  head: () => pageHead("Offers & Promotions"),
  component: OffersRouteComponent,
});

function OffersRouteComponent() {
  return <OffersAdminPage />;
}
