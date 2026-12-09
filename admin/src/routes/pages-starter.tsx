import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./pages-starter.css";
export const Route = createFileRoute("/pages-starter")({
  head: () => pageHead("Welcome"),
  component: PagesStarterPage,
});
function PagesStarterPage() {
  return (
    <div className="pages-starter-page">
      <div className="metor-page-heading">
        <h1>Welcome</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Welcome
        </div>
      </div>
      <AdminPage slug="pages-starter" />
    </div>
  );
}
