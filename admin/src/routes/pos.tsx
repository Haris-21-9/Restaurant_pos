import { createFileRoute } from "@tanstack/react-router";
import { MenuPage } from "@/pages/menu";
import { pageHead } from "@/lib/metor/data";
import { ExternalLink, MonitorPlay } from "lucide-react";
import { Button } from "@/components/ui/button";
import "./pos.css";

export const Route = createFileRoute("/pos")({
  head: () => pageHead("POS"),
  component: PosRouteComponent,
});

function PosRouteComponent() {
  const posTerminalUrl = (import.meta as any).env?.VITE_POS_URL || "http://localhost:3000";

  return (
    <div className="space-y-4">
      {/* Launch POS Terminal Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 p-5 text-white shadow-lg shadow-blue-500/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <MonitorPlay className="h-5 w-5 text-amber-300" />
            <h2 className="text-lg font-black tracking-tight">DreamsPOS Cashier Terminal</h2>
          </div>
          <p className="text-xs text-blue-100 max-w-xl">
            Live point-of-sale station with full-screen touch ticket interface, real-time kitchen
            display, and table management.
          </p>
        </div>
        <Button
          onClick={() => window.open(posTerminalUrl, "_blank", "noopener,noreferrer")}
          className="bg-white text-blue-700 hover:bg-blue-50 font-bold shadow-md flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <span>Launch POS Terminal</span>
          <ExternalLink className="h-4 w-4" />
        </Button>
      </div>

      <MenuPage slug="pos" pos title="POS" />
    </div>
  );
}
