import { AdminPage } from "@/components/metor/AdminPages";
import { ProductsPageProps } from "./ProductsPage.types";
import "./ProductsPage.css";

export function ProductsPage({ slug, title }: ProductsPageProps) {
  return (
    <div className="products-page-container">
      {slug !== "product-add-edit" && (
        <div className="metor-page-heading">
          <h1>{title}</h1>
        </div>
      )}
      <AdminPage slug={slug} />
    </div>
  );
}

export default ProductsPage;
