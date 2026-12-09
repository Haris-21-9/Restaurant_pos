import { createFileRoute } from "@tanstack/react-router";
import { InventoryListingPage } from "@/components/metor/InventoryListingPage";
import { pageHead } from "@/lib/metor/data";
import "./categories-listing.css";

export const Route = createFileRoute("/categories-listing")({
  head: () => pageHead("Inventory & Category Listing"),
  component: CategoriesListingRouteComponent,
});

function CategoriesListingRouteComponent() {
  return (
    <div className="categories-listing-page">
      <InventoryListingPage />
    </div>
  );
}
