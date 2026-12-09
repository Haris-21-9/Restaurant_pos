import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-carousel.css";
export const Route = createFileRoute("/ui-carousel")({
  head: () => pageHead("Carousel"),
  component: UiCarouselPage,
});
function UiCarouselPage() {
  return (
    <div className="ui-carousel-page">
      <div className="metor-page-heading">
        <h1>Carousel</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Carousel
        </div>
      </div>
      <AdminPage slug="ui-carousel" />
    </div>
  );
}
