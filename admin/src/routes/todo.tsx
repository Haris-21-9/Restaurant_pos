import { createFileRoute } from "@tanstack/react-router";
import { pageHead } from "@/lib/metor/data";
import OperationalTodoHubPage from "../../app/admin/todo/page";
import "./todo.css";

export const Route = createFileRoute("/todo")({
  head: () => pageHead("Operational Todo Hub"),
  component: TodoRouteComponent,
});

function TodoRouteComponent() {
  return <OperationalTodoHubPage />;
}
