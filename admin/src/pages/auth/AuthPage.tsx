import { AdminPage } from "@/components/metor/AdminPages";
import { AuthPageProps } from "./AuthPage.types";
import "./AuthPage.css";

export function AuthPage({ slug, title }: AuthPageProps) {
  return (
    <div className="auth-page-container">
      <div className="metor-page-heading">
        <h1>{title}</h1>
      </div>
      <AdminPage slug={slug} />
    </div>
  );
}

export default AuthPage;
