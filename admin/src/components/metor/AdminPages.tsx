import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Plus,
  Minus,
  Trash2,
  Check,
  Search,
  UploadCloud,
  MapPin,
  Star,
  Phone,
  ArrowRight,
  Download,
  Printer,
  Settings,
  Mail,
  Clock,
  ShieldCheck,
  Bell,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { foods, outlets } from "@/lib/metor/data";
import templateData from "@/lib/metor/template-data.json";
import formData from "@/lib/metor/form-data.json";
import { DataTable } from "./DataTable";
import { RevenueChart, OrderChart, Heatmap } from "./Dashboard";
import { ComponentPage } from "./ComponentPage";
import { TotalRevenuePage } from "./TotalRevenuePage";
import { ProfitLossPage } from "./ProfitLossPage";
import { ProductListingPage } from "./ProductListingPage";
import { ProductAddEditPage } from "./ProductAddEditPage";
import { EmployeeManagementPage } from "./EmployeeManagementPage";
import { InventoryListingPage } from "./InventoryListingPage";
import { InventoryAddEditPage } from "./InventoryAddEditPage";
import { SupplierManagementPage } from "./SupplierManagementPage";
import { InvoicesListingPage } from "./InvoicesListingPage";
import { InvoiceDetailsPage } from "./InvoiceDetailsPage";
import { NotificationsPage } from "./NotificationsPage";
import { SettingsPage } from "./SettingsPage";
import { GlobalSettingsPage } from "./GlobalSettingsPage";
import { AdminProfilePage } from "./AdminProfilePage";
import { KdsTerminal } from "./KdsTerminal";
import OperationalTodoHubPage from "../../../app/admin/todo/page";
import { OrdersPage } from "@/pages/orders";
import OffersAdminPage from "../../../app/admin/offers/page";
import "./AdminPages.css";
const tables: Record<
  string,
  { tables: { headers: string[]; rows: string[][] }[]; headings: string[] }
> = templateData;
const fieldsData: Record<string, { label: string; value: string }[]> = formData;
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="metor-panel">
      <div className="metor-panel-head">
        <h2>{title}</h2>
      </div>
      <div className="metor-panel-body">{children}</div>
    </section>
  );
}
function ProductForm({ slug }: { slug: string }) {
  const [preview, setPreview] = useState("");
  const labels = fieldsData[slug] ?? [];
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        toast.success("Changes saved for this session");
      }}
    >
      <div className="admin-form-grid">
        <Panel title={slug.startsWith("product") ? "Add Product Photo" : "Add Categories Photo"}>
          <label className="admin-upload">
            {preview ? <img src={preview} alt="Uploaded preview" /> : <UploadCloud size={42} />}
            <strong>Drop your images here, or click to browse</strong>
            <small>PNG, JPG and GIF files are allowed.</small>
            <input
              type="file"
              accept="image/*"
              aria-label="Upload product photo"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  if (preview) URL.revokeObjectURL(preview);
                  setPreview(URL.createObjectURL(file));
                }
              }}
            />
          </label>
          {preview && (
            <Button variant="ghost" size="sm" onClick={() => setPreview("")}>
              <Trash2 />
              Delete
            </Button>
          )}
        </Panel>
        <Panel title="General Information">
          <div className="admin-form-fields">
            {labels.map(({ label, value }, i) => (
              <label
                key={i}
                className={`admin-field ${/Description|Ingredients/.test(label) ? "wide" : ""}`}
              >
                {label}
                {/Description|Ingredients/.test(label) ? (
                  <textarea defaultValue={value} placeholder={label} />
                ) : label.includes("Created By") ? (
                  <select>
                    <option>Admin</option>
                    <option>Seller</option>
                    <option>Other</option>
                  </select>
                ) : label === "Food Type" ? (
                  <select>
                    <option>Veg</option>
                    <option>Non-veg</option>
                  </select>
                ) : (
                  <input
                    defaultValue={value}
                    placeholder={label}
                    required={i === 0}
                    type={/Price|Rating/.test(label) ? "number" : "text"}
                    step="0.01"
                  />
                )}
              </label>
            ))}
          </div>
          <div className="admin-form-buttons">
            <Button variant="outline" asChild>
              <Link to={slug.startsWith("product") ? "/product-listing" : "/categories-listing"}>
                Cancel
              </Link>
            </Button>
            <Button type="submit">
              <Check />
              Save Change
            </Button>
          </div>
        </Panel>
      </div>
    </form>
  );
}
function MenuPage({ pos = false }: { pos?: boolean }) {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [basket, setBasket] = useState<Record<string, number>>({});
  const [paid, setPaid] = useState(false);
  const [method, setMethod] = useState("Cash");
  const filtered = foods.filter(
    (f) =>
      (category === "All" || f.category === category) &&
      f.name.toLowerCase().includes(search.toLowerCase()),
  );
  const items = foods.filter((f) => basket[f.name]);
  const subtotal = items.reduce((s, f) => s + f.price * (basket[f.name] ?? 0), 0);
  const count = items.reduce((s, f) => s + (basket[f.name] ?? 0), 0);
  const update = (name: string, n: number) =>
    setBasket({ ...basket, [name]: Math.max(0, (basket[name] ?? 0) + n) });
  const grid = (
    <>
      <div className="admin-toolbar mb-5 metor-panel">
        <div className="admin-search">
          <Search size={16} />
          <input
            aria-label="Search menu"
            placeholder="Search our menu..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <span className="text-muted-foreground text-xs">{foods.length} menu items</span>
      </div>
      <div className="food-filter">
        {["All", ...foods.map((f) => f.category)].map((c) => (
          <Button
            key={c}
            size="sm"
            variant={category === c ? "default" : "outline"}
            onClick={() => setCategory(c)}
          >
            {c}
          </Button>
        ))}
      </div>
      <div className="food-grid">
        {filtered.map((f) => (
          <article className="food-card" key={f.name}>
            <div className="food-card-image">
              <img src={f.image} alt={f.name} />
            </div>
            <div className="food-card-body">
              <span className="status status-success">{f.category}</span>
              <h2 className="mt-3">{f.name}</h2>
              <p>
                <Star size={12} className="inline text-warning" /> 4.3/5{" "}
                <span className="float-right">{f.orders} orders</span>
              </p>
              <div className="food-card-bottom">
                <strong>PKR {f.price.toFixed(2)}</strong>
                {pos ? (
                  <Button size="sm" onClick={() => update(f.name, 1)}>
                    <Plus />
                    Add
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/product-listing">View Details</Link>
                  </Button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      {filtered.length === 0 && <div className="admin-empty">No menu items found</div>}
    </>
  );
  return pos ? (
    <>
      <div className="pos-grid">
        <div>{grid}</div>
        <section className="metor-panel pos-basket">
          <div className="metor-panel-head">
            <h2>Order Summary</h2>
            <span className="status">{count} items</span>
          </div>
          <div className="metor-panel-body">
            {items.length ? (
              items.map((f) => (
                <div className="pos-basket-row" key={f.name}>
                  <img src={f.image} alt={f.name} />
                  <div className="flex-1">
                    <h3>{f.name}</h3>
                    <span className="text-primary text-xs">
                      PKR {(f.price * (basket[f.name] ?? 0)).toFixed(2)}
                    </span>
                  </div>
                  <div className="pos-basket-qty">
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label={`Remove ${f.name}`}
                      onClick={() => update(f.name, -1)}
                    >
                      <Minus />
                    </Button>
                    <span>{basket[f.name]}</span>
                    <Button
                      size="icon"
                      variant="outline"
                      aria-label={`Add ${f.name}`}
                      onClick={() => update(f.name, 1)}
                    >
                      <Plus />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="admin-empty !px-0">Your order is empty</div>
            )}
            <div className="pos-total">
              <span>Subtotal</span>
              <span>PKR {subtotal.toFixed(2)}</span>
            </div>
            <div className="pos-total">
              <span>Tax (5%)</span>
              <span>PKR {(subtotal * 0.05).toFixed(2)}</span>
            </div>
            <div className="pos-total grand">
              <span>Total</span>
              <span>PKR {(subtotal * 1.05).toFixed(2)}</span>
            </div>
            <h3 className="text-xs font-bold mt-5">Payment Method</h3>
            <div className="pos-payment">
              {["Cash", "Card", "UPI"].map((m) => (
                <label key={m} className="admin-toggle">
                  <input type="radio" checked={method === m} onChange={() => setMethod(m)} />
                  {m}
                </label>
              ))}
            </div>
            <Button className="w-full" disabled={!items.length} onClick={() => setPaid(true)}>
              Place Order
              <ArrowRight />
            </Button>
          </div>
        </section>
      </div>
      <Dialog open={paid} onOpenChange={setPaid}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Demo order created</DialogTitle>
          </DialogHeader>
          <p>
            Order total: PKR {(subtotal * 1.05).toFixed(2)} · {method}
          </p>
          <p className="text-muted-foreground text-sm">
            No payment was collected. This is a template demonstration.
          </p>
          <Button
            onClick={() => {
              setBasket({});
              setPaid(false);
            }}
          >
            New Order
          </Button>
        </DialogContent>
      </Dialog>
    </>
  ) : (
    grid
  );
}
function LocationsPage() {
  return (
    <div className="food-grid">
      {outlets.map((o) => (
        <article className="metor-panel" key={o.name}>
          <div className="metor-panel-head">
            <h2>{o.name}</h2>
            <span className="flex gap-1 items-center text-warning">
              <Star size={12} />
              {o.rating}
            </span>
          </div>
          <div className="metor-panel-body">
            <MapPin size={30} className="text-primary mb-5" />
            <p className="text-muted-foreground text-xs leading-6 min-h-12">{o.address}</p>
            <a
              className="flex items-center gap-2 text-primary text-xs my-5"
              href={`tel:${o.phone.replaceAll(" ", "")}`}
            >
              <Phone size={14} />
              {o.phone}
            </a>
            <Button asChild variant="outline" size="sm">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address)}`}
                target="_blank"
                rel="noreferrer"
              >
                <MapPin />
                Get Direction
              </a>
            </Button>
          </div>
        </article>
      ))}
    </div>
  );
}
function TodoPage() {
  return <OperationalTodoHubPage />;
}
function AppsPage() {
  const [connected, setConnected] = useState(["Google Analytics", "Dropbox", "Google Ads"]);
  const apps = [
    ["Google Analytics", "analytics.google.com"],
    ["Dropbox", "dropbox.com"],
    ["Google Ads", "ads.google.com"],
    ["Mailchimp", "mailchimp.com"],
    ["Slack", "slack.com"],
    ["Zapier", "zapier.com"],
  ] as const;
  return (
    <>
      <h2 className="text-lg font-bold mb-5">Authorized Apps</h2>
      <div className="app-grid">
        {apps.map(([name, domain]) => (
          <article className="app-card" key={name}>
            <span className="app-symbol">{name.charAt(0)}</span>
            <h2>{name}</h2>
            <p>{domain}</p>
            <Button
              variant={connected.includes(name) ? "outline" : "default"}
              onClick={() => {
                toast.info("External app connections are not enabled in this template demo");
              }}
            >
              {connected.includes(name) ? (
                <>
                  <Check />
                  Connected
                </>
              ) : (
                <>
                  <Plus />
                  Connect
                </>
              )}
            </Button>
          </article>
        ))}
      </div>
    </>
  );
}

function FaqPage() {
  return (
    <div className="faq-grid">
      {["General", "Payments & Orders", "Account & Security", "Support"].map((title, i) => (
        <Panel title={title} key={title}>
          {[
            "Can I use Dummy FAQs for my website or project?",
            "Are Dummy FAQs suitable for customer support purposes?",
            "Do Dummy FAQs require attribution?",
            "How can I update my account information?",
          ]
            .slice(i ? 1 : 0)
            .map((q) => (
              <details key={q} className="faq-item">
                <summary>{q}</summary>
                <p>
                  These are sample frequently asked questions from the Metor template. Your
                  restaurant’s policies and account settings can be customized to match your
                  business.
                </p>
              </details>
            ))}
        </Panel>
      ))}
    </div>
  );
}
function GalleryPage() {
  const [selected, setSelected] = useState<(typeof foods)[number] | null>(null);
  return (
    <>
      <div className="gallery-grid">
        {foods.map((f) => (
          <div
            className="gallery-item"
            key={f.name}
            role="button"
            tabIndex={0}
            onClick={() => setSelected(f)}
            onKeyDown={(e) => {
              if (e.key === "Enter") setSelected(f);
            }}
          >
            <img src={f.image} alt={f.name} />
            <p>{f.name}</p>
          </div>
        ))}
      </div>
      <Dialog
        open={!!selected}
        onOpenChange={(o) => {
          if (!o) setSelected(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected?.name}</DialogTitle>
          </DialogHeader>
          {selected && (
            <img
              src={selected.image}
              alt={selected.name}
              className="w-full max-h-[65vh] object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
function TimelinePage() {
  return (
    <Panel title="Activity Timeline">
      <div className="timeline">
        {[
          [
            "Today",
            "Launched our new website design!",
            "The restaurant storefront has a fresh new look.",
          ],
          [
            "Today",
            "Completed a successful client meeting.",
            "Discussed the next steps for our ongoing project.",
          ],
          [
            "Yesterday",
            "Reached 10k followers on our social media.",
            "Thank you to our amazing community.",
          ],
          ["Yesterday", "New team member joined us.", "Welcome to the Metor team!"],
          [
            "Last Week",
            "Updated our menu collection.",
            "New seasonal favorites are now available.",
          ],
        ].map(([date, title, text]) => (
          <article className="timeline-event" key={title}>
            <time>{date}</time>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </Panel>
  );
}
function PricingPage() {
  return (
    <>
      <h2 className="text-center text-2xl font-bold mb-8">Flexible Pricing Plans</h2>
      <div className="pricing-grid">
        {[
          ["Starter Pack", 5],
          ["Growth Pack", 15],
          ["Business Pack", 30],
          ["Enterprise Pack", 50],
        ].map(([name, price], i) => (
          <article className={`pricing-card ${i === 2 ? "featured" : ""}`} key={name}>
            <h2>{name}</h2>
            <div className="pricing-price">
              PKR {price}
              <small> / Month</small>
            </div>
            <ul>
              <li>{[1, 5, 15, 50][i]} team members</li>
              <li>Order management</li>
              <li>Sales reports</li>
              <li>{i > 0 ? "Priority support" : "Standard support"}</li>
              <li>{i > 1 ? "Advanced analytics" : "Basic analytics"}</li>
            </ul>
            <Button
              variant={i === 2 ? "default" : "outline"}
              onClick={() => toast.info("Plan purchases are not enabled in this template demo")}
            >
              Choose Plan
            </Button>
          </article>
        ))}
      </div>
    </>
  );
}
function StatePage({ slug }: { slug: string }) {
  const is404 = slug === "pages-404";
  const maintenance = slug === "pages-maintenance";
  return (
    <section className="state-page">
      <div className="state-symbol">
        {is404 ? "404" : maintenance ? <Settings size={90} /> : <Clock size={90} />}
      </div>
      <h1>
        {is404
          ? "Page Not Found !"
          : maintenance
            ? "We’ll be back soon!"
            : "We Are Launching Soon..."}
      </h1>
      <p>
        {is404
          ? "The page you’re looking for could not be found."
          : maintenance
            ? "Our website is currently undergoing scheduled maintenance. Thank you for your patience."
            : "Something exciting is on its way. Stay tuned for the launch."}
      </p>
      {!is404 && !maintenance && (
        <div className="state-countdown">
          {["Days", "Hours", "Minutes", "Seconds"].map((s) => (
            <div key={s}>
              <strong>00</strong>
              <span>{s}</span>
            </div>
          ))}
        </div>
      )}
      <Button asChild>
        <Link to="/">
          Back to Dashboard
          <ArrowRight />
        </Link>
      </Button>
    </section>
  );
}
function AuthPage({ slug }: { slug: string }) {
  const signup = slug === "auth-signup";
  const reset = slug === "auth-password";
  const locked = slug === "auth-lock-screen";
  const [submitted, setSubmitted] = useState(false);
  return (
    <div className="auth-wrap">
      <section className="metor-panel">
        <div className="metor-panel-body !p-8">
          <span className="text-2xl font-extrabold text-primary block mb-8">🔥 Metor</span>
          {locked && <span className="metor-avatar mb-5">GL</span>}
          <h1>
            {signup
              ? "Hi, Sign Up 👋"
              : reset
                ? "Reset Password"
                : locked
                  ? "Hi ! Gaston"
                  : "Hi, Welcome Back 👋"}
          </h1>
          <p className="text-muted-foreground text-xs">
            {reset
              ? "Enter your email to reset your password."
              : "Enter your credentials to access your account."}
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmitted(true);
            }}
          >
            {signup && (
              <label className="admin-field">
                Full Name
                <input required autoComplete="name" placeholder="Your name" />
              </label>
            )}
            {!locked && (
              <label className="admin-field">
                Email
                <input type="email" required placeholder="Enter your email" autoComplete="email" />
              </label>
            )}
            {!reset && (
              <label className="admin-field">
                Password
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Enter your password"
                  autoComplete={signup ? "new-password" : "current-password"}
                />
              </label>
            )}
            {!reset && (
              <div className="auth-links">
                <label>
                  <input type="checkbox" /> Remember me
                </label>
                <Link to="/auth-password">Reset password</Link>
              </div>
            )}
            <Button type="submit">
              {signup ? "Sign Up" : reset ? "Reset Password" : locked ? "Unlock" : "Sign In"}
            </Button>
          </form>
          {submitted && (
            <div className="auth-note" role="status">
              This is a demonstration screen. Live account access and password emails are not
              connected.
            </div>
          )}
          <div className="auth-links">
            <span>{signup ? "Already have an account?" : "Don’t have an account?"}</span>
            <Link to={signup ? "/auth-signin" : "/auth-signup"}>
              {signup ? "Sign In" : "Sign Up"}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
export function AdminPage({ slug }: { slug: string }) {
  if (slug.startsWith("ui-")) return <ComponentPage slug={slug} />;
  if (slug.startsWith("auth-")) return <AuthPage slug={slug} />;
  switch (slug) {
    case "orders":
      return <OrdersPage slug={slug} />;
    case "product-add-edit":
      return <ProductAddEditPage />;
    case "categories-add-edit":
      return <InventoryAddEditPage />;
    case "categories-listing":
    case "inventory-management":
      return <InventoryListingPage />;
    case "product-listing":
    case "product-management":
      return <ProductListingPage />;
    case "settings":
      return <SettingsPage />;
    case "global-settings":
      return <GlobalSettingsPage />;
    case "notifications":
      return <NotificationsPage />;
    case "menu-cards":
      return <MenuPage />;
    case "pos":
      return <MenuPage pos />;
    case "kds":
    case "kitchen":
      return <KdsTerminal />;
    case "locations":
      return <LocationsPage />;
    case "todo":
      return <TodoPage />;
    case "manage-apps":
      return <AppsPage />;
    case "offers":
    case "promos":
      return <OffersAdminPage />;
    case "pages-profile":
      return <AdminProfilePage />;
    case "pages-faqs":
      return <FaqPage />;
    case "pages-gallery":
      return <GalleryPage />;
    case "pages-timeline":
      return <TimelinePage />;
    case "pages-pricing":
      return <PricingPage />;
    case "pages-404":
    case "pages-maintenance":
    case "pages-comingsoon":
      return <StatePage slug={slug} />;
    case "invoices":
      return <InvoicesListingPage />;
    case "invoice-details":
      return <InvoiceDetailsPage />;
    case "total-revenue":
      return <TotalRevenuePage />;
    case "profit-loss":
      return <ProfitLossPage />;
    case "riders":
    case "employee-management":
      return <EmployeeManagementPage />;
    case "customers":
    case "suppliers":
    case "supplier-management":
      return <SupplierManagementPage />;
    case "pages-starter":
      return (
        <Panel title="Welcome">
          <h1 className="text-2xl font-bold mb-4">Welcome to Metor</h1>
          <div className="demo-grid mt-8">
            {(
              [
                ["Orders", "/orders"],
                ["Products", "/product-listing"],
                ["Customers", "/customers"],
                ["Settings", "/settings"],
              ] as const
            ).map(([n, to]) => (
              <Button asChild variant="outline" key={n}>
                <Link to={to}>
                  {n}
                  <ArrowRight />
                </Link>
              </Button>
            ))}
          </div>
        </Panel>
      );
    default:
      return <DataTable slug={slug} />;
  }
}
