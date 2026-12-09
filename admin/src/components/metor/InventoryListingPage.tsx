import { useState, useMemo } from "react";
import useSWR from "swr";
import { api, ApiInventory, ApiRecipe, ApiProduct, ApiCategory } from "@/lib/api";
import { Link } from "@tanstack/react-router";
import {
  Boxes,
  Search,
  Plus,
  Download,
  Filter,
  Eye,
  Pencil,
  Trash2,
  SlidersHorizontal,
  CheckCircle2,
  AlertTriangle,
  Flame,
  ArrowUpDown,
  RotateCcw,
  LayoutGrid,
  List,
  ThermometerSnowflake,
  Truck,
  TrendingUp,
  Package,
  Layers,
  Sparkles,
  X,
  Check,
  Utensils,
  ChefHat,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  motion,
  AnimatePresence,
  tableContainerVariants,
  tableRowVariants,
  gridContainerVariants,
  gridCardVariants,
  PageTransition,
} from "@/components/animations";
import "./InventoryListingPage.css";

export interface ExtendedInventoryItem {
  id: number;
  productId: number;
  code: string;
  name: string;
  station: string;
  price: number;
  stock: number;
  reorderLevel: number;
  image: string;
  recipes: ApiRecipe[];
}

export function InventoryListingPage() {
  const [activeTab, setActiveTab] = useState<"inventory" | "recipes">("inventory");

  // Backend live states via SWR Global Cache
  const {
    data: rawInventories,
    mutate: mutateInventories,
    isLoading: isLoadingInv,
  } = useSWR<ApiInventory[]>("/inventory");
  const { data: rawRecipes, mutate: mutateRecipes } = useSWR<ApiRecipe[]>("/recipes");
  const { data: rawProducts, mutate: mutateProducts } = useSWR<ApiProduct[]>("/products");
  const { data: rawCategories } = useSWR<ApiCategory[]>("/categories");

  const inventories = useMemo(() => rawInventories || [], [rawInventories]);
  const recipes = useMemo(() => rawRecipes || [], [rawRecipes]);
  const products = useMemo(() => rawProducts || [], [rawProducts]);
  const categories = useMemo(() => rawCategories || [], [rawCategories]);
  const isLoading = isLoadingInv && !rawInventories;

  // Filters & Search
  const [search, setSearch] = useState("");
  const [selectedStation, setSelectedStation] = useState("All");
  const [selectedStockHealth, setSelectedStockHealth] = useState("All");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  // Modals
  const [auditItem, setAuditItem] = useState<ExtendedInventoryItem | null>(null);
  const [adjustItem, setAdjustItem] = useState<ExtendedInventoryItem | null>(null);
  const [adjustAmount, setAdjustAmount] = useState<number>(10);
  const [adjustReason, setAdjustReason] = useState<string>("Restock from Supplier");
  const [isAdjusting, setIsAdjusting] = useState(false);

  // Delete Inventory Item Modal
  const [deleteInventoryItem, setDeleteInventoryItem] = useState<ExtendedInventoryItem | null>(
    null,
  );

  // Add Inventory Stock Modal
  const [isAddInventoryOpen, setIsAddInventoryOpen] = useState(false);
  const [newStockItemType, setNewStockItemType] = useState<"existing" | "new">("existing");
  const [newStockProductId, setNewStockProductId] = useState<number | "">("");
  const [newStockName, setNewStockName] = useState("");
  const [newStockCategory, setNewStockCategory] = useState("Main Kitchen");
  const [newStockQty, setNewStockQty] = useState<number>(10);
  const [newStockReorder, setNewStockReorder] = useState<number>(5);
  const [newStockPrice, setNewStockPrice] = useState<number>(500);
  const [isSubmittingStock, setIsSubmittingStock] = useState(false);

  // Recipe Creation Modal
  const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);
  const [newRecipeDishId, setNewRecipeDishId] = useState<number | "">("");
  const [newRecipeIngredientId, setNewRecipeIngredientId] = useState<number | "">("");
  const [newRecipeQty, setNewRecipeQty] = useState<number>(1);
  const [newRecipeUnit, setNewRecipeUnit] = useState<string>("portions");
  const [isSubmittingRecipe, setIsSubmittingRecipe] = useState(false);

  // Quick Add Raw Ingredient inside Recipe Modal
  const [showInlineAddIngredient, setShowInlineAddIngredient] = useState(false);
  const [quickIngName, setQuickIngName] = useState("");
  const [quickIngQty, setQuickIngQty] = useState<number>(20);
  const [quickIngPrice, setQuickIngPrice] = useState<number>(150);
  const [quickIngStation, setQuickIngStation] = useState("Main Kitchen");
  const [isSavingQuickIng, setIsSavingQuickIng] = useState(false);

  // Quick Add Menu Dish inside Recipe Modal
  const [showInlineAddDish, setShowInlineAddDish] = useState(false);
  const [quickDishName, setQuickDishName] = useState("");
  const [quickDishPrice, setQuickDishPrice] = useState<number>(650);
  const [isSavingQuickDish, setIsSavingQuickDish] = useState(false);

  const handleQuickSaveIngredient = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!quickIngName.trim()) {
      toast.error("Please enter a raw ingredient name");
      return;
    }
    try {
      setIsSavingQuickIng(true);
      const saved = await api.saveInventory({
        name: quickIngName.trim(),
        category_name: quickIngStation.trim() || "Main Kitchen",
        cost_price: Number(quickIngPrice) || 0,
        quantity_in_stock: Number(quickIngQty) || 1,
        reorder_level: 5,
        is_raw_ingredient: true,
      });

      await Promise.all([mutateInventories(), mutateProducts()]);
      setNewRecipeIngredientId(saved.id);
      setShowInlineAddIngredient(false);
      setQuickIngName("");
      setQuickIngQty(20);
      toast.success(`Created & selected raw ingredient: "${saved.product?.name || quickIngName}" (${saved.quantity_in_stock} units in stock)!`);
    } catch (err: any) {
      toast.error(err.message || "Failed to create raw ingredient");
    } finally {
      setIsSavingQuickIng(false);
    }
  };

  const handleQuickSaveDish = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!quickDishName.trim()) {
      toast.error("Please enter a dish name");
      return;
    }
    try {
      setIsSavingQuickDish(true);
      const created = await api.createProduct({
        name: quickDishName.trim(),
        price: Number(quickDishPrice) || 0,
        category_name: "Main Kitchen",
        stock: 10,
      });
      await mutateProducts();
      setNewRecipeDishId(created.id);
      setShowInlineAddDish(false);
      setQuickDishName("");
      toast.success(`Created & selected menu dish: "${created.name}"!`);
    } catch (err: any) {
      toast.error(err.message || "Failed to create dish");
    } finally {
      setIsSavingQuickDish(false);
    }
  };

  // Map inventories with associated recipes
  const items: ExtendedInventoryItem[] = useMemo(() => {
    return inventories.map((inv) => {
      const associatedRecipes = recipes.filter((r) => r.raw_ingredient_id === inv.id);
      const prodName = inv.product?.name || `Item #${inv.id}`;
      const prodPrice =
        typeof inv.product?.price === "string"
          ? parseFloat(inv.product.price)
          : Number(inv.product?.price) || 0;
      const catName = inv.product?.category?.name || "Main Kitchen";

      return {
        id: inv.id,
        productId: inv.product_id,
        code: `#INV-${inv.id.toString().padStart(3, "0")}`,
        name: prodName,
        station: catName,
        price: prodPrice,
        stock: Math.max(0, Math.round(Number(inv.quantity_in_stock) || 0)),
        reorderLevel: Math.max(0, Math.round(Number(inv.reorder_level) || 5)),
        image: inv.product?.image_url || "/images/burrata_pizza.jpg",
        recipes: associatedRecipes,
      };
    });
  }, [inventories, recipes]);

  // Available Kitchen Stations
  const stations = useMemo(() => {
    return ["All", ...Array.from(new Set(items.map((c) => c.station)))];
  }, [items]);

  // Filtered inventory items
  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchSearch =
        search.trim() === "" ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.code.toLowerCase().includes(search.toLowerCase()) ||
        item.station.toLowerCase().includes(search.toLowerCase()) ||
        item.recipes.some((r) => r.product?.name?.toLowerCase().includes(search.toLowerCase()));

      const matchStation = selectedStation === "All" || item.station === selectedStation;

      let matchStock = true;
      if (selectedStockHealth === "Healthy") {
        matchStock = item.stock > item.reorderLevel;
      } else if (selectedStockHealth === "Low") {
        matchStock = item.stock <= item.reorderLevel && item.stock > 2;
      } else if (selectedStockHealth === "Critical") {
        matchStock = item.stock <= 2;
      }

      return matchSearch && matchStation && matchStock;
    });
  }, [items, search, selectedStation, selectedStockHealth]);

  // Filtered recipes
  const filteredRecipes = useMemo(() => {
    return recipes.filter((r) => {
      const dishName = r.product?.name || "";
      const ingName = r.raw_ingredient?.product?.name || "";
      return (
        search.trim() === "" ||
        dishName.toLowerCase().includes(search.toLowerCase()) ||
        ingName.toLowerCase().includes(search.toLowerCase())
      );
    });
  }, [recipes, search]);

  // Overview Statistics
  const totalItemsCount = items.length;
  const totalStockUnits = items.reduce((sum, c) => sum + c.stock, 0);
  const lowStockCount = items.filter((c) => c.stock <= c.reorderLevel).length;
  const totalEstimatedValue = items.reduce((sum, c) => sum + c.stock * c.price, 0);

  // Refresh Handler for inventory & recipes
  const handleRefresh = async () => {
    try {
      await Promise.all([mutateInventories(), mutateRecipes()]);
      toast.info("Refreshed inventory and recipes");
    } catch {
      toast.error("Failed to refresh data");
    }
  };

  // Quick Stock Adjustment Handler via optimistic SWR mutate
  const handleInlineStockUpdate = async (item: ExtendedInventoryItem, newQty: number) => {
    const validQty = Math.max(0, Math.round(Number(newQty) || 0));
    const validReorder = Math.max(0, Math.round(Number(item.reorderLevel) || 5));

    const optimisticData = inventories.map((inv) =>
      inv.id === item.id ? { ...inv, quantity_in_stock: validQty } : inv,
    );
    toast.success(`${item.name} stock updated to ${validQty} units`);

    mutateInventories(
      async () => {
        await api.updateInventory(item.id, {
          quantity_in_stock: validQty,
          reorder_level: validReorder,
        });
        return optimisticData;
      },
      {
        optimisticData,
        rollbackOnError: true,
        populateCache: true,
        revalidate: false,
      },
    ).catch((err) => {
      toast.error(err.message || "Failed to update stock");
    });
  };

  // Modal Stock Adjustment Handler via optimistic SWR mutate (Instant Modal Close)
  const handleModalStockAdjust = async (direction: "increase" | "decrease") => {
    if (!adjustItem) return;
    const delta = direction === "increase" ? Math.abs(adjustAmount) : -Math.abs(adjustAmount);
    const currentStock = Math.max(0, Math.round(Number(adjustItem.stock) || 0));
    const newStock = Math.max(0, currentStock + delta);
    const validReorder = Math.max(0, Math.round(Number(adjustItem.reorderLevel) || 5));
    const currentItem = adjustItem;

    // 1. Immediately close modal (zero UI blocking)
    setAdjustItem(null);
    toast.success(
      `${currentItem.name} updated: ${currentItem.stock} → ${newStock} units (${direction === "increase" ? "+" : "-"}${Math.abs(adjustAmount)})`,
    );

    const optimisticData = inventories.map((inv) =>
      inv.id === currentItem.id ? { ...inv, quantity_in_stock: newStock } : inv,
    );

    mutateInventories(
      async () => {
        await api.updateInventory(currentItem.id, {
          quantity_in_stock: newStock,
          reorder_level: validReorder,
        });
        return optimisticData;
      },
      {
        optimisticData,
        rollbackOnError: true,
        populateCache: true,
        revalidate: false,
      },
    ).catch((err) => {
      toast.error(err.message || "Failed to adjust stock on server");
    });
  };

  // Recipe Creation Handler via optimistic SWR mutate (Instant Modal Close)
  const handleCreateRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecipeDishId || !newRecipeIngredientId) {
      toast.error("Please select both a menu dish and a raw ingredient");
      return;
    }

    const dishId = Number(newRecipeDishId);
    const ingId = Number(newRecipeIngredientId);
    const qty = Number(newRecipeQty);
    const unit = newRecipeUnit;

    // 1. Close modal immediately (zero UI blocking)
    setIsRecipeModalOpen(false);
    setNewRecipeDishId("");
    setNewRecipeIngredientId("");
    setNewRecipeQty(1);

    toast.success("Recipe ingredient depletion rule mapped successfully!");

    const matchedDish = products.find((p) => p.id === dishId);
    const matchedIng = inventories.find((i) => i.id === ingId);
    const tempId = Date.now();
    const optimisticRecipe: ApiRecipe = {
      id: tempId,
      product_id: dishId,
      raw_ingredient_id: ingId,
      quantity_used: qty,
      unit: unit,
      ...(matchedDish ? { product: matchedDish } : {}),
      ...(matchedIng ? { raw_ingredient: matchedIng } : {}),
    };

    mutateRecipes(
      async (current) => {
        const created = await api.createRecipe({
          product_id: dishId,
          raw_ingredient_id: ingId,
          quantity_used: qty,
          unit: unit,
        });
        return [created, ...(current || []).filter((item) => item.id !== tempId)];
      },
      {
        optimisticData: [optimisticRecipe, ...recipes],
        rollbackOnError: true,
        populateCache: true,
        revalidate: true,
      },
    ).catch((err) => {
      toast.error(err.message || "Failed to create recipe mapping");
    });
  };

  // Recipe Delete Handler via optimistic SWR mutate
  const handleDeleteRecipe = async (id: number) => {
    toast.success("Recipe mapping removed");
    const optimisticData = recipes.filter((r) => r.id !== id);

    mutateRecipes(
      async () => {
        await api.deleteRecipe(id);
        return optimisticData;
      },
      {
        optimisticData,
        rollbackOnError: true,
        populateCache: true,
        revalidate: false,
      },
    ).catch((err) => {
      toast.error(err.message || "Failed to remove recipe");
    });
  };

  // Inventory Delete Handler via optimistic SWR mutate (Instant Modal Close)
  const handleDeleteInventory = async (id: number) => {
    // 1. Immediately close delete confirmation modal (zero UI blocking)
    setDeleteInventoryItem(null);
    toast.success("Inventory item deleted from database successfully!");

    const optimisticData = inventories.filter((inv) => inv.id !== id);

    mutateInventories(
      async () => {
        await api.deleteInventory(id);
        return optimisticData;
      },
      {
        optimisticData,
        rollbackOnError: true,
        populateCache: true,
        revalidate: false,
      },
    ).catch((err) => {
      toast.error(err.message || "Failed to delete inventory item from database");
    });
  };

  // Inventory Create Handler via optimistic SWR mutate (Instant Modal Close)
  const handleCreateInventoryItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newStockItemType === "existing") {
      if (!newStockProductId) {
        toast.error("Please select an existing menu product");
        return;
      }
    } else {
      if (!newStockName.trim()) {
        toast.error("Please enter a raw ingredient name");
        return;
      }
    }

    // 1. Immediately close modal and reset form
    setIsAddInventoryOpen(false);
    const savedProductId = newStockProductId;
    const savedName = newStockName;
    const savedCategory = newStockCategory;
    const savedPrice = newStockPrice;
    const savedQty = Number(newStockQty) || 0;
    const savedReorder = Number(newStockReorder) || 5;

    setNewStockProductId("");
    setNewStockName("");
    setNewStockQty(10);
    setNewStockReorder(5);

    toast.success("Inventory stock item added to database successfully!");

    const tempId = Date.now();
    const matchedProd = products.find((p) => p.id === Number(savedProductId));
    const optimisticItem: ApiInventory = {
      id: tempId,
      product_id: Number(savedProductId) || 0,
      quantity_in_stock: savedQty,
      reorder_level: savedReorder,
      product:
        matchedProd ||
        ({
          id: Number(savedProductId) || 0,
          name: savedName || "New Ingredient",
          sku: `SKU-${tempId}`,
          price: savedPrice,
          category: { id: 0, name: savedCategory },
        } as any),
    };

    mutateInventories(
      async (current) => {
        const created =
          newStockItemType === "existing"
            ? await api.saveInventory({
                product_id: Number(savedProductId),
                quantity_in_stock: savedQty,
                reorder_level: savedReorder,
              })
            : await api.saveInventory({
                name: savedName.trim(),
                category_name: savedCategory.trim() || "Main Kitchen",
                cost_price: Number(savedPrice) || 0,
                quantity_in_stock: savedQty,
                reorder_level: savedReorder,
              });
        return [created, ...(current || []).filter((item) => item.id !== tempId)];
      },
      {
        optimisticData: [optimisticItem, ...inventories],
        rollbackOnError: true,
        populateCache: true,
        revalidate: true,
      },
    ).catch((err) => {
      toast.error(err.message || "Failed to create inventory item in database");
    });
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (activeTab === "inventory") {
      const headers = [
        "Inventory ID",
        "Item Name",
        "Station",
        "Price (PKR)",
        "Stock Units",
        "Reorder Level",
        "Stock Health",
      ];
      const rows = filtered.map((c) => [
        `"${c.code}"`,
        `"${c.name}"`,
        `"${c.station}"`,
        c.price,
        c.stock,
        c.reorderLevel,
        c.stock <= 2 ? '"Critical"' : c.stock <= c.reorderLevel ? '"Low"' : '"Healthy"',
      ]);
      const csvContent =
        "data:text/csv;charset=utf-8," +
        [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      const link = document.createElement("a");
      link.setAttribute("href", encodeURI(csvContent));
      link.setAttribute("download", `inventory_stock_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Inventory exported to CSV");
    } else {
      const headers = [
        "Recipe ID",
        "Menu Dish",
        "Raw Ingredient",
        "Quantity Deducted",
        "Unit",
        "Current Ingredient Stock",
      ];
      const rows = filteredRecipes.map((r) => [
        `"#REC-${r.id}"`,
        `"${r.product?.name || ""}"`,
        `"${r.raw_ingredient?.product?.name || ""}"`,
        r.quantity_used,
        `"${r.unit}"`,
        r.raw_ingredient?.quantity_in_stock || 0,
      ]);
      const csvContent =
        "data:text/csv;charset=utf-8," +
        [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
      const link = document.createElement("a");
      link.setAttribute("href", encodeURI(csvContent));
      link.setAttribute(
        "download",
        `recipe_depletions_${new Date().toISOString().slice(0, 10)}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Recipes exported to CSV");
    }
  };

  return (
    <PageTransition>
      <div className="inventory-mgmt-container">
        {/* 1. TOP INVENTORY OVERVIEW METRICS */}
        <div className="inventory-kpi-grid">
          <div className="inventory-kpi-card">
            <div className="inventory-kpi-icon icon-blue">
              <Boxes size={22} />
            </div>
            <div className="inventory-kpi-content">
              <span className="kpi-label">Tracked Items</span>
              <div className="kpi-value">
                {isLoading ? "..." : totalItemsCount}
                <small className="kpi-sub">Raw & Products</small>
              </div>
            </div>
          </div>

          <div className="inventory-kpi-card">
            <div className="inventory-kpi-icon icon-emerald">
              <Package size={22} />
            </div>
            <div className="inventory-kpi-content">
              <span className="kpi-label">Current Stock Units</span>
              <div className="kpi-value">
                {isLoading ? "..." : totalStockUnits.toLocaleString()}
                <small className="kpi-sub">Warehouse & Kitchen</small>
              </div>
            </div>
          </div>

          <div className="inventory-kpi-card">
            <div className="inventory-kpi-icon icon-amber">
              <AlertTriangle size={22} />
            </div>
            <div className="inventory-kpi-content">
              <span className="kpi-label">Depletion Alerts</span>
              <div className="kpi-value">
                {isLoading ? "..." : lowStockCount}
                {lowStockCount > 0 && <span className="warning-pulse-badge">Reorder Required</span>}
              </div>
            </div>
          </div>

          <div className="inventory-kpi-card">
            <div className="inventory-kpi-icon icon-purple">
              <ChefHat size={22} />
            </div>
            <div className="inventory-kpi-content">
              <span className="kpi-label">Mapped Recipes</span>
              <div className="kpi-value">
                {isLoading ? "..." : recipes.length}
                <small className="kpi-sub">Auto-Depletion Rules</small>
              </div>
            </div>
          </div>
        </div>

        {/* 2. TAB TOGGLE NAVIGATION */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="inventory-tabs-nav">
            <button
              type="button"
              className={`inv-tab-btn ${activeTab === "inventory" ? "active" : ""}`}
              onClick={() => setActiveTab("inventory")}
            >
              <Boxes size={16} />
              Raw Ingredients & Stock Levels ({items.length})
            </button>
            <button
              type="button"
              className={`inv-tab-btn ${activeTab === "recipes" ? "active" : ""}`}
              onClick={() => setActiveTab("recipes")}
            >
              <Utensils size={16} />
              Recipe-Mapped Depletion ({recipes.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleRefresh}
              title="Refresh from database"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            </Button>

            {activeTab === "recipes" ? (
              <Button
                size="sm"
                className="bg-primary text-primary-foreground font-semibold"
                onClick={() => setIsRecipeModalOpen(true)}
              >
                <Plus size={16} className="mr-1.5" /> Map New Recipe
              </Button>
            ) : (
              <Button size="sm" asChild className="category-add-btn">
                <Link to="/product-add-edit" style={{ color: "#ffffff" }}>
                  <Plus size={16} className="mr-1.5" style={{ color: "#ffffff" }} />
                  <span style={{ color: "#ffffff", fontWeight: 600 }}>Add Inventory Item</span>
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* 3. TOOLBAR & CONTROLS */}
        <div className="inventory-toolbar-card">
          <div className="toolbar-search-wrap">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder={
                activeTab === "inventory"
                  ? "Search ingredient name, ID, category, or associated dish..."
                  : "Search recipe by dish name or raw ingredient..."
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setSearch("")}
                title="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {activeTab === "inventory" && (
            <div className="toolbar-filters-wrap">
              {/* Station Filter */}
              <div className="filter-select-box">
                <Layers size={14} className="select-icon" />
                <select
                  value={selectedStation}
                  onChange={(e) => setSelectedStation(e.target.value)}
                  aria-label="Filter by kitchen station"
                >
                  <option value="All">All Categories</option>
                  {stations
                    .filter((s) => s !== "All")
                    .map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                </select>
              </div>

              {/* Stock Health Filter */}
              <div className="filter-select-box">
                <Filter size={14} className="select-icon" />
                <select
                  value={selectedStockHealth}
                  onChange={(e) => setSelectedStockHealth(e.target.value)}
                  aria-label="Filter by stock health"
                >
                  <option value="All">All Stock Levels</option>
                  <option value="Healthy">Healthy Stock</option>
                  <option value="Low">Low Stock (≤ Reorder)</option>
                  <option value="Critical">Critical (≤ 2 Units)</option>
                </select>
              </div>

              {/* Reset Filters */}
              {(search || selectedStation !== "All" || selectedStockHealth !== "All") && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="reset-btn"
                  onClick={() => {
                    setSearch("");
                    setSelectedStation("All");
                    setSelectedStockHealth("All");
                  }}
                >
                  <RotateCcw size={13} className="mr-1" /> Reset
                </Button>
              )}
            </div>
          )}

          <div className="toolbar-actions-wrap ml-auto flex items-center gap-2">
            {activeTab === "recipes" ? (
              <>
                <Button
                  size="sm"
                  className="bg-primary text-primary-foreground font-semibold"
                  onClick={() => setIsRecipeModalOpen(true)}
                >
                  <Plus size={14} className="mr-1.5" /> Map New Recipe
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsAddInventoryOpen(true)}
                  title="Add physical stock or create a new raw ingredient"
                >
                  <Boxes size={14} className="mr-1.5" /> Add Stock Item
                </Button>
              </>
            ) : (
              <Button
                size="sm"
                className="bg-primary text-primary-foreground font-semibold"
                onClick={() => setIsAddInventoryOpen(true)}
              >
                <Plus size={14} className="mr-1.5" /> Add Stock Item
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handleExportCSV}>
              <Download size={14} className="mr-1.5" /> Export CSV
            </Button>
          </div>
        </div>

        {/* 4. TAB CONTENT: INVENTORY OR RECIPES */}
        {activeTab === "inventory" ? (
          <div className="inventory-table-card">
            {/* Header Banner */}
            <div className="inventory-header-banner">
              <div className="header-title-group">
                <Boxes size={22} className="header-icon" />
                <div>
                  <h2>Live Raw Ingredients & Current Stock</h2>
                  <p>Real-time physical stock counts linked to POS recipe depletion</p>
                </div>
              </div>
              <span className="header-counter-badge">
                {filtered.length} {filtered.length === 1 ? "Item" : "Items"}
              </span>
            </div>

            <div className="inventory-table-scroll">
              <table className="inventory-table">
                <thead className="bg-slate-900 text-slate-200">
                  <tr>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "9%" }}>
                      Inventory ID
                    </th>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "8%" }}>
                      Photo
                    </th>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "18%" }}>
                      Ingredient / Item
                    </th>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "12%" }}>
                      Category
                    </th>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "18%" }}>
                      Associated Recipes
                    </th>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "16%" }}>
                      Current Stock & Adjust
                    </th>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "9%" }}>
                      Health
                    </th>
                    <th
                      className="bg-slate-900 text-slate-200"
                      style={{ width: "8%", textAlign: "center" }}
                    >
                      Action
                    </th>
                  </tr>
                </thead>
                <motion.tbody variants={tableContainerVariants} initial="hidden" animate="visible">
                  {filtered.length === 0 ? (
                    <tr className="empty-inventory-row">
                      <td colSpan={8} className="empty-cell">
                        <div className="empty-wrap">
                          <Boxes size={36} className="empty-icon text-muted-foreground mb-2" />
                          <p className="empty-text">No inventory items found</p>
                          <small className="text-muted-foreground text-xs">
                            Try adjusting your search criteria or create items in Product Management
                          </small>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <AnimatePresence mode="popLayout" initial={false}>
                      {filtered.map((cat) => {
                        const isLow = cat.stock <= cat.reorderLevel;
                        const isCritical = cat.stock <= 2;
                        const stockPercent = Math.min(100, Math.round((cat.stock / 50) * 100));

                        return (
                          <motion.tr
                            key={cat.id}
                            layout
                            variants={tableRowVariants}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            className="inventory-row"
                          >
                            {/* 1. Inventory ID */}
                            <td className="cell-code">
                              <span className="code-pill">{cat.code}</span>
                            </td>

                            {/* 2. Photo */}
                            <td className="cell-photo">
                              <div className="cat-thumbnail-wrap">
                                <img src={cat.image} alt={cat.name} className="cat-thumbnail-img" />
                              </div>
                            </td>

                            {/* 3. Ingredient / Product Name */}
                            <td className="cell-name">
                              <div className="cat-name-details">
                                <strong className="cat-name-text">{cat.name}</strong>
                                <span className="text-xs text-muted-foreground">
                                  Unit Cost: PKR {cat.price.toFixed(2)}
                                </span>
                              </div>
                            </td>

                            {/* 4. Kitchen Station / Category */}
                            <td className="cell-station">
                              <span className="text-xs font-semibold px-2 py-1 bg-secondary rounded-md text-foreground">
                                {cat.station}
                              </span>
                            </td>

                            {/* 5. Associated Recipes */}
                            <td className="cell-ingredients">
                              {cat.recipes.length > 0 ? (
                                <div className="ingredients-pills-wrap">
                                  {cat.recipes.map((r) => (
                                    <span
                                      key={r.id}
                                      className="ingredient-tag"
                                      title={`Used in ${r.product?.name}: ${r.quantity_used} ${r.unit}`}
                                    >
                                      <Utensils size={10} className="mr-1 inline" />
                                      {r.product?.name || "Dish"} ({r.quantity_used} {r.unit})
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="text-xs text-muted-foreground italic">
                                  Unmapped (Add in Recipe Tab)
                                </span>
                              )}
                            </td>

                            {/* 6. Current Stock & Inline Adjustment */}
                            <td className="cell-stock">
                              <div className="stock-health-wrap">
                                <div className="stock-info-row flex items-center justify-between">
                                  <div className="inline-stock-control">
                                    <button
                                      type="button"
                                      className="inline-stock-btn"
                                      onClick={() => handleInlineStockUpdate(cat, cat.stock - 1)}
                                      title="Decrease stock by 1"
                                    >
                                      -
                                    </button>
                                    <span
                                      className={`stock-units-val px-1.5 ${
                                        isCritical
                                          ? "text-red-500 font-bold"
                                          : isLow
                                            ? "text-amber-500 font-bold"
                                            : "text-emerald-500 font-semibold"
                                      }`}
                                    >
                                      {cat.stock} Units
                                    </span>
                                    <button
                                      type="button"
                                      className="inline-stock-btn"
                                      onClick={() => handleInlineStockUpdate(cat, cat.stock + 1)}
                                      title="Increase stock by 1"
                                    >
                                      +
                                    </button>
                                  </div>
                                  <span className="reorder-min-text text-[11px] text-muted-foreground">
                                    Min: {cat.reorderLevel}
                                  </span>
                                </div>
                                <div className="stock-bar-track mt-1.5">
                                  <div
                                    className={`stock-bar-fill ${
                                      isCritical
                                        ? "bg-red-500"
                                        : isLow
                                          ? "bg-amber-500"
                                          : "bg-emerald-500"
                                    }`}
                                    style={{ width: `${stockPercent}%` }}
                                  />
                                </div>
                              </div>
                            </td>

                            {/* 7. Health Status */}
                            <td className="cell-status">
                              <span
                                className={`status-pill ${
                                  isCritical
                                    ? "status-critical"
                                    : isLow
                                      ? "status-low"
                                      : "status-active"
                                }`}
                              >
                                <span className="status-dot" />
                                {isCritical ? "Critical" : isLow ? "Low Stock" : "Healthy"}
                              </span>
                            </td>

                            {/* 8. Action */}
                            <td className="cell-actions">
                              <div className="actions-cluster">
                                <button
                                  type="button"
                                  className="action-btn action-view"
                                  title="Audit Details"
                                  onClick={() => setAuditItem(cat)}
                                >
                                  <Eye size={15} />
                                </button>

                                <button
                                  type="button"
                                  className="action-btn action-adjust"
                                  title="Adjust Stock Modal"
                                  onClick={() => {
                                    setAdjustItem(cat);
                                    setAdjustAmount(10);
                                  }}
                                >
                                  <SlidersHorizontal size={15} />
                                </button>

                                <button
                                  type="button"
                                  className="action-btn text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5 rounded transition-colors"
                                  title="Delete Inventory Item"
                                  onClick={() => setDeleteInventoryItem(cat)}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </AnimatePresence>
                  )}
                </motion.tbody>
              </table>
            </div>
          </div>
        ) : (
          /* ===================== RECIPE DEPLETION TAB ===================== */
          <div className="inventory-table-card">
            <div className="inventory-header-banner">
              <div className="header-title-group">
                <Utensils size={22} className="header-icon" />
                <div>
                  <h2>Recipe-Mapped Depletion Rules</h2>
                  <p>
                    When a POS order is paid, raw ingredients deplete automatically based on these
                    recipes
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                className="bg-primary text-primary-foreground font-semibold"
                onClick={() => setIsRecipeModalOpen(true)}
              >
                <Plus size={15} className="mr-1" /> Add Recipe Rule
              </Button>
            </div>

            <div className="inventory-table-scroll">
              <table className="inventory-table">
                <thead className="bg-slate-900 text-slate-200">
                  <tr>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "10%" }}>
                      Recipe ID
                    </th>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "22%" }}>
                      Menu Dish (Product)
                    </th>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "22%" }}>
                      Raw Ingredient
                    </th>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "16%" }}>
                      Deduction / Port
                    </th>
                    <th className="bg-slate-900 text-slate-200" style={{ width: "16%" }}>
                      Ingredient Stock
                    </th>
                    <th
                      className="bg-slate-900 text-slate-200"
                      style={{ width: "14%", textAlign: "center" }}
                    >
                      Action
                    </th>
                  </tr>
                </thead>
                <motion.tbody variants={tableContainerVariants} initial="hidden" animate="visible">
                  {filteredRecipes.length === 0 ? (
                    <tr className="empty-inventory-row">
                      <td colSpan={6} className="empty-cell">
                        <div className="empty-wrap">
                          <Utensils size={36} className="empty-icon text-muted-foreground mb-2" />
                          <p className="empty-text">No recipes mapped yet</p>
                          <small className="text-muted-foreground text-xs">
                            Map ingredients to dishes so inventory decrements automatically when
                            orders are placed
                          </small>
                          <Button
                            size="sm"
                            className="mt-3"
                            onClick={() => setIsRecipeModalOpen(true)}
                          >
                            <Plus size={14} className="mr-1" /> Map First Recipe
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <AnimatePresence mode="popLayout" initial={false}>
                      {filteredRecipes.map((r) => {
                        const ingStock = r.raw_ingredient?.quantity_in_stock ?? 0;
                        const portionsLeft = Math.floor(ingStock / (Number(r.quantity_used) || 1));

                        return (
                          <motion.tr
                            key={r.id}
                            layout
                            variants={tableRowVariants}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            className="inventory-row"
                          >
                            <td className="cell-code">
                              <span className="code-pill">
                                #REC-{r.id.toString().padStart(3, "0")}
                              </span>
                            </td>

                            <td className="cell-name">
                              <strong className="text-foreground">
                                {r.product?.name || `Product #${r.product_id}`}
                              </strong>
                              <span className="text-xs text-muted-foreground block">
                                PKR {Number(r.product?.price || 0).toLocaleString()}
                              </span>
                            </td>

                            <td>
                              <strong className="text-foreground">
                                {r.raw_ingredient?.product?.name ||
                                  `Ingredient #${r.raw_ingredient_id}`}
                              </strong>
                              <span className="text-xs text-muted-foreground block">
                                Stock ID: #{r.raw_ingredient_id}
                              </span>
                            </td>

                            <td>
                              <span className="px-2.5 py-1 rounded bg-secondary font-mono text-xs font-bold text-foreground">
                                {r.quantity_used} {r.unit}
                              </span>
                            </td>

                            <td>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm">{ingStock} units</span>
                                <span className="recipe-servings-badge">
                                  ~{portionsLeft} portions left
                                </span>
                              </div>
                            </td>

                            <td className="cell-actions text-center">
                              <button
                                type="button"
                                className="action-btn text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5 rounded"
                                title="Delete recipe mapping"
                                onClick={() => handleDeleteRecipe(r.id)}
                              >
                                <Trash2 size={16} />
                              </button>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </AnimatePresence>
                  )}
                </motion.tbody>
              </table>
            </div>
          </div>
        )}

        {/* ===================== MODAL 1: AUDIT DETAILS ===================== */}
        <Dialog open={!!auditItem} onOpenChange={(open) => !open && setAuditItem(null)}>
          <DialogContent className="inventory-dialog-content max-w-lg">
            {auditItem && (
              <div className="audit-modal-wrap">
                <div className="audit-modal-header">
                  <div className="audit-header-badge">
                    <span>{auditItem.code}</span>
                  </div>
                  <h3>{auditItem.name}</h3>
                  <p className="text-xs text-muted-foreground">
                    Physical Stock Audit & Depletion Details
                  </p>
                </div>

                <div className="audit-modal-body">
                  <div className="audit-metrics-row">
                    <div className="audit-metric-card">
                      <span className="metric-label">Current Stock</span>
                      <strong className="metric-val text-primary">{auditItem.stock} Units</strong>
                    </div>
                    <div className="audit-metric-card">
                      <span className="metric-label">Reorder Level</span>
                      <strong className="metric-val">{auditItem.reorderLevel} Units</strong>
                    </div>
                    <div className="audit-metric-card">
                      <span className="metric-label">Unit Value</span>
                      <strong className="metric-val text-emerald-600">
                        PKR {auditItem.price.toLocaleString()}
                      </strong>
                    </div>
                  </div>

                  <div className="mt-4 p-3 rounded-lg bg-secondary/50">
                    <span className="text-xs font-semibold text-muted-foreground block mb-2">
                      Associated Recipes:
                    </span>
                    {auditItem.recipes.length > 0 ? (
                      <div className="space-y-1.5">
                        {auditItem.recipes.map((r) => (
                          <div
                            key={r.id}
                            className="flex justify-between text-xs py-1 border-b border-border/40"
                          >
                            <strong>{r.product?.name}</strong>
                            <span>
                              Deducts {r.quantity_used} {r.unit} per sale
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">
                        Not mapped to any recipe yet.
                      </p>
                    )}
                  </div>
                </div>

                <div className="audit-modal-footer mt-4 flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setAuditItem(null)}>
                    Close
                  </Button>
                  <Button
                    onClick={() => {
                      setAdjustItem(auditItem);
                      setAuditItem(null);
                    }}
                  >
                    <SlidersHorizontal size={14} className="mr-1.5" /> Adjust Stock
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* ===================== MODAL 2: QUICK STOCK ADJUSTMENT ===================== */}
        <Dialog open={!!adjustItem} onOpenChange={(open) => !open && setAdjustItem(null)}>
          <DialogContent className="inventory-dialog-content max-w-md">
            {adjustItem && (
              <div className="adjust-modal-wrap">
                <div className="adjust-modal-header">
                  <h3>Adjust Physical Stock (PUT /api/inventory/{adjustItem.id})</h3>
                  <p className="text-xs text-muted-foreground">
                    Directly updates MySQL database table for <strong>{adjustItem.name}</strong>
                  </p>
                </div>

                <div className="current-stock-callout my-3 p-3 bg-secondary rounded-lg flex items-center justify-between">
                  <span className="text-sm font-semibold">Current Physical Stock:</span>
                  <strong className="text-lg font-bold text-primary">
                    {adjustItem.stock} Units
                  </strong>
                </div>

                <div className="adjust-form-fields space-y-3">
                  <div className="form-group flex flex-col gap-1">
                    <label className="text-xs font-semibold text-muted-foreground">
                      Units to Add / Deduct
                    </label>
                    <input
                      type="number"
                      min="1"
                      className="p-2 border rounded bg-background text-foreground"
                      value={adjustAmount}
                      onChange={(e) => setAdjustAmount(Math.max(1, Number(e.target.value)))}
                    />
                  </div>

                  <div className="form-group flex flex-col gap-1">
                    <label className="text-xs font-semibold text-muted-foreground">
                      Reason for Adjustment
                    </label>
                    <select
                      className="p-2 border rounded bg-background text-foreground"
                      value={adjustReason}
                      onChange={(e) => setAdjustReason(e.target.value)}
                    >
                      <option value="Restock from Supplier">Restock from Supplier</option>
                      <option value="Kitchen Shift Depletion">Kitchen Shift Depletion</option>
                      <option value="Spoilage or Wastage">Spoilage or Wastage</option>
                      <option value="Physical Stock Audit Correction">
                        Physical Stock Audit Correction
                      </option>
                    </select>
                  </div>
                </div>

                <div className="adjust-action-buttons flex gap-2 mt-4">
                  <Button
                    variant="outline"
                    className="flex-1 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                    disabled={isAdjusting}
                    onClick={() => handleModalStockAdjust("decrease")}
                  >
                    - Deduct {adjustAmount} Units
                  </Button>

                  <Button
                    variant="default"
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                    disabled={isAdjusting}
                    onClick={() => handleModalStockAdjust("increase")}
                  >
                    + Add {adjustAmount} Units
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* ===================== MODAL 3: MAP NEW RECIPE ===================== */}
        <Dialog open={isRecipeModalOpen} onOpenChange={setIsRecipeModalOpen}>
          <DialogContent className="inventory-dialog-content max-w-md">
            <form onSubmit={handleCreateRecipe} className="space-y-4">
              <div>
                <h3 className="font-bold text-lg">Map Recipe to Dish</h3>
                <p className="text-xs text-muted-foreground">
                  Specify how much raw ingredient is depleted when this dish is ordered.
                </p>
              </div>

              <div className="space-y-3">
                {/* 1. Menu Dish (Product) Selector */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-muted-foreground">
                      Menu Dish (Product)
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowInlineAddDish(!showInlineAddDish)}
                      className="text-xs text-primary hover:underline font-semibold flex items-center gap-1"
                    >
                      {showInlineAddDish ? (
                        <>
                          <List size={11} /> Select Existing Dish
                        </>
                      ) : (
                        <>
                          <Plus size={11} /> + Create New Dish
                        </>
                      )}
                    </button>
                  </div>

                  {showInlineAddDish ? (
                    <div className="p-2.5 rounded-lg border bg-secondary/40 space-y-2">
                      <div className="text-xs font-bold text-foreground flex items-center gap-1">
                        <Utensils size={13} className="text-primary" /> Quick Add Menu Dish
                      </div>
                      <input
                        type="text"
                        placeholder="Dish Name (e.g. Chicken Karahi, Beef Burger)"
                        className="w-full p-1.5 border rounded bg-background text-foreground text-xs"
                        value={quickDishName}
                        onChange={(e) => setQuickDishName(e.target.value)}
                      />
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          placeholder="Price (PKR)"
                          className="w-1/2 p-1.5 border rounded bg-background text-foreground text-xs"
                          value={quickDishPrice}
                          onChange={(e) => setQuickDishPrice(Number(e.target.value))}
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={isSavingQuickDish}
                          onClick={handleQuickSaveDish}
                          className="w-1/2 h-8 text-xs bg-primary text-primary-foreground font-semibold"
                        >
                          {isSavingQuickDish ? "Saving..." : "Create & Select"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <select
                      className="p-2 border rounded bg-background text-foreground text-sm"
                      value={newRecipeDishId}
                      onChange={(e) => {
                        if (e.target.value === "__ADD_NEW_DISH__") {
                          setShowInlineAddDish(true);
                          setNewRecipeDishId("");
                        } else {
                          setNewRecipeDishId(e.target.value ? Number(e.target.value) : "");
                        }
                      }}
                      required={!showInlineAddDish}
                    >
                      <option value="">Select Menu Item...</option>
                      <option value="__ADD_NEW_DISH__" className="text-primary font-bold">
                        ➕ [Create New Menu Dish / Product...]
                      </option>
                      {products
                        .filter((p) => !p.is_raw_ingredient && !(p.sku || "").toUpperCase().startsWith("RAW-"))
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (PKR {Number(p.price).toLocaleString()})
                          </option>
                        ))}
                    </select>
                  )}
                  {!showInlineAddDish && (
                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="text-muted-foreground">Menu dish not listed yet?</span>
                      <button
                        type="button"
                        onClick={() => setShowInlineAddDish(true)}
                        className="text-primary font-semibold hover:underline flex items-center gap-1"
                      >
                        <Plus size={11} /> + Create New Dish
                      </button>
                    </div>
                  )}
                </div>

                {/* 2. Raw Ingredient (Inventory) Selector */}
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-muted-foreground">
                      Raw Ingredient (Inventory)
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowInlineAddIngredient(!showInlineAddIngredient)}
                      className="text-xs text-primary hover:underline font-semibold flex items-center gap-1"
                    >
                      {showInlineAddIngredient ? (
                        <>
                          <List size={11} /> Select Existing Ingredient
                        </>
                      ) : (
                        <>
                          <Plus size={11} /> + Add New Raw Ingredient / Stock
                        </>
                      )}
                    </button>
                  </div>

                  {showInlineAddIngredient ? (
                    <div className="p-2.5 rounded-lg border bg-secondary/40 space-y-2">
                      <div className="text-xs font-bold text-foreground flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Boxes size={13} className="text-primary" /> Create Raw Ingredient & Initial Stock
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsAddInventoryOpen(true);
                            setIsRecipeModalOpen(false);
                          }}
                          className="text-[11px] text-muted-foreground hover:text-foreground underline"
                        >
                          Open Full Stock Modal
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Raw Ingredient Name (e.g. Olive Oil, Garlic, Beef Mince)"
                        className="w-full p-1.5 border rounded bg-background text-foreground text-xs"
                        value={quickIngName}
                        onChange={(e) => setQuickIngName(e.target.value)}
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="text-[10px] text-muted-foreground block mb-0.5">Initial Stock</label>
                          <input
                            type="number"
                            min="1"
                            className="w-full p-1.5 border rounded bg-background text-foreground text-xs"
                            value={quickIngQty}
                            onChange={(e) => setQuickIngQty(Number(e.target.value))}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-muted-foreground block mb-0.5">Unit Cost (PKR)</label>
                          <input
                            type="number"
                            min="0"
                            className="w-full p-1.5 border rounded bg-background text-foreground text-xs"
                            value={quickIngPrice}
                            onChange={(e) => setQuickIngPrice(Number(e.target.value))}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-muted-foreground block mb-0.5">Station</label>
                          <input
                            type="text"
                            className="w-full p-1.5 border rounded bg-background text-foreground text-xs"
                            value={quickIngStation}
                            onChange={(e) => setQuickIngStation(e.target.value)}
                          />
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        disabled={isSavingQuickIng}
                        onClick={handleQuickSaveIngredient}
                        className="w-full h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                      >
                        {isSavingQuickIng ? "Saving..." : `+ Save & Select "${quickIngName || "Ingredient"}"`}
                      </Button>
                    </div>
                  ) : (
                    <select
                      className="p-2 border rounded bg-background text-foreground text-sm"
                      value={newRecipeIngredientId}
                      onChange={(e) => {
                        if (e.target.value === "__ADD_NEW_ING__") {
                          setShowInlineAddIngredient(true);
                          setNewRecipeIngredientId("");
                        } else {
                          setNewRecipeIngredientId(e.target.value ? Number(e.target.value) : "");
                        }
                      }}
                      required={!showInlineAddIngredient}
                    >
                      <option value="">Select Raw Ingredient...</option>
                      <option value="__ADD_NEW_ING__" className="text-primary font-bold">
                        ➕ [Add New Raw Ingredient & Initial Stock...]
                      </option>
                      {inventories.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.product?.name || `Item #${inv.id}`} ({inv.quantity_in_stock} units in stock)
                        </option>
                      ))}
                    </select>
                  )}
                  {!showInlineAddIngredient && (
                    <div className="flex items-center justify-between text-[11px] pt-1">
                      <span className="text-muted-foreground">Raw ingredient not listed yet?</span>
                      <button
                        type="button"
                        onClick={() => setShowInlineAddIngredient(true)}
                        className="text-primary font-semibold hover:underline flex items-center gap-1"
                      >
                        <Plus size={11} /> + Add Raw Ingredient & Stock
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-muted-foreground">
                      Quantity Used
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      className="p-2 border rounded bg-background text-foreground text-sm"
                      value={newRecipeQty}
                      onChange={(e) => setNewRecipeQty(parseFloat(e.target.value) || 1)}
                      required
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-muted-foreground">Unit</label>
                    <select
                      className="p-2 border rounded bg-background text-foreground text-sm"
                      value={newRecipeUnit}
                      onChange={(e) => setNewRecipeUnit(e.target.value)}
                    >
                      <option value="portions">portions</option>
                      <option value="grams">grams</option>
                      <option value="kg">kg</option>
                      <option value="ml">ml</option>
                      <option value="liters">liters</option>
                      <option value="pcs">pcs</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setIsRecipeModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingRecipe}
                  className="bg-primary text-primary-foreground font-semibold"
                >
                  {isSubmittingRecipe ? "Saving..." : "Save Recipe"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* ===================== MODAL 4: DELETE INVENTORY ITEM ===================== */}
        <Dialog
          open={!!deleteInventoryItem}
          onOpenChange={(open) => !open && setDeleteInventoryItem(null)}
        >
          <DialogContent className="inventory-dialog-content max-w-sm">
            <div className="p-4 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
                <Trash2 size={24} />
              </div>
              <h3 className="font-bold text-lg mb-1">Delete Inventory Record</h3>
              <p className="text-xs text-muted-foreground mb-4">
                Are you sure you want to delete <strong>{deleteInventoryItem?.name}</strong> (
                {deleteInventoryItem?.code}) from inventory? This action will permanently remove its
                stock count and recipe links.
              </p>
              <div className="flex gap-2 justify-center">
                <Button variant="outline" size="sm" onClick={() => setDeleteInventoryItem(null)}>
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() =>
                    deleteInventoryItem && handleDeleteInventory(deleteInventoryItem.id)
                  }
                >
                  Delete Item
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* ===================== MODAL 5: ADD STOCK ITEM ===================== */}
        <Dialog open={isAddInventoryOpen} onOpenChange={setIsAddInventoryOpen}>
          <DialogContent className="inventory-dialog-content max-w-md">
            <div className="p-1">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b">
                <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Boxes size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-base">Add Inventory Stock Item</h3>
                  <p className="text-xs text-muted-foreground">
                    Add stock for an existing dish or create a raw ingredient
                  </p>
                </div>
              </div>

              <form onSubmit={handleCreateInventoryItem} className="space-y-4">
                <div className="flex gap-2 p-1 bg-secondary rounded-lg">
                  <button
                    type="button"
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${newStockItemType === "existing" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}
                    onClick={() => setNewStockItemType("existing")}
                  >
                    Select Menu Product
                  </button>
                  <button
                    type="button"
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${newStockItemType === "new" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"}`}
                    onClick={() => setNewStockItemType("new")}
                  >
                    New Raw Ingredient
                  </button>
                </div>

                {newStockItemType === "existing" ? (
                  <div>
                    <label className="text-xs font-semibold block mb-1">Menu Dish / Product</label>
                    <select
                      className="w-full text-xs p-2 rounded-md border bg-background"
                      value={newStockProductId}
                      onChange={(e) =>
                        setNewStockProductId(e.target.value ? Number(e.target.value) : "")
                      }
                      required
                    >
                      <option value="">-- Choose Menu Product --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (PKR{" "}
                          {typeof p.price === "string"
                            ? parseFloat(p.price).toLocaleString()
                            : Number(p.price).toLocaleString()}
                          )
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="text-xs font-semibold block mb-1">
                        Raw Ingredient Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., San Marzano Tomatoes, Olive Oil, Flour"
                        className="w-full text-xs p-2 rounded-md border bg-background"
                        value={newStockName}
                        onChange={(e) => setNewStockName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-semibold block mb-1">
                          Kitchen Station / Cat
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., Pizza Oven, Main Kitchen"
                          className="w-full text-xs p-2 rounded-md border bg-background"
                          value={newStockCategory}
                          onChange={(e) => setNewStockCategory(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold block mb-1">Cost Price (PKR)</label>
                        <input
                          type="number"
                          min="0"
                          className="w-full text-xs p-2 rounded-md border bg-background"
                          value={newStockPrice}
                          onChange={(e) => setNewStockPrice(Number(e.target.value))}
                        />
                      </div>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold block mb-1">
                      Quantity in Stock (Units)
                    </label>
                    <input
                      type="number"
                      min="0"
                      className="w-full text-xs p-2 rounded-md border bg-background"
                      value={newStockQty}
                      onChange={(e) => setNewStockQty(Number(e.target.value))}
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Reorder Level (Min)</label>
                    <input
                      type="number"
                      min="1"
                      className="w-full text-xs p-2 rounded-md border bg-background"
                      value={newStockReorder}
                      onChange={(e) => setNewStockReorder(Number(e.target.value))}
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsAddInventoryOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={isSubmittingStock}>
                    {isSubmittingStock ? "Saving..." : "Add to Inventory"}
                  </Button>
                </div>
              </form>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageTransition>
  );
}

export default InventoryListingPage;
