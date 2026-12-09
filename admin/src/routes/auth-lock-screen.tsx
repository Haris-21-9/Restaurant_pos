import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/pages/auth";
import { pageHead } from "@/lib/metor/data";
import "./auth-lock-screen.css";

export const Route = createFileRoute("/auth-lock-screen")({
  head: () => pageHead("Lock Screen"),
  component: AuthLockScreenRouteComponent,
});

function AuthLockScreenRouteComponent() {
  return <AuthPage slug="auth-lock-screen" title="Lock Screen" />;
}
