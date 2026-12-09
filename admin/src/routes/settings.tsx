import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/metor/SettingsPage";
import { pageHead } from "@/lib/metor/data";
import "./settings.css";

export const Route = createFileRoute("/settings")({
  head: () => pageHead("setting"),
  component: SettingsRouteComponent,
});

function SettingsRouteComponent() {
  return (
    <div className="settings-page">
      <SettingsPage />
    </div>
  );
}
