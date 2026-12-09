import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-forms-fileuploads.css";
export const Route = createFileRoute("/ui-forms-fileuploads")({
  head: () => pageHead("File Upload"),
  component: UiFormsFileuploadsPage,
});
function UiFormsFileuploadsPage() {
  return (
    <div className="ui-forms-fileuploads-page">
      <div className="metor-page-heading">
        <h1>File Upload</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> File Upload
        </div>
      </div>
      <AdminPage slug="ui-forms-fileuploads" />
    </div>
  );
}
