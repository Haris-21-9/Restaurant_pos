import { useState, useMemo, useEffect } from "react";
import { api } from "@/lib/api";
import {
  Store,
  Search,
  Plus,
  Download,
  Filter,
  Eye,
  Pencil,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Building2,
  FileText,
  CheckCircle2,
  Clock,
  DollarSign,
  Truck,
  RotateCcw,
  Sparkles,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  X,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";
import "./SupplierManagementPage.css";

export interface SupplierItem {
  id: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  trNumber: string;
  status: "Active" | "Preferred" | "Pending" | "Inactive";
  category: string;
  paymentTerms: string;
  monthlySpendPKR: number;
  deliveryDays: string;
  leadTime: string;
}

export function SupplierManagementPage() {
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadSuppliers = async () => {
    try {
      setIsLoading(true);
      const data = await api.getSuppliers();
      const formatted: SupplierItem[] = data.map((s) => ({
        id: String(s.id),
        companyName: s.company_name,
        contactPerson: s.contact_person || "N/A",
        phone: s.phone || "N/A",
        email: s.email || "orders@vendor.pk",
        address: s.address || "Local Market",
        trNumber: `TRN-${s.id}00-PK`,
        status: (s.status as any) || "Active",
        category: s.category || "General Supplies",
        paymentTerms: "Net 30 Days",
        monthlySpendPKR: 50000,
        deliveryDays: "Weekly",
        leadTime: "24 Hours",
      }));
      setSuppliers(formatted);
    } catch (err: any) {
      console.error("Failed to load suppliers from API:", err);
      toast.error(err.message || "Failed to load suppliers from database");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, []);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");

  // Modals
  const [viewSupplier, setViewSupplier] = useState<SupplierItem | null>(null);
  const [editSupplier, setEditSupplier] = useState<SupplierItem | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // New Supplier Form State
  const [newSupplier, setNewSupplier] = useState<Partial<SupplierItem>>({
    companyName: "",
    contactPerson: "",
    phone: "",
    email: "",
    address: "",
    trNumber: "",
    status: "Active",
    category: "Produce & Vegetables",
    paymentTerms: "Net 30 Days",
    monthlySpendPKR: 50000,
    deliveryDays: "Weekly",
    leadTime: "24 Hours",
  });

  // Unique categories
  const categories = useMemo(() => {
    return ["All", ...Array.from(new Set(suppliers.map((s) => s.category)))];
  }, [suppliers]);

  // Filtered Suppliers
  const filtered = useMemo(() => {
    return suppliers.filter((s) => {
      const q = search.toLowerCase().trim();
      const matchSearch =
        q === "" ||
        s.companyName.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        s.trNumber.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q);

      const matchCategory = selectedCategory === "All" || s.category === selectedCategory;
      const matchStatus = selectedStatus === "All" || s.status === selectedStatus;

      return matchSearch && matchCategory && matchStatus;
    });
  }, [suppliers, search, selectedCategory, selectedStatus]);

  // Summary Metrics
  const totalCount = suppliers.length;
  const activeCount = suppliers.filter(
    (s) => s.status === "Active" || s.status === "Preferred",
  ).length;
  const preferredCount = suppliers.filter((s) => s.status === "Preferred").length;
  const totalSpendPKR = suppliers.reduce((sum, s) => sum + s.monthlySpendPKR, 0);

  // Add Supplier Handler with Database Save
  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplier.companyName || !newSupplier.phone) {
      toast.error("Please enter Company Name and Phone");
      return;
    }

    try {
      const created = await api.createSupplier({
        company_name: newSupplier.companyName,
        contact_person: newSupplier.contactPerson || undefined,
        phone: newSupplier.phone,
        email: newSupplier.email || undefined,
        address: newSupplier.address || undefined,
        category: newSupplier.category || undefined,
        status: newSupplier.status || "Active",
      });

      toast.success(`Supplier "${created.company_name}" saved to database successfully!`);
      setIsAddOpen(false);
      setNewSupplier({
        companyName: "",
        contactPerson: "",
        phone: "",
        email: "",
        address: "",
        status: "Active",
        category: "Produce & Vegetables",
      });
      loadSuppliers();
    } catch (err: any) {
      toast.error(err.message || "Failed to save supplier to database");
    }
  };

  // Update Supplier Handler with Database Persistence
  const handleUpdateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSupplier) return;

    try {
      await api.updateSupplier(editSupplier.id, {
        company_name: editSupplier.companyName,
        contact_person: editSupplier.contactPerson,
        phone: editSupplier.phone,
        email: editSupplier.email,
        address: editSupplier.address,
        category: editSupplier.category,
        status: editSupplier.status,
      });

      setSuppliers((prev) => prev.map((s) => (s.id === editSupplier.id ? editSupplier : s)));
      toast.success(`Supplier "${editSupplier.companyName}" updated in database!`);
      setEditSupplier(null);
      loadSuppliers();
    } catch (err: any) {
      toast.error(err.message || "Failed to update supplier in database");
    }
  };

  // Delete Supplier Handler with Database Removal
  const handleDeleteSupplier = async (id: string) => {
    try {
      await api.deleteSupplier(id);
      setSuppliers((prev) => prev.filter((s) => s.id !== id));
      setDeleteId(null);
      toast.success("Supplier removed from database");
      loadSuppliers();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete supplier from database");
    }
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Company Name",
      "Contact Person",
      "Phone",
      "Email",
      "Address",
      "TR Number",
      "Status",
      "Category",
      "Payment Terms",
      "Monthly Spend (PKR)",
    ];

    const rows = filtered.map((s) => [
      `"${s.companyName}"`,
      `"${s.contactPerson}"`,
      `"${s.phone}"`,
      `"${s.email}"`,
      `"${s.address}"`,
      `"${s.trNumber}"`,
      `"${s.status}"`,
      `"${s.category}"`,
      `"${s.paymentTerms}"`,
      s.monthlySpendPKR,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `suppliers_roster_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Supplier roster exported to CSV successfully");
  };

  // Avatar initials gradient generator
  const getSupplierGradient = (name: string) => {
    const gradients = [
      "linear-gradient(135deg, #0284c7, #38bdf8)",
      "linear-gradient(135deg, #059669, #10b981)",
      "linear-gradient(135deg, #d97706, #f59e0b)",
      "linear-gradient(135deg, #7c3aed, #a855f7)",
      "linear-gradient(135deg, #dc2626, #f87171)",
      "linear-gradient(135deg, #0f766e, #14b8a6)",
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return gradients[Math.abs(hash) % gradients.length];
  };

  const getCompanyInitials = (name: string) => {
    return name
      .replace(/[^a-zA-Z ]/g, "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  };

  return (
    <div className="supplier-mgmt-container">
      {/* 1. TOP OVERVIEW KPI CARDS */}
      <div className="supplier-kpi-grid">
        <div className="supplier-kpi-card">
          <div className="supplier-kpi-icon icon-blue">
            <Store size={22} />
          </div>
          <div className="supplier-kpi-content">
            <span className="kpi-label">Total Suppliers</span>
            <div className="kpi-value">
              {totalCount}
              <small className="kpi-sub">({activeCount} Active)</small>
            </div>
          </div>
        </div>

        <div className="supplier-kpi-card">
          <div className="supplier-kpi-icon icon-purple">
            <Sparkles size={22} />
          </div>
          <div className="supplier-kpi-content">
            <span className="kpi-label">Preferred Vendors</span>
            <div className="kpi-value">
              {preferredCount}
              <small className="kpi-sub">Tier 1 Partners</small>
            </div>
          </div>
        </div>

        <div className="supplier-kpi-card">
          <div className="supplier-kpi-icon icon-emerald">
            <Truck size={22} />
          </div>
          <div className="supplier-kpi-content">
            <span className="kpi-label">Active Supply Lines</span>
            <div className="kpi-value">
              {categories.length - 1}
              <small className="kpi-sub">Categories</small>
            </div>
          </div>
        </div>

        <div className="supplier-kpi-card">
          <div className="supplier-kpi-icon icon-amber">
            <DollarSign size={22} />
          </div>
          <div className="supplier-kpi-content">
            <span className="kpi-label">Monthly Supply Volume</span>
            <div className="kpi-value">PKR {totalSpendPKR.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* 2. SECONDARY CONTROLS & ACTION BUTTONS */}
      <div className="supplier-secondary-toolbar">
        <div className="supplier-filter-tags">
          <span className="filter-label">Filter Category:</span>
          {categories.slice(0, 6).map((cat) => (
            <button
              key={cat}
              type="button"
              className={`cat-pill-btn ${selectedCategory === cat ? "active" : ""}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
          {categories.length > 6 && (
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="cat-dropdown-more"
            >
              <option value="All">More Categories...</option>
              {categories.slice(6).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}

          {(selectedCategory !== "All" || selectedStatus !== "All" || search) && (
            <Button
              variant="ghost"
              size="sm"
              className="reset-btn"
              onClick={() => {
                setSelectedCategory("All");
                setSelectedStatus("All");
                setSearch("");
              }}
            >
              <RotateCcw size={13} className="mr-1" /> Reset
            </Button>
          )}
        </div>

        <div className="supplier-top-actions">
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <Download size={14} className="mr-1.5" /> Export CSV
          </Button>
          <Button size="sm" onClick={() => setIsAddOpen(true)}>
            <Plus size={16} className="mr-1.5" /> Add Supplier
          </Button>
        </div>
      </div>

      {/* 3. MAIN TABLE CARD MATCHING USER SCREENSHOT */}
      <div className="supplier-table-card">
        {/* Dark Navy Header matching Screenshot: "🏠 Supplier List (0/0)" + Search on Right */}
        <div className="supplier-header-banner">
          <div className="supplier-header-left">
            <Store size={20} className="supplier-header-icon" />
            <h2 className="supplier-header-title">
              Supplier List ({filtered.length}/{suppliers.length})
            </h2>
          </div>

          <div className="supplier-header-search">
            <Search size={15} className="header-search-icon" />
            <input
              type="text"
              placeholder="Search supplier, contact, phone, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search suppliers"
            />
            {search && (
              <button
                type="button"
                className="header-search-clear"
                onClick={() => setSearch("")}
                title="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Listing Table with Exact 8 Columns from User Screenshot */}
        <div className="supplier-table-scroll">
          <table className="supplier-data-table">
            <thead className="bg-slate-900 text-slate-200">
              <tr>
                <th className="bg-slate-900 text-slate-200" style={{ width: "20%" }}>
                  Company Name
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "13%" }}>
                  Contact Person
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "11%" }}>
                  Phone
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "13%" }}>
                  Email
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "18%" }}>
                  Address
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "10%" }}>
                  TR Number
                </th>
                <th className="bg-slate-900 text-slate-200" style={{ width: "7%" }}>
                  Status
                </th>
                <th
                  className="bg-slate-900 text-slate-200"
                  style={{ width: "8%", textAlign: "center" }}
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                /* Empty state row matching screenshot */
                <tr className="empty-supplier-row">
                  <td colSpan={8} className="empty-cell">
                    <div className="empty-supplier-message">
                      <p className="empty-text">No suppliers found</p>
                      {search && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-2"
                          onClick={() => setSearch("")}
                        >
                          Clear Search
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((sup) => (
                  <tr key={sup.id} className="supplier-row">
                    {/* 1. Company Name */}
                    <td className="cell-company">
                      <div className="company-info-wrap">
                        <div
                          className="company-avatar-box"
                          style={{ background: getSupplierGradient(sup.companyName) }}
                        >
                          {getCompanyInitials(sup.companyName)}
                        </div>
                        <div className="company-text-meta">
                          <strong className="company-title">{sup.companyName}</strong>
                          <span className="company-category">{sup.category}</span>
                        </div>
                      </div>
                    </td>

                    {/* 2. Contact Person */}
                    <td className="cell-contact">
                      <span className="contact-name">{sup.contactPerson}</span>
                    </td>

                    {/* 3. Phone */}
                    <td className="cell-phone">
                      <a
                        href={`tel:${sup.phone.replace(/[^0-9+]/g, "")}`}
                        className="supplier-link-phone"
                        title={`Call ${sup.contactPerson}`}
                      >
                        {sup.phone}
                      </a>
                    </td>

                    {/* 4. Email */}
                    <td className="cell-email">
                      <a
                        href={`mailto:${sup.email}`}
                        className="supplier-link-email"
                        title={`Email ${sup.companyName}`}
                      >
                        {sup.email}
                      </a>
                    </td>

                    {/* 5. Address */}
                    <td className="cell-address">
                      <span className="address-text" title={sup.address}>
                        {sup.address}
                      </span>
                    </td>

                    {/* 6. TR Number */}
                    <td className="cell-tr">
                      <span className="tr-badge">{sup.trNumber}</span>
                    </td>

                    {/* 7. Status */}
                    <td className="cell-status">
                      <span className={`supplier-status-pill status-${sup.status.toLowerCase()}`}>
                        <span className="status-dot" />
                        {sup.status}
                      </span>
                    </td>

                    {/* 8. Actions */}
                    <td className="cell-actions">
                      <div className="supplier-actions-cluster">
                        <button
                          type="button"
                          className="action-btn action-view"
                          title="View Supplier Profile"
                          onClick={() => setViewSupplier(sup)}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          className="action-btn action-edit"
                          title="Edit Supplier"
                          onClick={() => setEditSupplier({ ...sup })}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="action-btn action-delete"
                          title="Delete Supplier"
                          onClick={() => setDeleteId(sup.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="supplier-table-footer">
          <span className="footer-count">
            Showing <strong>{filtered.length}</strong> of <strong>{suppliers.length}</strong>{" "}
            suppliers
          </span>
          <div className="footer-legend">
            <span className="legend-item">
              <span className="legend-dot preferred" /> Preferred
            </span>
            <span className="legend-item">
              <span className="legend-dot active" /> Active
            </span>
            <span className="legend-item">
              <span className="legend-dot pending" /> Pending
            </span>
            <span className="legend-item">
              <span className="legend-dot inactive" /> Inactive
            </span>
          </div>
        </div>
      </div>

      {/* ===================== MODAL 1: VIEW SUPPLIER DETAILS ===================== */}
      <Dialog open={!!viewSupplier} onOpenChange={(open) => !open && setViewSupplier(null)}>
        <DialogContent className="supplier-dialog-content max-w-xl p-0 overflow-hidden">
          {viewSupplier && (
            <div className="supplier-profile-modal">
              <div className="modal-header-banner">
                <div className="modal-header-info">
                  <div
                    className="modal-avatar-lg"
                    style={{ background: getSupplierGradient(viewSupplier.companyName) }}
                  >
                    {getCompanyInitials(viewSupplier.companyName)}
                  </div>
                  <div>
                    <h3 className="modal-company-title">{viewSupplier.companyName}</h3>
                    <span className="modal-category-sub">{viewSupplier.category}</span>
                    <span className="modal-tr-sub">{viewSupplier.trNumber}</span>
                  </div>
                </div>
                <span
                  className={`supplier-status-pill status-${viewSupplier.status.toLowerCase()}`}
                >
                  <span className="status-dot" />
                  {viewSupplier.status}
                </span>
              </div>

              <div className="modal-body-content">
                <div className="modal-kpi-boxes">
                  <div className="kpi-mini-card">
                    <span className="kpi-mini-label">Monthly Volume</span>
                    <strong className="kpi-mini-val text-emerald-600">
                      PKR {viewSupplier.monthlySpendPKR.toLocaleString()}
                    </strong>
                  </div>
                  <div className="kpi-mini-card">
                    <span className="kpi-mini-label">Payment Terms</span>
                    <strong className="kpi-mini-val">{viewSupplier.paymentTerms}</strong>
                  </div>
                  <div className="kpi-mini-card">
                    <span className="kpi-mini-label">Delivery Schedule</span>
                    <strong className="kpi-mini-val">{viewSupplier.deliveryDays}</strong>
                  </div>
                  <div className="kpi-mini-card">
                    <span className="kpi-mini-label">Fulfillment Time</span>
                    <strong className="kpi-mini-val">{viewSupplier.leadTime}</strong>
                  </div>
                </div>

                <div className="modal-details-grid">
                  <div className="detail-item">
                    <Building2 size={16} className="detail-icon" />
                    <div>
                      <span className="detail-label">Contact Person</span>
                      <strong className="detail-val">{viewSupplier.contactPerson}</strong>
                    </div>
                  </div>

                  <div className="detail-item">
                    <Phone size={16} className="detail-icon" />
                    <div>
                      <span className="detail-label">Phone</span>
                      <strong className="detail-val">{viewSupplier.phone}</strong>
                    </div>
                  </div>

                  <div className="detail-item">
                    <Mail size={16} className="detail-icon" />
                    <div>
                      <span className="detail-label">Email</span>
                      <strong className="detail-val">{viewSupplier.email}</strong>
                    </div>
                  </div>

                  <div className="detail-item">
                    <ShieldCheck size={16} className="detail-icon" />
                    <div>
                      <span className="detail-label">Tax Registration (TR)</span>
                      <strong className="detail-val">{viewSupplier.trNumber}</strong>
                    </div>
                  </div>

                  <div className="detail-item col-span-2">
                    <MapPin size={16} className="detail-icon" />
                    <div>
                      <span className="detail-label">Warehouse & Dispatch Address</span>
                      <strong className="detail-val">{viewSupplier.address}</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="modal-footer-row">
                <Button variant="outline" onClick={() => setViewSupplier(null)}>
                  Close
                </Button>
                <Button
                  onClick={() => {
                    setEditSupplier({ ...viewSupplier });
                    setViewSupplier(null);
                  }}
                >
                  <Pencil size={15} className="mr-1.5" /> Edit Supplier
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ===================== MODAL 2: ADD SUPPLIER ===================== */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="supplier-dialog-content max-w-2xl">
          <div className="form-modal-header">
            <h3>Add New Supplier</h3>
            <p className="text-xs text-muted-foreground">
              Register a new food, beverage, or packaging vendor to the POS administration system
            </p>
          </div>

          <form onSubmit={handleAddSupplier} className="supplier-modal-form">
            <div className="form-row-2">
              <div className="form-group">
                <label>Company Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Fresh Farms Organics Co."
                  value={newSupplier.companyName || ""}
                  onChange={(e) => setNewSupplier({ ...newSupplier, companyName: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Contact Person *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Tariq Mehmood"
                  value={newSupplier.contactPerson || ""}
                  onChange={(e) =>
                    setNewSupplier({ ...newSupplier, contactPerson: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label>Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="+92 300 8451290"
                  value={newSupplier.phone || ""}
                  onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="orders@supplier.pk"
                  value={newSupplier.email || ""}
                  onChange={(e) => setNewSupplier({ ...newSupplier, email: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Warehouse / Office Address *</label>
              <input
                type="text"
                required
                placeholder="Plot 45, Sector I-9 Industrial Area, Islamabad"
                value={newSupplier.address || ""}
                onChange={(e) => setNewSupplier({ ...newSupplier, address: e.target.value })}
              />
            </div>

            <div className="form-row-3">
              <div className="form-group">
                <label>TR Number (Tax Registry) *</label>
                <input
                  type="text"
                  required
                  placeholder="TRN-4819203-PK"
                  value={newSupplier.trNumber || ""}
                  onChange={(e) => setNewSupplier({ ...newSupplier, trNumber: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Status *</label>
                <select
                  value={newSupplier.status}
                  onChange={(e) =>
                    setNewSupplier({ ...newSupplier, status: e.target.value as any })
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Preferred">Preferred Partner</option>
                  <option value="Pending">Pending Verification</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div className="form-group">
                <label>Supply Category</label>
                <select
                  value={newSupplier.category}
                  onChange={(e) => setNewSupplier({ ...newSupplier, category: e.target.value })}
                >
                  <option value="Produce & Vegetables">Produce & Vegetables</option>
                  <option value="Meat & Poultry">Meat & Poultry</option>
                  <option value="Dairy & Cheeses">Dairy & Cheeses</option>
                  <option value="Imported Oils & Pasta">Imported Oils & Pasta</option>
                  <option value="Flour, Brioche & Baking">Flour, Brioche & Baking</option>
                  <option value="Fish & Tiger Prawns">Fish & Tiger Prawns</option>
                  <option value="Specialty Beans & Syrups">Specialty Beans & Syrups</option>
                  <option value="Takeaway Packaging">Takeaway Packaging</option>
                  <option value="Bulk Spices & Seasonings">Bulk Spices & Seasonings</option>
                </select>
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label>Payment Terms</label>
                <select
                  value={newSupplier.paymentTerms}
                  onChange={(e) => setNewSupplier({ ...newSupplier, paymentTerms: e.target.value })}
                >
                  <option value="Net 15 Days">Net 15 Days</option>
                  <option value="Net 30 Days">Net 30 Days</option>
                  <option value="Weekly Settlement">Weekly Settlement</option>
                  <option value="COD on Delivery">COD on Delivery</option>
                  <option value="Advance Payment">Advance Payment</option>
                </select>
              </div>

              <div className="form-group">
                <label>Est. Monthly Spend (PKR)</label>
                <input
                  type="number"
                  min="0"
                  step="5000"
                  value={newSupplier.monthlySpendPKR || 0}
                  onChange={(e) =>
                    setNewSupplier({ ...newSupplier, monthlySpendPKR: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="modal-buttons-row">
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Check size={16} className="mr-1.5" /> Save Supplier
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ===================== MODAL 3: EDIT SUPPLIER ===================== */}
      <Dialog open={!!editSupplier} onOpenChange={(open) => !open && setEditSupplier(null)}>
        <DialogContent className="supplier-dialog-content max-w-2xl">
          <div className="form-modal-header">
            <h3>Edit Supplier</h3>
            <p className="text-xs text-muted-foreground">
              Update company contacts, address, TR number, and agreement terms
            </p>
          </div>

          {editSupplier && (
            <form onSubmit={handleUpdateSupplier} className="supplier-modal-form">
              <div className="form-row-2">
                <div className="form-group">
                  <label>Company Name *</label>
                  <input
                    type="text"
                    required
                    value={editSupplier.companyName}
                    onChange={(e) =>
                      setEditSupplier({ ...editSupplier, companyName: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Contact Person *</label>
                  <input
                    type="text"
                    required
                    value={editSupplier.contactPerson}
                    onChange={(e) =>
                      setEditSupplier({ ...editSupplier, contactPerson: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label>Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={editSupplier.phone}
                    onChange={(e) => setEditSupplier({ ...editSupplier, phone: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    required
                    value={editSupplier.email}
                    onChange={(e) => setEditSupplier({ ...editSupplier, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Warehouse / Office Address *</label>
                <input
                  type="text"
                  required
                  value={editSupplier.address}
                  onChange={(e) => setEditSupplier({ ...editSupplier, address: e.target.value })}
                />
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label>TR Number (Tax Registry) *</label>
                  <input
                    type="text"
                    required
                    value={editSupplier.trNumber}
                    onChange={(e) => setEditSupplier({ ...editSupplier, trNumber: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Status *</label>
                  <select
                    value={editSupplier.status}
                    onChange={(e) =>
                      setEditSupplier({ ...editSupplier, status: e.target.value as any })
                    }
                  >
                    <option value="Active">Active</option>
                    <option value="Preferred">Preferred Partner</option>
                    <option value="Pending">Pending Verification</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Supply Category</label>
                  <select
                    value={editSupplier.category}
                    onChange={(e) => setEditSupplier({ ...editSupplier, category: e.target.value })}
                  >
                    <option value="Produce & Vegetables">Produce & Vegetables</option>
                    <option value="Meat & Poultry">Meat & Poultry</option>
                    <option value="Dairy & Cheeses">Dairy & Cheeses</option>
                    <option value="Imported Oils & Pasta">Imported Oils & Pasta</option>
                    <option value="Flour, Brioche & Baking">Flour, Brioche & Baking</option>
                    <option value="Fish & Tiger Prawns">Fish & Tiger Prawns</option>
                    <option value="Specialty Beans & Syrups">Specialty Beans & Syrups</option>
                    <option value="Takeaway Packaging">Takeaway Packaging</option>
                    <option value="Bulk Spices & Seasonings">Bulk Spices & Seasonings</option>
                  </select>
                </div>
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label>Payment Terms</label>
                  <select
                    value={editSupplier.paymentTerms}
                    onChange={(e) =>
                      setEditSupplier({ ...editSupplier, paymentTerms: e.target.value })
                    }
                  >
                    <option value="Net 15 Days">Net 15 Days</option>
                    <option value="Net 30 Days">Net 30 Days</option>
                    <option value="Weekly Settlement">Weekly Settlement</option>
                    <option value="COD on Delivery">COD on Delivery</option>
                    <option value="Advance Payment">Advance Payment</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Est. Monthly Spend (PKR)</label>
                  <input
                    type="number"
                    min="0"
                    step="5000"
                    value={editSupplier.monthlySpendPKR}
                    onChange={(e) =>
                      setEditSupplier({ ...editSupplier, monthlySpendPKR: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div className="modal-buttons-row">
                <Button type="button" variant="outline" onClick={() => setEditSupplier(null)}>
                  Cancel
                </Button>
                <Button type="submit">
                  <Check size={16} className="mr-1.5" /> Save Changes
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* ===================== MODAL 4: DELETE CONFIRMATION ===================== */}
      <Dialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <DialogContent className="supplier-dialog-content max-w-sm">
          <div className="p-4 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-3">
              <Trash2 size={24} />
            </div>
            <h3 className="font-bold text-lg mb-1">Delete Supplier</h3>
            <p className="text-xs text-muted-foreground mb-4">
              Are you sure you want to remove this supplier account? This will unlink active
              purchase orders.
            </p>
            <div className="flex gap-2 justify-center">
              <Button variant="outline" size="sm" onClick={() => setDeleteId(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => deleteId && handleDeleteSupplier(deleteId)}
              >
                Delete Supplier
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default SupplierManagementPage;
