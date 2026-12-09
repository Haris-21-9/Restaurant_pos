import { createFileRoute } from "@tanstack/react-router";
import { ProductsPage } from "@/pages/products";
import { pageHead } from "@/lib/metor/data";
import "./product-add-edit.css";

export const Route = createFileRoute("/product-add-edit")({
  head: () => pageHead("Add / Edit Product"),
  component: ProductAddEditRouteComponent,
});

function ProductAddEditRouteComponent() {
  return <ProductsPage slug="product-add-edit" title="Add / Edit Product" />;
}
