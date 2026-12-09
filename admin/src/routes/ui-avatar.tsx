import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "@/components/metor/AdminPages";
import { pageHead } from "@/lib/metor/data";
import "./ui-avatar.css";
export const Route = createFileRoute("/ui-avatar")({
  head: () => pageHead("Avatar"),
  component: UiAvatarPage,
});
function UiAvatarPage() {
  return (
    <div className="ui-avatar-page">
      <div className="metor-page-heading">
        <h1>Avatar</h1>
        <div className="metor-breadcrumb">
          Metor <span>›</span> Avatar
        </div>
      </div>
      <AdminPage slug="ui-avatar" />
    </div>
  );
}
