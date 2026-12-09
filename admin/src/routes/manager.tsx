import { createFileRoute } from "@tanstack/react-router";
import { ManagerTerminal } from "@/components/metor/ManagerTerminal";
import { pageHead } from "@/lib/metor/data";
import "./manager.css";

export const Route = createFileRoute("/manager")({
  head: () => pageHead("Manager Terminal"),
  component: ManagerRouteComponent,
});

function ManagerRouteComponent() {
  return (
    <div className="manager-page">
      <ManagerTerminal />
    </div>
  );
}

