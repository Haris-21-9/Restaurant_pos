import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/pages/auth";
import { pageHead } from "@/lib/metor/data";
import "./auth-signin.css";

export const Route = createFileRoute("/auth-signin")({
  head: () => pageHead("Sign In"),
  component: AuthSigninRouteComponent,
});

function AuthSigninRouteComponent() {
  return <AuthPage slug="auth-signin" title="Sign In" />;
}
