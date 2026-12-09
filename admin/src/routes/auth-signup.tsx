import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/pages/auth";
import { pageHead } from "@/lib/metor/data";
import "./auth-signup.css";

export const Route = createFileRoute("/auth-signup")({
  head: () => pageHead("Sign Up"),
  component: AuthSignupRouteComponent,
});

function AuthSignupRouteComponent() {
  return <AuthPage slug="auth-signup" title="Sign Up" />;
}
