import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./pages-gallery.css";
export const Route = createFileRoute("/pages-gallery")({
  head: () => pageHead("Gallery"),
  component: PagesGalleryPage,
});
function PagesGalleryPage() {
  return (
    <div className="pages-gallery-page">
      <div className="metor-page-heading">
        <h1>Gallery</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Gallery
        </div>
      </div>
      <AdminPage slug="pages-gallery" />
    </div>
  );
}
