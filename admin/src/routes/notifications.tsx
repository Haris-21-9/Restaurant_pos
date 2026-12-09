import { createFileRoute } from "@tanstack/react-router";
import NotificationsPage from "../../app/notifications/page";
import { pageHead } from "@/lib/metor/data";
import "./notifications.css";

export const Route = createFileRoute("/notifications")({
  head: () => pageHead("Notifications"),
  component: NotificationsRouteComponent,
});

function NotificationsRouteComponent() {
  return (
    <div className="notifications-page">
      <NotificationsPage />
    </div>
  );
}
