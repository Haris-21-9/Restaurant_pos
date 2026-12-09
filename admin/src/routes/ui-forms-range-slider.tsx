import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-forms-range-slider.css";
export const Route = createFileRoute("/ui-forms-range-slider")({
  head: () => pageHead("Slider"),
  component: UiFormsRangeSliderPage,
});
function UiFormsRangeSliderPage() {
  return (
    <div className="ui-forms-range-slider-page">
      <div className="metor-page-heading">
        <h1>Slider</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Slider
        </div>
      </div>
      <AdminPage slug="ui-forms-range-slider" />
    </div>
  );
}
