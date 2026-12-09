import { createFileRoute } from "@tanstack/react-router";
import { UiComponentsPage } from "@/pages/ui-components";
import { pageHead } from "@/lib/metor/data";
import "./ui-accordion.css";

export const Route = createFileRoute("/ui-accordion")({
  head: () => pageHead("Accordion"),
  component: UiAccordionRouteComponent,
});

function UiAccordionRouteComponent() {
  return <UiComponentsPage slug="ui-accordion" title="Accordion" />;
}
