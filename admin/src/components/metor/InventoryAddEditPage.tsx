import { useState } from "react";
import { api } from "@/lib/api";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Boxes,
  UploadCloud,
  Check,
  X,
  Plus,
  Trash2,
  ArrowLeft,
  Sparkles,
  Layers,
  ThermometerSnowflake,
  Truck,
  Package,
  TrendingUp,
  Tag,
  DollarSign,
  Clock,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import "./InventoryAddEditPage.css";

interface CategoryFormData {
  code: string;
  name: string;
  station: string;
  createdBy: string;
  status: "Active" | "Inactive";
  minPrice: number;
  maxPrice: number;
  stock: number;
  reorderLevel: number;
  storage: string;
  shelfLife: string;
  supplier: string;
  ingredients: string[];
  image: string;
}

const presetImages = [
  { label: "Wood-Fired Pizza", url: "/images/burrata_pizza.jpg" },
  { label: "Gourmet Burgers", url: "/images/burger.jpg" },
  { label: "Mexican Tacos", url: "/images/tacos.jpg" },
  { label: "Artisan Pasta", url: "/images/pasta.jpg" },
  { label: "Artisanal Desserts", url: "/images/lava_cake.jpg" },
  { label: "Specialty Beverages", url: "/images/beverage.jpg" },
  { label: "Traditional Thali", url: "/images/indian_thali.jpg" },
];

const ingredientSuggestions = [
  "San Marzano Sauce",
  "Burrata Pugliese",
  "Buffalo Mozzarella",
  "Fresh Basil",
  "Wagyu Beef",
  "Brioche Buns",
  "Aged Cheddar",
  "Truffle Relish",
  "Durum Semolina",
  "Parmigiano-Reggiano",
  "Extra Virgin Olive Oil",
  "Belgian Dark Chocolate",
  "Fresh Dairy Cream",
  "Basmati Rice",
  "Atlantic Salmon Fillet",
];

export function InventoryAddEditPage() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState<CategoryFormData>({
    code: "#CAT-012",
    name: "",
    station: "Pizza Oven",
    createdBy: "Admin Administrator",
    status: "Active",
    minPrice: 950,
    maxPrice: 2400,
    stock: 55,
    reorderLevel: 20,
    storage: "Chilled Storage (4°C)",
    shelfLife: "4 Days",
    supplier: "Mediterranean Oils & Cheese",
    ingredients: ["San Marzano Sauce", "Burrata Pugliese", "Buffalo Mozzarella", "Fresh Basil"],
    image: "/images/burrata_pizza.jpg",
  });

  const [newIngredient, setNewIngredient] = useState("");

  // Handle Input Changes
  const handleInputChange = (field: keyof CategoryFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Add Ingredient Tag
  const handleAddIngredient = (ingName?: string) => {
    const toAdd = (ingName || newIngredient).trim();
    if (!toAdd) return;

    if (formData.ingredients.includes(toAdd)) {
      toast.info(`"${toAdd}" is already in the ingredients list`);
      return;
    }

    setFormData((prev) => ({
      ...prev,
      ingredients: [...prev.ingredients, toAdd],
    }));
    setNewIngredient("");
  };

  // Remove Ingredient Tag
  const handleRemoveIngredient = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((_, i) => i !== index),
    }));
  };

  // Custom Image Upload handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setFormData((prev) => ({ ...prev, image: url }));
      toast.success("Category photo loaded");
    }
  };

  // Reset form
  const handleReset = () => {
    setFormData({
      code: `#CAT-${Math.floor(100 + Math.random() * 900)}`,
      name: "",
      station: "Grill Station",
      createdBy: "Admin Administrator",
      status: "Active",
      minPrice: 500,
      maxPrice: 1500,
      stock: 50,
      reorderLevel: 15,
      storage: "Cold Storage (2°C - 4°C)",
      shelfLife: "3 Days",
      supplier: "Fresh Harvest Farms",
      ingredients: ["Fresh Ingredients", "Herbs & Seasoning"],
      image: "/images/burger.jpg",
    });
    toast.info("Form cleared to blank defaults");
  };

  // Submit Handler with Database Save
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Please enter a Category Name");
      return;
    }

    try {
      await api.createCategory({
        name: formData.name.trim(),
        station: formData.station || "Main Kitchen",
      });
      toast.success(`Category "${formData.name}" saved to database successfully!`);
      navigate({ to: "/categories-listing" });
    } catch (err: any) {
      toast.error(err.message || "Failed to save category to database");
    }
  };

  // Calculated Preview Metrics
  const avgPrice = (Number(formData.minPrice) + Number(formData.maxPrice)) / 2;
  const estimatedValuation = Math.round(Number(formData.stock) * avgPrice);
  const isLowStock = Number(formData.stock) < Number(formData.reorderLevel);
  const stockPercent = Math.min(100, Math.round((Number(formData.stock) / 100) * 100));

  return (
    <div className="cat-form-master-wrap">
      {/* 1. TOP TITLE HEADER */}
      <div className="cat-form-header-bar">
        <div className="cat-form-title-group">
          <Link to="/categories-listing" className="cat-back-link">
            <ArrowLeft size={16} /> Back to Categories
          </Link>
          <div className="flex items-center gap-2 mt-1">
            <Boxes size={24} className="text-indigo-600 dark:text-indigo-400" />
            <h1>Add / Edit Inventory Category</h1>
          </div>
          <p className="cat-form-subtitle">
            Configure restaurant menu categories, kitchen station routing, stock thresholds, and
            ingredient allocations
          </p>
        </div>

        <div className="cat-form-header-actions">
          <Button variant="outline" size="sm" onClick={handleReset}>
            <RotateCcw size={14} className="mr-1.5" /> Reset Form
          </Button>
          <Button size="sm" onClick={handleSubmit}>
            <Check size={16} className="mr-1.5" /> Save Category
          </Button>
        </div>
      </div>

      {/* 2. MAIN 2-COLUMN WORKSPACE: LEFT FORM + RIGHT LIVE PREVIEW */}
      <div className="cat-form-workspace">
        {/* LEFT COLUMN: THE CONFIGURATION FORM */}
        <form onSubmit={handleSubmit} className="cat-form-main-col">
          {/* PANEL 1: BASIC INFORMATION */}
          <section className="cat-panel">
            <div className="cat-panel-header">
              <span className="cat-panel-step">1</span>
              <div>
                <h2>General Category Information</h2>
                <p>Define category identity, SKU code, and designated kitchen line</p>
              </div>
            </div>

            <div className="cat-panel-body">
              <div className="cat-grid-2">
                <div className="cat-input-group">
                  <label>Category Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Wood-Fired Pizza"
                    value={formData.name}
                    onChange={(e) => handleInputChange("name", e.target.value)}
                  />
                </div>

                <div className="cat-input-group">
                  <label>Category Code / SKU *</label>
                  <input
                    type="text"
                    required
                    placeholder="#CAT-012"
                    value={formData.code}
                    onChange={(e) => handleInputChange("code", e.target.value)}
                  />
                </div>
              </div>

              <div className="cat-grid-3">
                <div className="cat-input-group">
                  <label>Kitchen Station *</label>
                  <select
                    value={formData.station}
                    onChange={(e) => handleInputChange("station", e.target.value)}
                  >
                    <option value="Pizza Oven">Pizza Oven</option>
                    <option value="Grill Station">Grill Station</option>
                    <option value="Pasta Kitchen">Pasta Kitchen</option>
                    <option value="Hot Prep Station">Hot Prep Station</option>
                    <option value="Pastry & Bakery">Pastry & Bakery</option>
                    <option value="Bar & Barista">Bar & Barista</option>
                    <option value="Traditional Curry Kitchen">Traditional Curry Kitchen</option>
                    <option value="Cold Kitchen">Cold Kitchen</option>
                    <option value="Steam Station">Steam Station</option>
                    <option value="Deep Fry Station">Deep Fry Station</option>
                    <option value="Seafood Grill">Seafood Grill</option>
                  </select>
                </div>

                <div className="cat-input-group">
                  <label>Created By</label>
                  <select
                    value={formData.createdBy}
                    onChange={(e) => handleInputChange("createdBy", e.target.value)}
                  >
                    <option value="Admin Administrator">Admin Administrator</option>
                    <option value="Head Chef">Head Chef</option>
                    <option value="Store Manager">Store Manager</option>
                    <option value="Inventory Lead">Inventory Lead</option>
                  </select>
                </div>

                <div className="cat-input-group">
                  <label>Inventory Status *</label>
                  <select
                    value={formData.status}
                    onChange={(e) => handleInputChange("status", e.target.value as any)}
                  >
                    <option value="Active">Active (In Service)</option>
                    <option value="Inactive">Inactive (Suspended)</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* PANEL 2: STOCK & STORAGE PARAMETERS */}
          <section className="cat-panel">
            <div className="cat-panel-header">
              <span className="cat-panel-step">2</span>
              <div>
                <h2>Stock Tracking & Storage Guidelines</h2>
                <p>
                  Manage current inventory units, reorder warning levels, and temperature
                  requirements
                </p>
              </div>
            </div>

            <div className="cat-panel-body">
              <div className="cat-grid-2">
                <div className="cat-input-group">
                  <label>Current In-Stock Units *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.stock}
                    onChange={(e) => handleInputChange("stock", Number(e.target.value))}
                  />
                  <small className="cat-hint">Physical count present in restaurant inventory</small>
                </div>

                <div className="cat-input-group">
                  <label>Reorder Warning Trigger (Units) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.reorderLevel}
                    onChange={(e) => handleInputChange("reorderLevel", Number(e.target.value))}
                  />
                  <small className="cat-hint">
                    Alert triggers on dashboard when stock drops below this number
                  </small>
                </div>
              </div>

              <div className="cat-grid-3">
                <div className="cat-input-group">
                  <label>Storage Environment</label>
                  <select
                    value={formData.storage}
                    onChange={(e) => handleInputChange("storage", e.target.value)}
                  >
                    <option value="Chilled Storage (4°C)">Chilled Storage (4°C)</option>
                    <option value="Cold Storage (2°C - 4°C)">Cold Storage (2°C - 4°C)</option>
                    <option value="Deep Freeze (-18°C)">Deep Freeze (-18°C)</option>
                    <option value="Dry Ambient Pantry">Dry Ambient Pantry</option>
                    <option value="Dessert Chiller (2°C - 5°C)">Dessert Chiller (2°C - 5°C)</option>
                    <option value="Beverage Cellar (8°C - 12°C)">
                      Beverage Cellar (8°C - 12°C)
                    </option>
                    <option value="Sub-Zero Fish Chiller (-2°C to 0°C)">
                      Sub-Zero Fish Chiller (-2°C to 0°C)
                    </option>
                  </select>
                </div>

                <div className="cat-input-group">
                  <label>Shelf Life Cycle</label>
                  <input
                    type="text"
                    placeholder="e.g. 4 Days"
                    value={formData.shelfLife}
                    onChange={(e) => handleInputChange("shelfLife", e.target.value)}
                  />
                </div>

                <div className="cat-input-group">
                  <label>Primary Vendor / Supplier</label>
                  <select
                    value={formData.supplier}
                    onChange={(e) => handleInputChange("supplier", e.target.value)}
                  >
                    <option value="Mediterranean Oils & Cheese">Mediterranean Oils & Cheese</option>
                    <option value="Prime Meats & Bakery">Prime Meats & Bakery</option>
                    <option value="Italian Goods & Pasta Co.">Italian Goods & Pasta Co.</option>
                    <option value="Fresh Harvest Farms">Fresh Harvest Farms</option>
                    <option value="Baker's Delight & Dairy Best">
                      Baker's Delight & Dairy Best
                    </option>
                    <option value="Global Roast & Beverage Dist.">
                      Global Roast & Beverage Dist.
                    </option>
                    <option value="Grain & Spice Traders">Grain & Spice Traders</option>
                    <option value="Oceanic Supplies Co.">Oceanic Supplies Co.</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          {/* PANEL 3: PRICING & TYPICAL INGREDIENTS */}
          <section className="cat-panel">
            <div className="cat-panel-header">
              <span className="cat-panel-step">3</span>
              <div>
                <h2>Price Range & Allocated Ingredients</h2>
                <p>Set menu item baseline boundaries (in PKR) and link key recipe ingredients</p>
              </div>
            </div>

            <div className="cat-panel-body">
              <div className="cat-grid-2">
                <div className="cat-input-group">
                  <label>Minimum Price (PKR) *</label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    required
                    value={formData.minPrice}
                    onChange={(e) => handleInputChange("minPrice", Number(e.target.value))}
                  />
                </div>

                <div className="cat-input-group">
                  <label>Maximum Price (PKR) *</label>
                  <input
                    type="number"
                    min="0"
                    step="50"
                    required
                    value={formData.maxPrice}
                    onChange={(e) => handleInputChange("maxPrice", Number(e.target.value))}
                  />
                </div>
              </div>

              {/* Ingredients Tag Manager */}
              <div className="cat-ingredients-manager">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Typical Ingredients ({formData.ingredients.length} Linked)
                </label>

                {/* Active Tags */}
                <div className="cat-active-tags-wrap">
                  {formData.ingredients.map((ing, i) => (
                    <span key={i} className="cat-form-pill">
                      {ing}
                      <button
                        type="button"
                        onClick={() => handleRemoveIngredient(i)}
                        title={`Remove ${ing}`}
                        className="pill-remove-btn"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>

                {/* Add New Tag Input */}
                <div className="cat-tag-input-row">
                  <input
                    type="text"
                    placeholder="Type an ingredient (e.g. San Marzano Tomatoes)..."
                    value={newIngredient}
                    onChange={(e) => setNewIngredient(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddIngredient();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddIngredient()}
                  >
                    <Plus size={14} className="mr-1" /> Add Ingredient
                  </Button>
                </div>

                {/* Quick Preset Suggestions */}
                <div className="cat-suggestions-wrap">
                  <small className="text-muted-foreground text-xs block mb-1">
                    Quick Add Suggestions:
                  </small>
                  <div className="flex flex-wrap gap-1">
                    {ingredientSuggestions
                      .filter((s) => !formData.ingredients.includes(s))
                      .slice(0, 8)
                      .map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          className="suggestion-chip"
                          onClick={() => handleAddIngredient(sug)}
                        >
                          + {sug}
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* PANEL 4: CATEGORY MEDIA & PRESET GALLERY */}
          <section className="cat-panel">
            <div className="cat-panel-header">
              <span className="cat-panel-step">4</span>
              <div>
                <h2>Category Photo & Media Asset</h2>
                <p>Select high-resolution culinary photography or upload custom image</p>
              </div>
            </div>

            <div className="cat-panel-body">
              {/* Preset Gallery */}
              <div className="cat-preset-gallery">
                <small className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-2">
                  One-Click Culinary Asset Presets:
                </small>
                <div className="preset-grid">
                  {presetImages.map((item) => (
                    <div
                      key={item.label}
                      className={`preset-thumb-card ${
                        formData.image === item.url ? "active-preset" : ""
                      }`}
                      onClick={() => handleInputChange("image", item.url)}
                    >
                      <img src={item.url} alt={item.label} />
                      <span>{item.label}</span>
                      {formData.image === item.url && (
                        <div className="preset-check-badge">
                          <Check size={12} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Or Upload Custom Image */}
              <div className="cat-custom-upload-zone">
                <label className="upload-box-label">
                  <UploadCloud size={28} className="text-indigo-500 mb-1" />
                  <strong>Upload Custom Image</strong>
                  <small>JPG, PNG, WebP supported</small>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </section>

          {/* SUBMIT BUTTON BAR */}
          <div className="cat-form-bottom-actions">
            <Button type="button" variant="outline" asChild>
              <Link to="/categories-listing">Cancel & Return</Link>
            </Button>
            <Button type="submit">
              <Check size={16} className="mr-1.5" /> Save Category Details
            </Button>
          </div>
        </form>

        {/* RIGHT COLUMN: STICKY REAL-TIME LIVE PREVIEW */}
        <div className="cat-form-preview-col">
          <div className="sticky-preview-card">
            <div className="preview-card-header">
              <div className="flex items-center gap-1.5">
                <Sparkles size={16} className="text-indigo-500 animate-pulse" />
                <h3 className="font-bold text-sm">Live Preview</h3>
              </div>
              <span className="text-[11px] text-muted-foreground">Real-Time POS Card</span>
            </div>

            {/* Simulated Live Card */}
            <div className="live-category-card">
              <div className="live-card-media">
                <img src={formData.image} alt={formData.name || "Category"} />
                <span className="live-card-code">{formData.code || "#CAT-000"}</span>
                <span
                  className={`live-card-status ${
                    formData.status === "Active" ? "bg-emerald-500" : "bg-slate-500"
                  }`}
                >
                  {formData.status}
                </span>
              </div>

              <div className="live-card-body">
                <div className="flex items-center justify-between mb-1">
                  <span className="live-card-station">
                    <Layers size={11} className="inline mr-1" />
                    {formData.station}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Shelf Life: {formData.shelfLife || "3d"}
                  </span>
                </div>

                <h4 className="live-card-title">{formData.name || "Untitled Category"}</h4>

                <div className="live-card-price-row">
                  <span className="price-tag">
                    PKR {Number(formData.minPrice || 0).toLocaleString()} - PKR{" "}
                    {Number(formData.maxPrice || 0).toLocaleString()}
                  </span>
                </div>

                {/* Stock Health Bar */}
                <div className="live-card-stock-box">
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="text-muted-foreground font-medium">In-Stock Count:</span>
                    <strong
                      className={
                        isLowStock ? "text-amber-600 font-bold" : "text-emerald-600 font-bold"
                      }
                    >
                      {formData.stock} Units {isLowStock && "(Reorder Trigger)"}
                    </strong>
                  </div>
                  <div className="live-stock-bar-track">
                    <div
                      className={`live-stock-bar-fill ${
                        Number(formData.stock) <= 10
                          ? "bg-red-500"
                          : isLowStock
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                      }`}
                      style={{ width: `${stockPercent}%` }}
                    />
                  </div>
                </div>

                {/* Valuation Estimate */}
                <div className="live-card-metric-callout">
                  <span className="text-[11px] text-muted-foreground">Estimated Stock Value:</span>
                  <strong className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                    PKR {estimatedValuation.toLocaleString()}
                  </strong>
                </div>

                {/* Ingredients Pills */}
                <div className="live-card-tags">
                  <span className="text-[11px] font-semibold text-muted-foreground block mb-1">
                    Allocated Ingredients:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {formData.ingredients.length > 0 ? (
                      formData.ingredients.slice(0, 5).map((ing, i) => (
                        <span key={i} className="live-tag">
                          {ing}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground italic">
                        No ingredients added yet
                      </span>
                    )}
                    {formData.ingredients.length > 5 && (
                      <span className="live-tag">+{formData.ingredients.length - 5} more</span>
                    )}
                  </div>
                </div>

                {/* Meta details */}
                <div className="live-card-footer">
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <ThermometerSnowflake size={12} className="text-sky-500" />
                    <span>{formData.storage}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-1">
                    <Truck size={12} className="text-indigo-500" />
                    <span className="truncate">{formData.supplier}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="preview-tip-box">
              <Info size={15} className="text-indigo-500 flex-shrink-0 mt-0.5" />
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Changes made here immediately synchronize with POS terminal menu categories and
                kitchen dispatch routing.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InventoryAddEditPage;
