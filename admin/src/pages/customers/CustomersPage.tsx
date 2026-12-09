import { AdminPage } from "@/components/metor/AdminPages";
import { CustomersPageProps } from "./CustomersPage.types";
import "./CustomersPage.css";

export function CustomersPage({ slug = "customers" }: CustomersPageProps) {
  return (
    <div className="customers-page-wrapper">
      <div className="metor-page-heading">
        <h1>Customers</h1>
      </div>
      <AdminPage slug={slug} />
    </div>
  );
}

export default CustomersPage;
