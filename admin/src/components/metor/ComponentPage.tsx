import { useState } from "react";
import { Link, ClientOnly } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Tooltip as UITooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { toast } from "sonner";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  ScatterChart,
  Scatter,
  Tooltip,
} from "recharts";
import {
  Gauge,
  ShoppingCart,
  ShoppingBasket,
  MapPin,
  Users,
  Store,
  Bell,
  Mail,
  Settings,
  Heart,
  Star,
  ShieldCheck,
  Upload,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  X,
  Menu,
  Download,
} from "lucide-react";
import { pages } from "@/lib/metor/pages";
import { foods, revenue } from "@/lib/metor/data";
import { RevenueChart, Heatmap } from "./Dashboard";
import { DataTable } from "./DataTable";
import "./AdminPages.css";
function DemoPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="metor-panel">
      <div className="metor-panel-head">
        <h2>{title}</h2>
      </div>
      <div className="metor-panel-body">{children}</div>
    </section>
  );
}
function ChartDemo({ slug }: { slug: string }) {
  const type = slug.replace("ui-charts-apex-", "");
  const data = foods.map((f, i) => ({
    name: f.category,
    value: f.orders,
    x: i * 10 + 10,
    y: f.orders,
    z: f.price,
  }));
  let chart;
  if (["pie", "polar-area", "radialbar"].includes(type))
    chart = (
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={type === "pie" ? 0 : 65}
          outerRadius={110}
          label
        >
          {data.map((_, i) => (
            <Cell
              key={i}
              fill={`var(--${["chart-1", "chart-2", "success", "warning", "heat-3", "heat-4"][i]})`}
            />
          ))}
        </Pie>
        <Tooltip />
      </PieChart>
    );
  else if (type === "radar")
    chart = (
      <RadarChart data={data}>
        <PolarGrid stroke="var(--border)" />
        <PolarAngleAxis dataKey="name" />
        <Radar dataKey="value" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.25} />
        <Tooltip />
      </RadarChart>
    );
  else if (["scatter", "bubble"].includes(type))
    chart = (
      <ScatterChart>
        <CartesianGrid stroke="var(--border)" />
        <XAxis dataKey="x" type="number" />
        <YAxis dataKey="y" type="number" />
        <Scatter data={data} fill="var(--primary)" />
        <Tooltip />
      </ScatterChart>
    );
  else if (type === "area")
    chart = (
      <AreaChart data={revenue}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="month" />
        <YAxis />
        <Area
          type="monotone"
          dataKey="income"
          stroke="var(--primary)"
          fill="var(--primary)"
          fillOpacity={0.12}
        />
        <Area
          type="monotone"
          dataKey="expense"
          stroke="var(--slate)"
          fill="var(--slate)"
          fillOpacity={0.12}
        />
        <Tooltip />
      </AreaChart>
    );
  else
    chart = (
      <BarChart data={revenue} layout={type === "bar" ? "vertical" : "horizontal"}>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis
          dataKey={type === "bar" ? "income" : "month"}
          type={type === "bar" ? "number" : "category"}
        />
        <YAxis
          dataKey={type === "bar" ? "month" : "income"}
          type={type === "bar" ? "category" : "number"}
        />
        <Bar dataKey="income" fill="var(--primary)" radius={3} />
        <Bar dataKey="expense" fill="var(--slate)" radius={3} />
        <Tooltip />
      </BarChart>
    );
  return (
    <div className="demo-grid">
      <DemoPanel title={pages.find((p) => p.slug === slug)?.title + " Chart"}>
        <div className="h-[340px]">
          {type === "heatmap" ? (
            <Heatmap />
          ) : type === "line" ? (
            <RevenueChart />
          ) : (
            <ClientOnly>
              <ResponsiveContainer width="100%" height="100%">
                {chart}
              </ResponsiveContainer>
            </ClientOnly>
          )}
        </div>
      </DemoPanel>
      <DemoPanel title="Series Data">
        <table className="dashboard-table">
          <thead className="bg-slate-900 text-slate-200">
            <tr>
              <th className="bg-slate-900 text-slate-200">Category</th>
              <th className="bg-slate-900 text-slate-200">Orders</th>
              <th className="bg-slate-900 text-slate-200">Price ($)</th>
            </tr>
          </thead>
          <tbody>
            {foods.map((f) => (
              <tr key={f.name}>
                <td>{f.category}</td>
                <td>{f.orders}</td>
                <td>{f.price.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </DemoPanel>
    </div>
  );
}
export function ComponentPage({ slug }: { slug: string }) {
  const title = pages.find((p) => p.slug === slug)?.title ?? "Components";
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("Home");
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState(65);
  const [rating, setRating] = useState(4);
  const [alerts, setAlerts] = useState(["Primary", "Success", "Warning"]);
  const [copied, setCopied] = useState(false);
  if (slug.startsWith("ui-charts-")) return <ChartDemo slug={slug} />;
  if (slug.startsWith("ui-tables-"))
    return <DataTable slug={slug === "ui-tables-basic" ? "invoices" : "customers"} />;
  if (slug.startsWith("ui-icons-"))
    return (
      <DemoPanel title={title}>
        <div className="demo-icon-grid">
          {[
            Gauge,
            ShoppingCart,
            ShoppingBasket,
            MapPin,
            Users,
            Store,
            Bell,
            Mail,
            Settings,
            Heart,
            Star,
            ShieldCheck,
            Upload,
            Menu,
            Download,
          ].map((Icon, i) => (
            <div key={i}>
              <Icon size={30} />
              <span>
                {
                  [
                    "Dashboard",
                    "Cart",
                    "Product",
                    "Location",
                    "Users",
                    "Store",
                    "Notification",
                    "Mail",
                    "Settings",
                    "Heart",
                    "Star",
                    "Security",
                    "Upload",
                    "Menu",
                    "Download",
                  ][i]
                }
              </span>
            </div>
          ))}
        </div>
      </DemoPanel>
    );
  if (slug.startsWith("ui-maps-"))
    return (
      <DemoPanel title={title}>
        <div className="demo-map">
          <div className="demo-map-grid" />
          <div className="demo-map-pin">
            <MapPin size={34} />
            <div>
              <strong>Toronto - Canada</strong>
              <p>88 Bloor St W, Toronto, ON M5S 1M5</p>
              <a
                className="text-primary"
                href="https://www.google.com/maps/search/?api=1&query=88+Bloor+St+W+Toronto"
                target="_blank"
                rel="noreferrer"
              >
                Open in Google Maps ↗
              </a>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-4">
          Interactive map service is not connected.
        </p>
      </DemoPanel>
    );
  if (slug.startsWith("ui-forms-"))
    return (
      <DemoPanel title={title}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            toast.success("Form validated");
          }}
        >
          <div className="admin-form-fields">
            {slug.includes("checkbox-radio") ? (
              <>
                <div className="demo-stack">
                  {["Default Checkbox", "Checked Checkbox", "Disabled Checkbox"].map((l, i) => (
                    <label className="admin-toggle" key={l}>
                      <input type="checkbox" defaultChecked={i === 1} disabled={i === 2} />
                      {l}
                    </label>
                  ))}
                </div>
                <div className="demo-stack">
                  {["Option One", "Option Two", "Option Three"].map((l, i) => (
                    <label className="admin-toggle" key={l}>
                      <input name="demo-radio" type="radio" defaultChecked={i === 0} />
                      {l}
                    </label>
                  ))}
                </div>
              </>
            ) : slug.includes("range-slider") ? (
              <label className="admin-field wide">
                Value: {value}
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={value}
                  onChange={(e) => setValue(Number(e.target.value))}
                />
              </label>
            ) : slug.includes("fileuploads") ? (
              <label className="admin-upload wide">
                <Upload size={40} />
                Drop files here or click to upload
                <input
                  type="file"
                  multiple
                  onChange={(e) => toast.success(`${e.target.files?.length ?? 0} files selected`)}
                />
              </label>
            ) : slug.includes("editors") ? (
              <label className="admin-field wide">
                Rich Text Editor
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.execCommand("bold")}
                  >
                    B
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.execCommand("italic")}
                  >
                    I
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.execCommand("underline")}
                  >
                    U
                  </Button>
                </div>
                <div
                  contentEditable
                  suppressContentEditableWarning
                  role="textbox"
                  aria-label="Text editor"
                  className="border border-input rounded p-4 min-h-40 font-normal"
                >
                  Start writing your content here...
                </div>
              </label>
            ) : slug.includes("clipboard") ? (
              <label className="admin-field wide">
                Clipboard Text
                <input id="clipboard-text" defaultValue="Admin" />
                <Button
                  type="button"
                  onClick={async () => {
                    const input = document.querySelector<HTMLInputElement>("#clipboard-text");
                    await navigator.clipboard.writeText(input?.value ?? "");
                    setCopied(true);
                    toast.success("Copied to clipboard");
                  }}
                >
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </label>
            ) : (
              <>
                <label className="admin-field">
                  Full Name
                  <input required placeholder="Enter your name" />
                </label>
                <label className="admin-field">
                  Email
                  <input type="email" required placeholder="name@example.com" />
                </label>
                <label className="admin-field">
                  {slug.includes("flatepicker") ? "Select Date" : "Password"}
                  <input type={slug.includes("flatepicker") ? "date" : "password"} required />
                </label>
                <label className="admin-field">
                  {slug.includes("input-mask") ? "Phone Number" : "Select Option"}
                  {slug.includes("input-mask") ? (
                    <input type="tel" placeholder="+1 (555) 000-0000" pattern="[+0-9 ()-]{7,}" />
                  ) : (
                    <select>
                      <option>Choose...</option>
                      <option>Admin</option>
                      <option>Customer</option>
                      <option>Rider</option>
                    </select>
                  )}
                </label>
                <label className="admin-field wide">
                  Message
                  <textarea placeholder="Enter your message" />
                </label>
                <label className="admin-toggle">
                  <input type="checkbox" required />I agree to the terms
                </label>
              </>
            )}
          </div>
          <div className="admin-form-buttons">
            <Button variant="outline" type="reset">
              Reset
            </Button>
            <Button type="submit">Submit</Button>
          </div>
        </form>
      </DemoPanel>
    );
  let content: React.ReactNode;
  if (/accordion|collapse/.test(slug))
    content = (
      <Accordion type="single" collapsible defaultValue="1">
        {["What is Metor?", "How do I manage my orders?", "Where can I view reports?"].map(
          (q, i) => (
            <AccordionItem value={String(i + 1)} key={q}>
              <AccordionTrigger>{q}</AccordionTrigger>
              <AccordionContent>
                {
                  [
                    "Metor is a restaurant and retail administration template.",
                    "Your orders are available from the Orders page. You can search and filter by delivery status.",
                    "The Reports page includes revenue and inventory information.",
                  ][i]
                }
              </AccordionContent>
            </AccordionItem>
          ),
        )}
      </Accordion>
    );
  else if (slug === "ui-alerts")
    content = (
      <div className="demo-stack">
        {alerts.map((a) => (
          <div key={a} className={`demo-alert ${a.toLowerCase()}`}>
            <span>
              <strong>{a}!</strong> Your changes have been saved successfully.
            </span>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Dismiss ${a} alert`}
              onClick={() => setAlerts(alerts.filter((x) => x !== a))}
            >
              <X />
            </Button>
          </div>
        ))}
      </div>
    );
  else if (slug === "ui-buttons")
    content = (
      <div className="flex gap-3 flex-wrap">
        {(["default", "secondary", "outline", "ghost", "destructive", "link"] as const).map((v) => (
          <Button variant={v} key={v} onClick={() => toast.success(`${v} button clicked`)}>
            {v.charAt(0).toUpperCase() + v.slice(1)}
          </Button>
        ))}
        <Button disabled>Disabled</Button>
        <Button size="icon" aria-label="Add">
          <PlusIcon />
        </Button>
      </div>
    );
  else if (slug === "ui-avatar")
    content = (
      <div className="flex gap-6 items-center">
        {["DL", "GL", "EW", "SA", "ER"].map((n, i) => (
          <span
            className={`metor-avatar ${i === 2 ? "!h-16 !w-16 !text-xl" : i === 1 ? "!h-12 !w-12" : ""}`}
            key={n}
          >
            {n}
          </span>
        ))}
      </div>
    );
  else if (slug === "ui-badge")
    content = (
      <div className="flex gap-3 flex-wrap">
        {["Primary", "Success", "Pending", "Failed", "New", "9+"].map((s, i) => (
          <span
            key={s}
            className={`status ${i === 1 ? "status-success" : i === 2 ? "status-pending" : i === 3 ? "status-failed" : ""}`}
          >
            {s}
          </span>
        ))}
      </div>
    );
  else if (slug === "ui-breadcrumb")
    content = (
      <div className="flex gap-3">
        <Link to="/" className="text-primary">
          Dashboard
        </Link>
        <ChevronRight size={16} />
        <span>Components</span>
        <ChevronRight size={16} />
        <span className="text-muted-foreground">Breadcrumb</span>
      </div>
    );
  else if (slug === "ui-card")
    content = (
      <div className="food-grid">
        {foods.slice(0, 3).map((f) => (
          <article className="food-card" key={f.name}>
            <div className="food-card-image">
              <img src={f.image} alt={f.name} />
            </div>
            <div className="food-card-body">
              <h2>{f.name}</h2>
              <p>
                {f.category} · ${f.price.toFixed(2)}
              </p>
              <Button asChild>
                <Link to="/menu-cards">View Menu</Link>
              </Button>
            </div>
          </article>
        ))}
      </div>
    );
  else if (slug === "ui-carousel")
    content = (
      <div className="text-center">
        <img
          src={(foods[index % foods.length] ?? foods[0]).image}
          alt={(foods[index % foods.length] ?? foods[0]).name}
          className="h-64 w-full object-contain bg-muted"
        />
        <h3 className="font-bold my-5">{(foods[index % foods.length] ?? foods[0]).name}</h3>
        <div className="flex gap-3 justify-center">
          <Button
            size="icon"
            variant="outline"
            aria-label="Previous slide"
            onClick={() => setIndex((index + foods.length - 1) % foods.length)}
          >
            <ChevronLeft />
          </Button>
          <span className="p-2">
            {index + 1} / {foods.length}
          </span>
          <Button
            size="icon"
            variant="outline"
            aria-label="Next slide"
            onClick={() => setIndex((index + 1) % foods.length)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    );
  else if (slug === "ui-dropdown")
    content = (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>
            Dropdown
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onClick={() => toast.success("Action selected")}>
            Action
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => toast.success("Another action selected")}>
            Another action
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => toast.success("Selection saved")}>
            Something else here
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  else if (slug === "ui-list-group")
    content = (
      <div className="demo-stack">
        {["Dashboard", "Orders", "Products", "Customers", "Settings"].map((l) => (
          <Button
            variant={active === l ? "default" : "outline"}
            key={l}
            className="justify-start"
            onClick={() => setActive(l)}
          >
            {l}
          </Button>
        ))}
      </div>
    );
  else if (/modal|offcanvas|sweetalert/.test(slug))
    content = (
      <>
        <Button onClick={() => setOpen(true)}>
          {slug.includes("sweetalert")
            ? "Show Alert"
            : slug.includes("offcanvas")
              ? "Open Panel"
              : "Launch Modal"}
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {slug.includes("sweetalert") ? "Are you sure?" : "Metor Dashboard"}
              </DialogTitle>
            </DialogHeader>
            <p className="text-muted-foreground text-sm">Your changes are ready to save.</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  setOpen(false);
                  toast.success("Changes saved");
                }}
              >
                Save Changes
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  else if (/tabs|scrollspy/.test(slug))
    content = (
      <>
        <div className="food-filter">
          {["Home", "Profile", "Contact"].map((t) => (
            <Button
              key={t}
              variant={active === t ? "default" : "outline"}
              onClick={() => setActive(t)}
            >
              {t}
            </Button>
          ))}
        </div>
        <h3 className="font-bold text-lg mb-3">{active}</h3>
        <p className="text-muted-foreground text-sm leading-7">
          {active === "Home"
            ? "Your restaurant performance, recent orders, and customers."
            : active === "Profile"
              ? "Gaston Lapierre · Senior Web Developer · Honolulu, USA."
              : "Metor Restaurant · 88 Bloor St W, Toronto, Canada."}
        </p>
      </>
    );
  else if (slug === "ui-pagination")
    content = (
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous"
          onClick={() => setIndex(Math.max(0, index - 1))}
        >
          <ChevronLeft />
        </Button>
        {[0, 1, 2, 3, 4].map((i) => (
          <Button
            variant={i === index ? "default" : "outline"}
            size="sm"
            onClick={() => setIndex(i)}
            key={i}
          >
            {i + 1}
          </Button>
        ))}
        <Button
          size="icon"
          variant="outline"
          aria-label="Next"
          onClick={() => setIndex(Math.min(4, index + 1))}
        >
          <ChevronRight />
        </Button>
      </div>
    );
  else if (slug === "ui-placeholders")
    content = (
      <div className="demo-stack">
        <div className="demo-skeleton !h-40" />
        <div className="demo-skeleton w-3/4" />
        <div className="demo-skeleton" />
        <div className="demo-skeleton w-1/2" />
      </div>
    );
  else if (slug === "ui-popovers")
    content = (
      <Popover>
        <PopoverTrigger asChild>
          <Button>Toggle Popover</Button>
        </PopoverTrigger>
        <PopoverContent>
          <h3 className="font-bold mb-2">Popover Title</h3>
          <p className="text-sm text-muted-foreground">
            Your menu, orders, and reports are all up to date.
          </p>
        </PopoverContent>
      </Popover>
    );
  else if (slug === "ui-progress")
    content = (
      <div className="demo-stack">
        {[25, 50, 75, 100].map((v) => (
          <div key={v}>
            <p className="text-xs mb-2">{v}%</p>
            <div className="demo-progress">
              <span style={{ width: `${v}%` }} />
            </div>
          </div>
        ))}
      </div>
    );
  else if (slug === "ui-spinners")
    content = (
      <div className="flex gap-8">
        <div className="demo-spinner" />
        <div className="demo-spinner !w-6 !h-6" />
        <div className="demo-spinner !w-12 !h-12" />
      </div>
    );
  else if (/toast|toastify/.test(slug))
    content = (
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => toast.success("Changes saved successfully")}>Success Toast</Button>
        <Button
          variant="outline"
          onClick={() => toast.error("Something went wrong. Please try again.")}
        >
          Error Toast
        </Button>
        <Button variant="secondary" onClick={() => toast.info("You have 18 new notifications")}>
          Info Toast
        </Button>
      </div>
    );
  else if (slug === "ui-tooltips")
    content = (
      <TooltipProvider>
        <div className="flex gap-3">
          {["Top", "Right", "Bottom", "Left"].map((s) => (
            <UITooltip key={s}>
              <TooltipTrigger asChild>
                <Button variant="outline">{s}</Button>
              </TooltipTrigger>
              <TooltipContent side={s.toLowerCase() as "top" | "right" | "bottom" | "left"}>
                Tooltip on {s.toLowerCase()}
              </TooltipContent>
            </UITooltip>
          ))}
        </div>
      </TooltipProvider>
    );
  else if (slug.includes("ratings"))
    content = (
      <div>
        <div className="flex gap-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <Button
              key={n}
              variant="ghost"
              size="icon"
              aria-label={`Rate ${n} stars`}
              onClick={() => setRating(n)}
            >
              <Star
                className={n <= rating ? "text-warning fill-warning" : "text-muted-foreground"}
              />
            </Button>
          ))}
        </div>
        <p className="mt-4 text-muted-foreground">{rating} / 5 stars</p>
      </div>
    );
  else
    content = (
      <div className="h-64 overflow-auto pr-5">
        <div className="demo-stack">
          {Array.from({ length: 12 }, (_, i) => (
            <div className="profile-activity" key={i}>
              Activity {i + 1} — Restaurant orders and customer updates
            </div>
          ))}
        </div>
      </div>
    );
  return <DemoPanel title={title}>{content}</DemoPanel>;
}
function PlusIcon() {
  return <Check />;
}
