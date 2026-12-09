import { createFileRoute } from "@tanstack/react-router";
import { InventoryAddEditPage } from "@/components/metor/InventoryAddEditPage";
import { pageHead } from "@/lib/metor/data";
import "./categories-add-edit.css";

export const Route = createFileRoute("/categories-add-edit")({
  head: () => pageHead("Add / Edit Categories"),
  component: CategoriesAddEditRouteComponent,
});

function CategoriesAddEditRouteComponent() {
  return (
    <div className="categories-add-edit-page">
      <InventoryAddEditPage />
    </div>
  );
}
