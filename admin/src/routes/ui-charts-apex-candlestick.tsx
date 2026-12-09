import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-charts-apex-candlestick.css";
export const Route = createFileRoute("/ui-charts-apex-candlestick")({
  head: () => pageHead("Candlestick"),
  component: UiChartsApexCandlestickPage,
});
function UiChartsApexCandlestickPage() {
  return (
    <div className="ui-charts-apex-candlestick-page">
      <div className="metor-page-heading">
        <h1>Candlestick</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Candlestick
        </div>
      </div>
      <AdminPage slug="ui-charts-apex-candlestick" />
    </div>
  );
}
