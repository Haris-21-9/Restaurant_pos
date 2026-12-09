import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/pages/auth";
import { pageHead } from "@/lib/metor/data";
import "./auth-password.css";

export const Route = createFileRoute("/auth-password")({
  head: () => pageHead("Reset Password"),
  component: AuthPasswordRouteComponent,
});

function AuthPasswordRouteComponent() {
  return <AuthPage slug="auth-password" title="Reset Password" />;
}
