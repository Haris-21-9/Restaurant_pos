import { AdminPage } from "@/components/metor/AdminPages";
import { CommonAdminPageProps } from "./CommonAdminPage.types";
import "./CommonAdminPage.css";

export function CommonAdminPage({ slug, title, category }: CommonAdminPageProps) {
  return (
    <div className="common-admin-page-container">
      <div className="metor-page-heading">
        <h1>{title}</h1>
      </div>
      <AdminPage slug={slug} />
    </div>
  );
}

export default CommonAdminPage;
