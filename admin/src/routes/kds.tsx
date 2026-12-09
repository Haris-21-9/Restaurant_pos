import { createFileRoute } from "@tanstack/react-router";
import { KdsTerminal } from "@/components/metor/KdsTerminal";
import { pageHead } from "@/lib/metor/data";
import "./kds.css";

export const Route = createFileRoute("/kds")({
  head: () => pageHead("Kitchen Terminal"),
  component: KdsRouteComponent,
});

function KdsRouteComponent() {
  return (
    <div className="kds-page">
      <KdsTerminal />
    </div>
  );
}
