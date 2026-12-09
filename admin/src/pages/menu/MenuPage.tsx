import { AdminPage } from "@/components/metor/AdminPages";
import { MenuPageProps } from "./MenuPage.types";
import "./MenuPage.css";

export function MenuPage({ slug, title }: MenuPageProps) {
  return (
    <div className="menu-page-container">
      <div className="metor-page-heading">
        <h1>{title}</h1>
      </div>
      <AdminPage slug={slug} />
    </div>
  );
}

export default MenuPage;
