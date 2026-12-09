import { AdminPage } from "@/components/metor/AdminPages";
import { UiComponentsPageProps } from "./UiComponentsPage.types";
import "./UiComponentsPage.css";

export function UiComponentsPage({ slug, title }: UiComponentsPageProps) {
  return (
    <div className="ui-components-page-container">
      <div className="metor-page-heading">
        <h1>{title}</h1>
      </div>
      <AdminPage slug={slug} />
    </div>
  );
}

export default UiComponentsPage;
