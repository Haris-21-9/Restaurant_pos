import { createFileRoute } from "@tanstack/react-router";
import { GlobalSettingsPage } from "@/components/metor/GlobalSettingsPage";
import { pageHead } from "@/lib/metor/data";
import "./global-settings.css";

export const Route = createFileRoute("/global-settings")({
  head: () => pageHead("Brand setting"),
  component: GlobalSettingsRouteComponent,
});

function GlobalSettingsRouteComponent() {
  return (
    <div className="global-settings-route">
      <GlobalSettingsPage />
    </div>
  );
}
