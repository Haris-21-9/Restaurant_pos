import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./pages-comingsoon.css";
export const Route = createFileRoute("/pages-comingsoon")({
  head: () => pageHead("Coming Soon"),
  component: PagesComingsoonPage,
});
function PagesComingsoonPage() {
  return (
    <div className="pages-comingsoon-page">
      <div className="metor-page-heading">
        <h1>Coming Soon</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Coming Soon
        </div>
      </div>
      <AdminPage slug="pages-comingsoon" />
    </div>
  );
}
