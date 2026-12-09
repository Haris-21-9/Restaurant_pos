import { AdminPage } from "@/components/metor/AdminPages";
import { CategoriesPageProps } from "./CategoriesPage.types";
import "./CategoriesPage.css";

export function CategoriesPage({ slug, title }: CategoriesPageProps) {
  return (
    <div className="categories-page-container">
      <div className="metor-page-heading">
        <h1>{title}</h1>
      </div>
      <AdminPage slug={slug} />
    </div>
  );
}

export default CategoriesPage;
