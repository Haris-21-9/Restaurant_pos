import { createFileRoute } from "@tanstack/react-router";
import { ProductsPage } from "@/pages/products";
import { pageHead } from "@/lib/metor/data";
import "./product-listing.css";

export const Route = createFileRoute("/product-listing")({
  head: () => pageHead("Product Listing"),
  component: ProductListingRouteComponent,
});

function ProductListingRouteComponent() {
  return <ProductsPage slug="product-listing" title="Product Listing" />;
}
