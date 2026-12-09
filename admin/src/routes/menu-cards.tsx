import { createFileRoute } from "@tanstack/react-router";
import { MenuPage } from "@/pages/menu";
import { pageHead } from "@/lib/metor/data";
import "./menu-cards.css";

export const Route = createFileRoute("/menu-cards")({
  head: () => pageHead("Menu Cards"),
  component: MenuCardsRouteComponent,
});

function MenuCardsRouteComponent() {
  return <MenuPage slug="menu-cards" title="Menu Cards" />;
}
