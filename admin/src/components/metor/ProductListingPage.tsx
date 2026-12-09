import { useState, useMemo, useRef } from "react";
import useSWR from "swr";
import { Link } from "@tanstack/react-router";
import { api, type ApiProduct, type ApiRecipe, type ApiInventory, type ApiCategory } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import {
  motion,
  AnimatePresence,
  tableContainerVariants,
  tableRowVariants,
} from "@/components/animations";
import {
  Search,
  Plus,
  Download,
  Star,
  Eye,
  Pencil,
  Trash2,
  Copy,
  Check,
  X,
  Flame,
  Clock,
  Sparkles,
  ChevronDown,
  Package,
  UtensilsCrossed,
  AlertTriangle,
  ExternalLink,
  Loader2,
  Globe,
  Utensils,
  Boxes,
  List,
  ChefHat,
  Camera,
  Upload,
  RefreshCw,
  Image as ImageIcon,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "sonner";
import { getOnlineAiFoodPhoto } from "@/lib/aiFoodEngine";
import "./ProductListingPage.css";

export interface ProductItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  cuisine: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewsCount: number;
  ordersCount: number;
  dietary: "Veg" | "Non-Veg";
  badge?: "Best Seller" | "Chef's Special" | "Popular" | "New" | "Classic" | "Spicy";
  stock: number;
  available: boolean;
  image: string;
  prepTime: string;
  calories: number;
  description: string;
  ingredients: string[];
  allergens: string[];
  isRawIngredient?: boolean;
}

export function ProductListingPage() {
  const {
    data: rawProducts,
    mutate: mutateProducts,
    isLoading,
  } = useSWR<ApiProduct[]>("/products");

  const { data: rawRecipes, mutate: mutateRecipes } = useSWR<ApiRecipe[]>("/recipes");
  const { data: rawInventories, mutate: mutateInventories } = useSWR<ApiInventory[]>("/inventory");
  const { data: rawCategories } = useSWR<ApiCategory[]>("/categories");
  const recipes = useMemo(() => rawRecipes || [], [rawRecipes]);
  const inventories = useMemo(() => rawInventories || [], [rawInventories]);
  const categoriesList = useMemo(() => rawCategories || [], [rawCategories]);

  // Tab View: All Menu Dishes vs Recipe-Mapped Depletion vs Raw Ingredients
  const [activeTab, setActiveTab] = useState<"products" | "recipes" | "raw">("products");

  // Recipe Creation & Mapping Modal State
  const [isRecipeModalOpen, setIsRecipeModalOpen] = useState(false);
  const [recipeMode, setRecipeMode] = useState<"new_dish" | "existing_dish">("new_dish");
  const [recipeDishName, setRecipeDishName] = useState("");
  const [recipePrice, setRecipePrice] = useState<number | "">(650);
  const [recipeCategory, setRecipeCategory] = useState("Main Course");
  const [recipeCustomImage, setRecipeCustomImage] = useState<string>("");
  const [isUploadingRecipeImage, setIsUploadingRecipeImage] = useState(false);
  const [aiPhotoSeed, setAiPhotoSeed] = useState(0);
  const recipeFileInputRef = useRef<HTMLInputElement>(null);

  const [recipeDishId, setRecipeDishId] = useState<number | "">("");
  const [recipeIngredientId, setRecipeIngredientId] = useState<number | "">("");
  const [recipeQty, setRecipeQty] = useState<number>(1);
  const [recipeUnit, setRecipeUnit] = useState<string>("portions");
  const [isSubmittingRecipe, setIsSubmittingRecipe] = useState(false);

  // Computed AI food photo based on recipe dish name, category, and refresh seed
  const computedRecipeAiPhoto = useMemo(() => {
    return getOnlineAiFoodPhoto(recipeDishName || "Special Dish", recipeCategory, aiPhotoSeed);
  }, [recipeDishName, recipeCategory, aiPhotoSeed]);

  const activeRecipePhoto = recipeCustomImage || computedRecipeAiPhoto;

  const handleNextAiPhoto = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setRecipeCustomImage("");
    setAiPhotoSeed((prev) => prev + 1);
    toast.info("Switched to alternate AI photo for recipe");
  };

  const handleRecipeDeviceFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file (JPEG, PNG, WEBP, etc.)");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image file is too large (maximum 8MB)");
      return;
    }

    setIsUploadingRecipeImage(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setRecipeCustomImage(dataUrl);
        toast.success("Image selected from your computer!");
      }
      setIsUploadingRecipeImage(false);
    };
    reader.onerror = () => {
      toast.error("Failed to read image from device");
      setIsUploadingRecipeImage(false);
    };
    reader.readAsDataURL(file);
  };

  const handleResetRecipeImageToAi = () => {
    setRecipeCustomImage("");
    if (recipeFileInputRef.current) recipeFileInputRef.current.value = "";
    toast.info("Image reset to AI Internet Photo");
  };

  // Quick Add Raw Ingredient inside Recipe Modal
  const [showInlineAddIngredient, setShowInlineAddIngredient] = useState(false);
  const [quickIngName, setQuickIngName] = useState("");
  const [quickIngQty, setQuickIngQty] = useState<number>(20);
  const [quickIngPrice, setQuickIngPrice] = useState<number>(150);
  const [quickIngStation, setQuickIngStation] = useState("Main Kitchen");
  const [isSavingQuickIng, setIsSavingQuickIng] = useState(false);

  // Add Raw Ingredient Modal
  const [isAddRawModalOpen, setIsAddRawModalOpen] = useState(false);
  const [rawName, setRawName] = useState("");
  const [rawStation, setRawStation] = useState("Main Kitchen");
  const [rawCostPrice, setRawCostPrice] = useState<number>(100);
  const [rawStockQty, setRawStockQty] = useState<number>(10);
  const [rawReorder, setRawReorder] = useState<number>(5);
  const [isSavingRaw, setIsSavingRaw] = useState(false);

  const formatProductItem = (p: ApiProduct): ProductItem => ({
    id: String(p.id),
    sku: p.sku || `SKU-${p.id}`,
    name: p.name,
    category: p.category?.name || "General",
    cuisine: p.cuisine_style?.name || "Specialty",
    price: typeof p.price === "string" ? parseFloat(p.price) : p.price,
    rating: 5.0,
    reviewsCount: 0,
    ordersCount: Number(p.units_sold) || 0,
    dietary: "Non-Veg",
    badge: p.units_sold && Number(p.units_sold) > 5 ? "Best Seller" : "Popular",
    stock: p.inventory?.quantity_in_stock ?? 0,
    available: (p.inventory?.quantity_in_stock ?? 0) > 0,
    image: p.image_url || getOnlineAiFoodPhoto(p.name, p.category?.name),
    prepTime: "15 mins",
    calories: 450,
    description: p.description || "",
    ingredients: [],
    allergens: [],
    isRawIngredient:
      Boolean(p.is_raw_ingredient) ||
      (p.sku || "").toUpperCase().startsWith("RAW-") ||
      (p.category?.name || "").toLowerCase().includes("raw"),
  });

  const products = useMemo(() => {
    if (!rawProducts) return [];
    return rawProducts.map(formatProductItem);
  }, [rawProducts]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDietary, setSelectedDietary] = useState<string>("All");
  const [selectedStockStatus, setSelectedStockStatus] = useState<string>("All");
  const [sortBy, setSortBy] = useState<
    "featured" | "price-asc" | "price-desc" | "rating" | "orders"
  >("featured");
  const [quickViewProduct, setQuickViewProduct] = useState<ProductItem | null>(null);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);

  // Categories list dynamically derived from products
  const categories = useMemo(() => {
    const list = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
    return ["All", ...list];
  }, [products]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return products
      .filter((item) => {
        // Search filter
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = item.name.toLowerCase().includes(q);
          const matchSku = item.sku.toLowerCase().includes(q);
          const matchCat = item.category.toLowerCase().includes(q);
          const matchCuisine = item.cuisine.toLowerCase().includes(q);
          const matchIng = item.ingredients.some((i) => i.toLowerCase().includes(q));
          if (!matchName && !matchSku && !matchCat && !matchCuisine && !matchIng) return false;
        }

        // Category filter
        if (selectedCategory !== "All" && item.category !== selectedCategory) {
          return false;
        }

        // Dietary filter
        if (selectedDietary === "Veg" && item.dietary !== "Veg") return false;
        if (selectedDietary === "Non-Veg" && item.dietary !== "Non-Veg") return false;
        if (selectedDietary === "Chef's Special" && item.badge !== "Chef's Special") return false;
        if (selectedDietary === "Best Seller" && item.badge !== "Best Seller") return false;

        // Stock status filter
        if (selectedStockStatus === "in-stock" && (item.stock <= 4 || !item.available))
          return false;
        if (
          selectedStockStatus === "low-stock" &&
          (item.stock === 0 || item.stock > 4 || !item.available)
        )
          return false;
        if (selectedStockStatus === "out-of-stock" && item.stock > 0 && item.available)
          return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.price - b.price;
        if (sortBy === "price-desc") return b.price - a.price;
        if (sortBy === "rating") return b.rating - a.rating;
        if (sortBy === "orders") return b.ordersCount - a.ordersCount;
        return 0;
      });
  }, [products, searchQuery, selectedCategory, selectedDietary, selectedStockStatus, sortBy]);

  // Toggle item availability with Optimistic Update via SWR
  const handleToggleAvailable = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = products.find((p) => p.id === id);
    if (!target) return;
    const next = !target.available;
    toast.success(`${target.name} is now ${next ? "Available on POS" : "Marked as Sold Out"}`);

    mutateProducts(
      async (current) => {
        await api.updateProduct(id, { is_available: next } as any);
        return (current || []).map((p) =>
          String(p.id) === String(id)
            ? {
                ...p,
                is_available: next,
                inventory: p.inventory
                  ? {
                      ...p.inventory,
                      quantity_in_stock: next ? p.inventory.quantity_in_stock || 10 : 0,
                    }
                  : null,
              }
            : p,
        );
      },
      {
        optimisticData: (current) =>
          (current || []).map((p) =>
            String(p.id) === String(id)
              ? {
                  ...p,
                  is_available: next,
                  inventory: p.inventory
                    ? {
                        ...p.inventory,
                        quantity_in_stock: next ? p.inventory.quantity_in_stock || 10 : 0,
                      }
                    : null,
                }
              : p,
          ),
        rollbackOnError: true,
        populateCache: true,
        revalidate: false,
      },
    ).catch((err: any) => {
      toast.error(err.message || "Failed to update availability on server");
    });
  };

  // Duplicate item with Optimistic SWR insertion
  const handleDuplicate = async (product: ProductItem, e: React.MouseEvent) => {
    e.stopPropagation();
    const tempId = `temp-${Date.now()}`;
    const copyName = `${product.name} (Copy)`;
    const optimisticCopy: ApiProduct = {
      id: tempId as any,
      name: copyName,
      sku: `PRD-${Math.floor(100 + Math.random() * 900)}`,
      price: product.price,
      category: { id: 0, name: product.category },
      image_url: product.image,
      description: product.description,
      inventory: { id: 0, quantity_in_stock: product.stock, reorder_level: 5 },
      units_sold: 0,
    };
    toast.success(`Duplicated "${product.name}" successfully!`);

    mutateProducts(
      async (current) => {
        const created = await api.createProduct({
          name: copyName,
          sku: optimisticCopy.sku,
          price: product.price,
          category_name: product.category,
          stock: product.stock,
          image_url: product.image,
          description: product.description,
        });
        return [...(current || []).filter((p) => String(p.id) !== tempId), created];
      },
      {
        optimisticData: (current) => [...(current || []), optimisticCopy],
        rollbackOnError: true,
        populateCache: true,
        revalidate: true,
      },
    ).catch((err: any) => {
      toast.error(err.message || "Failed to duplicate product");
    });
  };

  // Delete item with Instant Optimistic Removal via SWR
  const handleDelete = async (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (quickViewProduct?.id === id) setQuickViewProduct(null);
    setSelectedProductIds((prev) => prev.filter((x) => x !== id));

    // Optimistically update list
    mutateProducts((current) => (current || []).filter((p) => String(p.id) !== String(id)), false);

    try {
      await api.deleteProduct(id);
      toast.success(`Removed "${name}" from catalog`);
      mutateProducts();
      mutateRecipes();
      mutateInventories();
    } catch (err: any) {
      toast.error(err.message || `Failed to delete "${name}" from database`);
      mutateProducts();
    }
  };

  // Bulk delete items with Instant Optimistic Removal via SWR
  const handleBulkDelete = async () => {
    if (selectedProductIds.length === 0) return;
    const targetIds = [...selectedProductIds];
    const count = targetIds.length;
    setSelectedProductIds([]);

    mutateProducts(
      (current) => (current || []).filter((p) => !targetIds.includes(String(p.id))),
      false
    );

    try {
      await Promise.all(targetIds.map((id) => api.deleteProduct(id).catch(() => {})));
      toast.success(`Deleted ${count} selected products`);
      mutateProducts();
      mutateRecipes();
      mutateInventories();
    } catch (err: any) {
      toast.error(err.message || "Failed to complete bulk deletion");
      mutateProducts();
    }
  };

  // Bulk toggle available/sold-out via SWR
  const handleBulkToggleAvailable = async (available: boolean) => {
    if (selectedProductIds.length === 0) return;
    const targetIds = [...selectedProductIds];
    const count = targetIds.length;
    toast.success(`Marked ${count} dishes as ${available ? "Available" : "Sold Out"}`);

    mutateProducts(
      async (current) => {
        await Promise.all(
          targetIds.map((id) =>
            api.updateProduct(id, { is_available: available } as any).catch(() => {}),
          ),
        );
        return (current || []).map((p) =>
          targetIds.includes(String(p.id))
            ? {
                ...p,
                is_available: available,
                inventory: p.inventory
                  ? {
                      ...p.inventory,
                      quantity_in_stock: available ? p.inventory.quantity_in_stock || 10 : 0,
                    }
                  : null,
              }
            : p,
        );
      },
      {
        optimisticData: (current) =>
          (current || []).map((p) =>
            targetIds.includes(String(p.id))
              ? {
                  ...p,
                  is_available: available,
                  inventory: p.inventory
                    ? {
                        ...p.inventory,
                        quantity_in_stock: available ? p.inventory.quantity_in_stock || 10 : 0,
                      }
                    : null,
                }
              : p,
          ),
        rollbackOnError: true,
        populateCache: true,
        revalidate: false,
      },
    ).catch((err: any) => {
      toast.error(err.message || "Failed to update selected products");
    });
  };

  // Export catalog
  const handleExport = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      ["SKU,Name,Category,Cuisine,Price (PKR),Stock,Rating,Available"]
        .concat(
          products.map(
            (p) =>
              `"${p.sku}","${p.name}","${p.category}","${p.cuisine}",${p.price},${p.stock},${p.rating},${p.available ? "Yes" : "No"}`,
          ),
        )
        .join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `POS_Product_Catalog_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Product catalog exported as CSV file");
  };

  // Open recipe mapping modal pre-selected for a specific product
  const handleOpenRecipeForProduct = (productId: number) => {
    setRecipeMode("existing_dish");
    setRecipeDishId(productId);
    const matched = products.find((p) => String(p.id) === String(productId));
    if (matched) {
      setRecipeDishName(matched.name);
      setRecipePrice(Number(matched.price) || 650);
      setRecipeCategory(matched.category || "Main Course");
      setRecipeCustomImage(matched.image || "");
    }
    setRecipeIngredientId("");
    setRecipeQty(1);
    setRecipeUnit("portions");
    setShowInlineAddIngredient(false);
    setIsRecipeModalOpen(true);
  };

  // Recipe Creation Handler (Simple and clean: Dish Name, Price, Category & Photo)
  const handleCreateRecipe = async (e: React.FormEvent) => {
    e.preventDefault();

    if (recipeMode === "new_dish") {
      if (!recipeDishName.trim()) {
        toast.error("Please enter a Recipe / Dish name");
        return;
      }
      if (!recipePrice || Number(recipePrice) <= 0) {
        toast.error("Please specify a valid menu price");
        return;
      }
    } else {
      if (!recipeDishId) {
        toast.error("Please select an existing menu dish");
        return;
      }
    }

    setIsSubmittingRecipe(true);

    try {
      let targetDishId: number | null = null;
      let targetDishName = recipeDishName.trim();

      // 1. If in new_dish mode, create the dish product in Supabase
      if (recipeMode === "new_dish") {
        // Resolve or create category
        let catId: number | null = null;
        const { data: catList } = await supabase.from("categories").select("id, name");
        const found = (catList || []).find(
          (c: any) => c.name.toLowerCase() === recipeCategory.toLowerCase()
        );
        if (found) {
          catId = found.id;
        } else {
          const { data: newCat } = await supabase
            .from("categories")
            .insert({ name: recipeCategory, station: "Kitchen" })
            .select("id")
            .single();
          if (newCat) catId = newCat.id;
        }

        const finalPhoto = recipeCustomImage || computedRecipeAiPhoto;

        const { data: newProd, error: prodErr } = await supabase
          .from("products")
          .insert({
            name: targetDishName,
            sku: `REC-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
            price: Number(recipePrice) || 0,
            category_id: catId,
            image_url: finalPhoto,
            is_available: true,
          })
          .select()
          .single();

        if (prodErr) throw prodErr;
        targetDishId = newProd.id;

        // Initialize inventory record for the recipe dish
        const { data: invRow } = await supabase
          .from("inventories")
          .insert({
            product_id: targetDishId,
            quantity_in_stock: 50,
            reorder_level: 10,
          })
          .select("id")
          .single();

        if (invRow) {
          // Register recipe record in recipes table
          await supabase.from("recipes").insert({
            product_id: targetDishId,
            raw_ingredient_id: invRow.id,
            quantity_used: 1,
            unit: "portions",
          });
        }
      } else {
        targetDishId = Number(recipeDishId);
        const existing = products.find((p) => String(p.id) === String(targetDishId));
        if (existing) targetDishName = existing.name;

        // Ensure inventory and recipe record exist
        const { data: existingInv } = await supabase
          .from("inventories")
          .select("id")
          .eq("product_id", targetDishId)
          .maybeSingle();

        let invId = existingInv?.id;
        if (!invId) {
          const { data: newInv } = await supabase
            .from("inventories")
            .insert({ product_id: targetDishId, quantity_in_stock: 50, reorder_level: 10 })
            .select("id")
            .single();
          invId = newInv?.id;
        }

        if (invId) {
          await supabase.from("recipes").insert({
            product_id: targetDishId,
            raw_ingredient_id: invId,
            quantity_used: 1,
            unit: "portions",
          });
        }
      }

      toast.success(`Recipe "${targetDishName}" added successfully with photo!`);

      setIsRecipeModalOpen(false);
      // Reset form fields
      setRecipeDishName("");
      setRecipePrice(650);
      setRecipeCustomImage("");
      setRecipeDishId("");
      setAiPhotoSeed(0);

      await Promise.all([mutateRecipes(), mutateInventories(), mutateProducts()]);
    } catch (err: any) {
      toast.error(err.message || "Failed to save recipe");
    } finally {
      setIsSubmittingRecipe(false);
    }
  };

  // Recipe Deletion Handler (Shared with Inventory Management)
  const handleDeleteRecipe = async (id: number) => {
    toast.success("Recipe rule deleted");
    try {
      await api.deleteRecipe(id);
      await Promise.all([mutateRecipes(), mutateInventories()]);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete recipe rule");
    }
  };

  // Quick Save Raw Ingredient inside Recipe Modal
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
      setRecipeIngredientId(saved.id);
      setShowInlineAddIngredient(false);
      setQuickIngName("");
      toast.success(`Created & selected raw ingredient: "${saved.product?.name || quickIngName}" (${saved.quantity_in_stock} in stock)!`);
    } catch (err: any) {
      toast.error(err.message || "Failed to create raw ingredient");
    } finally {
      setIsSavingQuickIng(false);
    }
  };

  // Add Raw Ingredient Modal Handler
  const handleSaveRawIngredientModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawName.trim()) {
      toast.error("Please enter raw ingredient name");
      return;
    }
    try {
      setIsSavingRaw(true);
      await api.saveInventory({
        name: rawName.trim(),
        category_name: rawStation.trim() || "Main Kitchen",
        cost_price: Number(rawCostPrice) || 0,
        quantity_in_stock: Number(rawStockQty) || 1,
        reorder_level: Number(rawReorder) || 5,
        is_raw_ingredient: true,
      });
      await Promise.all([mutateInventories(), mutateProducts()]);
      setIsAddRawModalOpen(false);
      setRawName("");
      toast.success(`Raw ingredient "${rawName}" added to database! Accessible in both Product Management and Inventory.`);
    } catch (err: any) {
      toast.error(err.message || "Failed to create raw ingredient");
    } finally {
      setIsSavingRaw(false);
    }
  };

  // Checkbox select handlers
  const toggleSelectAll = () => {
    if (selectedProductIds.length === filteredProducts.length) {
      setSelectedProductIds([]);
    } else {
      setSelectedProductIds(filteredProducts.map((p) => p.id));
    }
  };

  const toggleSelectOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div className="product-listing-master">
      {/* ================= 0. TOP TABS: ALL MENU DISHES vs RECIPE-MAPPED DEPLETION vs RAW INGREDIENTS ================= */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-2">
        <div className="inventory-tabs-nav flex items-center gap-1.5 p-1 bg-secondary/50 rounded-xl border">
          <button
            type="button"
            className={`inv-tab-btn ${activeTab === "products" ? "active" : ""}`}
            onClick={() => setActiveTab("products")}
          >
            <UtensilsCrossed size={16} />
            All Menu Dishes ({products.filter((p) => !p.isRawIngredient).length})
          </button>

          <button
            type="button"
            className={`inv-tab-btn ${activeTab === "recipes" ? "active" : ""}`}
            onClick={() => setActiveTab("recipes")}
          >
            <Utensils size={16} />
            Recipe-Mapped Depletion ({recipes.length})
          </button>

          <button
            type="button"
            className={`inv-tab-btn ${activeTab === "raw" ? "active" : ""}`}
            onClick={() => setActiveTab("raw")}
          >
            <Boxes size={16} />
            Raw Ingredients ({products.filter((p) => p.isRawIngredient).length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === "recipes" ? (
            <Button
              size="sm"
              className="bg-primary text-primary-foreground font-semibold"
              onClick={() => {
                setRecipeDishId("");
                setRecipeIngredientId("");
                setIsRecipeModalOpen(true);
              }}
            >
              <Plus size={15} className="mr-1" /> Map New Recipe
            </Button>
          ) : activeTab === "raw" ? (
            <Button
              size="sm"
              className="bg-primary text-primary-foreground font-semibold"
              onClick={() => setIsAddRawModalOpen(true)}
            >
              <Plus size={15} className="mr-1" /> Add Raw Ingredient
            </Button>
          ) : (
            <Button asChild size="sm" className="bg-primary text-primary-foreground font-semibold">
              <Link to="/product-add-edit">
                <Plus size={15} className="mr-1" /> Add Product
              </Link>
            </Button>
          )}
        </div>
      </div>

      {activeTab === "products" ? (
        <>
          {/* ================= 1. TOOLBAR, SEARCH & CATEGORY FILTERS ================= */}
          <section className="product-table-toolbar-panel">
        <div className="product-toolbar-top">
          {/* Search Input */}
          <div className="product-search-box">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search by dish name, SKU, ingredients, or cuisine..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search dishes and ingredients"
            />
            {searchQuery && (
              <button
                className="clear-search-btn"
                onClick={() => setSearchQuery("")}
                title="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div className="product-actions-group">
            <Button
              variant="outline"
              size="sm"
              className="product-header-btn product-header-export-btn"
              onClick={handleExport}
            >
              <Download size={15} />
              <span>Export CSV</span>
            </Button>

            <Button asChild size="sm" className="product-header-btn product-header-add-btn">
              <Link to="/product-add-edit">
                <Plus size={16} />
                <span>Add Product</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Filter Navigation Bar */}
        <div className="product-filter-bar">
          {/* Category Tabs */}
          <div className="category-scroll-container">
            {categories.map((cat) => (
              <button
                key={cat}
                className={`cat-pill ${selectedCategory === cat ? "active" : ""}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat === "All" ? "All Menu" : cat}
                <span className="cat-count">
                  {cat === "All"
                    ? products.length
                    : products.filter((p) => p.category === cat).length}
                </span>
              </button>
            ))}
          </div>

          {/* Secondary Filter Dropdowns */}
          <div className="secondary-filters-row">
            {/* Dietary */}
            <div className="filter-dropdown-select">
              <select
                value={selectedDietary}
                onChange={(e) => setSelectedDietary(e.target.value)}
                aria-label="Filter by dietary preferences"
              >
                <option value="All">All Dietary Types</option>
                <option value="Veg">🌱 Vegetarian</option>
                <option value="Non-Veg">🥩 Non-Vegetarian</option>
                <option value="Chef's Special">⭐ Chef's Special</option>
                <option value="Best Seller">🔥 Best Sellers</option>
              </select>
            </div>

            {/* Stock Level */}
            <div className="filter-dropdown-select">
              <select
                value={selectedStockStatus}
                onChange={(e) => setSelectedStockStatus(e.target.value)}
                aria-label="Filter by stock availability"
              >
                <option value="All">All Stock Levels</option>
                <option value="in-stock">In Stock (&gt; 4 portions)</option>
                <option value="low-stock">⚠️ Low Stock (1-4 portions)</option>
                <option value="out-of-stock">🚫 Sold Out (0 portions)</option>
              </select>
            </div>

            {/* Sort Order */}
            <div className="filter-dropdown-select sort-select">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort dishes"
              >
                <option value="featured">✨ Featured & Recommended</option>
                <option value="rating">⭐ Highest Rated</option>
                <option value="orders">🔥 Most Popular (Orders)</option>
                <option value="price-asc">💵 Price: Low to High</option>
                <option value="price-desc">💎 Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Bulk Action Bar (when checkboxes checked) */}
      {selectedProductIds.length > 0 && (
        <div className="bulk-selection-bar">
          <span className="bulk-count">
            <strong>{selectedProductIds.length}</strong> products selected
          </span>
          <div className="bulk-actions">
            <Button size="sm" variant="outline" onClick={() => handleBulkToggleAvailable(true)}>
              <Check size={14} className="mr-1" /> Mark Available
            </Button>
            <Button size="sm" variant="outline" onClick={() => handleBulkToggleAvailable(false)}>
              <X size={14} className="mr-1" /> Mark Sold Out
            </Button>
            <Button size="sm" variant="destructive" onClick={handleBulkDelete}>
              <Trash2 size={14} className="mr-1" /> Delete Selected
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedProductIds([])}>
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Results Header Info */}
      <div className="results-header-info">
        <span>
          Showing <strong>{filteredProducts.length}</strong> of <strong>{products.length}</strong>{" "}
          menu products
        </span>
        {(searchQuery ||
          selectedCategory !== "All" ||
          selectedDietary !== "All" ||
          selectedStockStatus !== "All") && (
          <button
            className="reset-filters-btn"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("All");
              setSelectedDietary("All");
              setSelectedStockStatus("All");
              setSortBy("featured");
            }}
          >
            Reset All Filters
          </button>
        )}
      </div>

      {/* ================= 2. PROFESSIONAL PRODUCT TABLE LIST WITH IMAGES ================= */}
      <section className="product-table-wrapper">
        <table className="product-admin-table">
          <thead className="bg-slate-900 text-slate-200">
            <tr>
              <th className="th-checkbox bg-slate-900 text-slate-200">
                <input
                  type="checkbox"
                  checked={
                    filteredProducts.length > 0 &&
                    selectedProductIds.length === filteredProducts.length
                  }
                  onChange={toggleSelectAll}
                  aria-label="Select all products"
                />
              </th>
              <th className="th-photo bg-slate-900 text-slate-200">Photo</th>
              <th className="th-name bg-slate-900 text-slate-200">Product Name</th>
              <th className="th-desc bg-slate-900 text-slate-200">Description</th>
              <th className="th-ingredients bg-slate-900 text-slate-200">Ingredients</th>
              <th className="th-price bg-slate-900 text-slate-200">Price (Rs.)</th>
              <th className="th-rating bg-slate-900 text-slate-200">Rating</th>
              <th className="th-cuisine bg-slate-900 text-slate-200">Cuisine</th>
              <th className="th-stock bg-slate-900 text-slate-200">Status</th>
              <th className="th-actions text-right bg-slate-900 text-slate-200">Action</th>
            </tr>
          </thead>
          <motion.tbody variants={tableContainerVariants} initial="hidden" animate="visible">
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={10} className="text-center py-14 text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Package size={38} className="text-slate-500" />
                    <p className="font-bold text-base text-slate-300">
                      No products found in database
                    </p>
                    <p className="text-sm text-slate-500">
                      Click &quot;+ Add Dish&quot; to add your first product directly into the
                      database.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              <AnimatePresence mode="popLayout" initial={false}>
                {filteredProducts.map((product) => {
                  const isSelected = selectedProductIds.includes(product.id);
                  const isLowStock = product.stock > 0 && product.stock <= 4;
                  const isOutOfStock = product.stock === 0 || !product.available;

                  return (
                    <motion.tr
                      key={product.id}
                      layout
                      variants={tableRowVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      className={`product-table-row ${isSelected ? "row-selected" : ""} ${!product.available ? "is-disabled" : ""}`}
                      onClick={() => setQuickViewProduct(product)}
                    >
                      {/* Checkbox */}
                      <td className="td-checkbox" onClick={(e) => toggleSelectOne(product.id, e)}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          aria-label={`Select ${product.name}`}
                        />
                      </td>

                      {/* Photo with hover preview */}
                      <td className="td-photo">
                        <div className="table-dish-photo-wrap">
                          <img
                            src={product.image}
                            alt={product.name}
                            className="table-dish-photo"
                            loading="lazy"
                          />
                          <span
                            className={`table-diet-badge ${product.dietary.toLowerCase()}`}
                            title={product.dietary === "Veg" ? "Vegetarian" : "Non-Vegetarian"}
                          >
                            <span className="table-diet-dot" />
                          </span>
                        </div>
                      </td>

                      {/* Product Name & SKU */}
                      <td className="td-name">
                        <div className="table-name-cell">
                          <strong className="table-dish-title" title={product.name}>
                            {product.name}
                          </strong>
                          <div className="table-meta-sub">
                            <span className="table-sku-code">{product.sku}</span>
                            {product.badge && (
                              <span
                                className={`table-promo-tag ${product.badge.toLowerCase().replace(/[^a-z]/g, "")}`}
                              >
                                {product.badge}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Description */}
                      <td className="td-desc">
                        <p className="table-desc-text" title={product.description}>
                          {product.description}
                        </p>
                      </td>

                      {/* Ingredients */}
                      <td className="td-ingredients">
                        <div className="table-ingredients-wrap">
                          {product.ingredients.slice(0, 3).map((ing) => (
                            <span key={ing} className="table-ing-chip">
                              {ing}
                            </span>
                          ))}
                          {product.ingredients.length > 3 && (
                            <span className="table-ing-chip more">
                              +{product.ingredients.length - 3}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Price (Rs.) & Units Sold / Revenue */}
                      <td className="td-price">
                        <div className="table-price-block">
                          <strong className="table-price-main">
                            Rs. {product.price.toLocaleString()}
                          </strong>
                          <span
                            className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 block mt-0.5"
                            title={`Revenue = Rs. ${product.price} × ${product.ordersCount} sold`}
                          >
                            {product.ordersCount} Sold · Rs.{" "}
                            {(product.price * product.ordersCount).toLocaleString()} Rev
                          </span>
                          {product.originalPrice && (
                            <span className="table-price-strike">
                              Rs. {product.originalPrice.toLocaleString()}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Rating */}
                      <td className="td-rating">
                        <div className="table-rating-pill">
                          <Star size={12} className="star-icon" fill="currentColor" />
                          <span className="rating-num">{product.rating.toFixed(1)}</span>
                          <span className="rating-reviews">({product.reviewsCount})</span>
                        </div>
                      </td>

                      {/* Cuisine & Category */}
                      <td className="td-cuisine">
                        <span className="table-cuisine-badge">{product.cuisine}</span>
                        <span className="table-category-label">{product.category}</span>
                      </td>

                      {/* Stock & Availability Live Switch */}
                      <td className="td-stock" onClick={(e) => e.stopPropagation()}>
                        <div className="table-stock-control">
                          <div className="stock-level-indicator">
                            <span
                              className={`stock-dot ${
                                isOutOfStock ? "empty" : isLowStock ? "low" : "good"
                              }`}
                            />
                            <span className="stock-text">
                              {product.stock === 0
                                ? "Sold Out"
                                : isLowStock
                                  ? `Low (${product.stock})`
                                  : `${product.stock} in stock`}
                            </span>
                          </div>

                          <label
                            className="live-toggle-switch"
                            title={
                              product.available
                                ? "Click to mark Sold Out"
                                : "Click to mark Available"
                            }
                          >
                            <input
                              type="checkbox"
                              checked={product.available}
                              onChange={(e) => handleToggleAvailable(product.id, e as any)}
                            />
                            <span className="toggle-slider" />
                          </label>
                        </div>
                      </td>

                      {/* Action Icons */}
                      <td className="td-actions text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="table-action-btns">
                          {!product.isRawIngredient && (
                            <button
                              className="action-icon-btn text-amber-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                              title="Map Recipe & Ingredient Depletion"
                              aria-label="Map Recipe & Ingredient Depletion"
                              onClick={() => handleOpenRecipeForProduct(Number(product.id))}
                            >
                              <Utensils size={15} />
                            </button>
                          )}

                          <button
                            className="action-icon-btn"
                            title="Quick View Details"
                            aria-label="Quick View Details"
                            onClick={() => setQuickViewProduct(product)}
                          >
                            <Eye size={15} />
                          </button>

                          <button
                            className="action-icon-btn"
                            title="Duplicate Dish"
                            aria-label="Duplicate Dish"
                            onClick={(e) => handleDuplicate(product, e)}
                          >
                            <Copy size={15} />
                          </button>

                          <Link
                            to="/offers"
                            search={{
                              dishId: Number(product.id),
                              dishName: product.name,
                              price: product.price,
                            }}
                            className="action-icon-btn text-blue-500 hover:text-blue-600"
                            title="Apply Offer / Promo Deal"
                            aria-label="Apply Offer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Tag size={15} />
                          </Link>

                          <a
                            href={`/product-add-edit?id=${product.id}`}
                            className="action-icon-btn"
                            title="Edit Dish in Form"
                            aria-label="Edit Dish in Form"
                          >
                            <Pencil size={15} />
                          </a>

                          <button
                            className="action-icon-btn danger"
                            title="Delete Dish"
                            aria-label="Delete Dish"
                            onClick={(e) => handleDelete(product.id, product.name, e)}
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
      </section>

      {/* Empty State */}
      {filteredProducts.length === 0 && (
        <div className="product-empty-state">
          <UtensilsCrossed size={48} className="empty-icon" />
          <h3>No matching products found</h3>
          <p>Try adjusting your search query, switching categories, or clearing active filters.</p>
          <Button
            variant="outline"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("All");
              setSelectedDietary("All");
              setSelectedStockStatus("All");
            }}
          >
            Reset Filters
          </Button>
        </div>
      )}
      </>
      ) : activeTab === "recipes" ? (
        /* ================= RECIPE-MAPPED DEPLETION TAB (SHARED WITH INVENTORY MANAGEMENT) ================= */
        <div className="inventory-table-card border rounded-xl overflow-hidden bg-card p-4">
          <div className="inventory-header-banner flex items-center justify-between pb-4 border-b mb-4">
            <div className="header-title-group flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Utensils size={22} />
              </div>
              <div>
                <h2 className="font-bold text-base text-foreground">Recipe-Mapped Depletion Rules</h2>
                <p className="text-xs text-muted-foreground">
                  When a POS order is paid, raw ingredients deplete automatically based on these recipes.
                  Fully shared between Product Management & Inventory.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              className="bg-primary text-primary-foreground font-semibold"
              onClick={() => {
                setRecipeMode("new_dish");
                setRecipeDishId("");
                setRecipeDishName("");
                setRecipePrice(650);
                setRecipeCustomImage("");
                setRecipeIngredientId("");
                setShowInlineAddIngredient(false);
                setIsRecipeModalOpen(true);
              }}
            >
              <Plus size={15} className="mr-1" /> Add Recipe
            </Button>
          </div>

          <div className="inventory-table-scroll overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-slate-200">
                <tr>
                  <th className="p-3 text-xs font-semibold" style={{ width: "8%" }}>Image</th>
                  <th className="p-3 text-xs font-semibold" style={{ width: "12%" }}>Recipe ID</th>
                  <th className="p-3 text-xs font-semibold" style={{ width: "22%" }}>Menu Dish (Product)</th>
                  <th className="p-3 text-xs font-semibold" style={{ width: "22%" }}>Raw Ingredient</th>
                  <th className="p-3 text-xs font-semibold" style={{ width: "14%" }}>Deduction / Port</th>
                  <th className="p-3 text-xs font-semibold" style={{ width: "12%" }}>Ingredient Stock</th>
                  <th className="p-3 text-xs font-semibold text-center" style={{ width: "10%" }}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recipes.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-foreground">
                      <Utensils size={36} className="mx-auto mb-2 text-muted-foreground/60" />
                      <p className="font-bold text-sm">No recipes mapped yet</p>
                      <small className="text-xs block mb-3">
                        Map ingredients to dishes so inventory decrements automatically when orders are placed
                      </small>
                      <Button
                        size="sm"
                        onClick={() => {
                          setRecipeMode("new_dish");
                          setRecipeDishId("");
                          setRecipeDishName("");
                          setRecipePrice(650);
                          setRecipeCustomImage("");
                          setRecipeIngredientId("");
                          setShowInlineAddIngredient(false);
                          setIsRecipeModalOpen(true);
                        }}
                      >
                        <Plus size={14} className="mr-1" /> Add First Recipe
                      </Button>
                    </td>
                  </tr>
                ) : (
                  recipes.map((r) => {
                    const ingStock = r.raw_ingredient?.quantity_in_stock ?? 0;
                    const portionsLeft = Math.floor(ingStock / (Number(r.quantity_used) || 1));
                    const dishImage =
                      r.product?.image_url || getOnlineAiFoodPhoto(r.product?.name || "Dish", r.product?.category?.name || "");

                    return (
                      <tr key={r.id} className="hover:bg-muted/40 transition">
                        <td className="p-3">
                          <div className="w-12 h-12 rounded-lg overflow-hidden border border-border shadow-sm bg-slate-900 flex-shrink-0">
                            <img
                              src={dishImage}
                              alt={r.product?.name || "Dish"}
                              className="w-full h-full object-cover"
                              onError={(e: any) => {
                                e.currentTarget.src =
                                  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop";
                              }}
                            />
                          </div>
                        </td>
                        <td className="p-3 font-mono text-xs">#REC-{r.id.toString().padStart(3, "0")}</td>
                        <td className="p-3">
                          <strong className="text-foreground block">{r.product?.name || `Product #${r.product_id}`}</strong>
                          <span className="text-xs text-muted-foreground">Rs. {Number(r.product?.price || 0).toLocaleString()}</span>
                        </td>
                        <td className="p-3">
                          <strong className="text-foreground block">
                            {r.raw_ingredient?.product?.name || `Ingredient #${r.raw_ingredient_id}`}
                          </strong>
                          <span className="text-xs text-muted-foreground">Stock ID: #{r.raw_ingredient_id}</span>
                        </td>
                        <td className="p-3">
                          <span className="px-2.5 py-1 rounded bg-secondary font-mono text-xs font-bold text-foreground">
                            {r.quantity_used} {r.unit}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">{ingStock} units</span>
                            <span className="text-xs px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 font-medium">
                              ~{portionsLeft} left
                            </span>
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            <Link
                              to="/offers"
                              search={{
                                dishId: Number(r.product_id),
                                dishName: r.product?.name || "",
                                price: Number(r.product?.price || 0),
                              }}
                              className="px-2.5 py-1 rounded text-xs font-semibold bg-blue-50 text-blue-600 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-400 dark:hover:bg-blue-900/60 inline-flex items-center gap-1 transition"
                              title="Apply Offer or Promotion on this Recipe Dish"
                            >
                              <Tag size={13} />
                              <span>Apply Offer</span>
                            </Link>
                            <button
                              type="button"
                              className="p-1.5 rounded text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                              title="Delete recipe mapping"
                              onClick={() => handleDeleteRecipe(r.id)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ================= RAW INGREDIENTS TAB (INTERNAL INVENTORY - NEVER ON POS) ================= */
        <div className="inventory-table-card border rounded-xl overflow-hidden bg-card p-4">
          <div className="inventory-header-banner flex items-center justify-between pb-4 border-b mb-4">
            <div className="header-title-group flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Boxes size={22} />
              </div>
              <div>
                <h2 className="font-bold text-base text-foreground">Raw Ingredients & Materials</h2>
                <p className="text-xs text-muted-foreground">
                  Internal kitchen supplies & raw stock items. These raw ingredients are excluded from POS menus.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              className="bg-primary text-primary-foreground font-semibold"
              onClick={() => setIsAddRawModalOpen(true)}
            >
              <Plus size={15} className="mr-1" /> Add Raw Ingredient
            </Button>
          </div>

          <div className="inventory-table-scroll overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-slate-200">
                <tr>
                  <th className="p-3 text-xs font-semibold" style={{ width: "14%" }}>SKU / Code</th>
                  <th className="p-3 text-xs font-semibold" style={{ width: "28%" }}>Ingredient Name</th>
                  <th className="p-3 text-xs font-semibold" style={{ width: "18%" }}>Kitchen Station</th>
                  <th className="p-3 text-xs font-semibold" style={{ width: "16%" }}>Physical Stock</th>
                  <th className="p-3 text-xs font-semibold" style={{ width: "14%" }}>Cost Price</th>
                  <th className="p-3 text-xs font-semibold text-center" style={{ width: "10%" }}>POS Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.filter((p) => p.isRawIngredient).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-muted-foreground">
                      <Boxes size={36} className="mx-auto mb-2 text-muted-foreground/60" />
                      <p className="font-bold text-sm">No raw ingredients recorded yet</p>
                      <small className="text-xs block mb-3">
                        Raw ingredients are shared across Product Management and Inventory, but hidden from POS cashier terminals.
                      </small>
                      <Button size="sm" onClick={() => setIsAddRawModalOpen(true)}>
                        <Plus size={14} className="mr-1" /> Add First Raw Ingredient
                      </Button>
                    </td>
                  </tr>
                ) : (
                  products
                    .filter((p) => p.isRawIngredient)
                    .map((item) => (
                      <tr key={item.id} className="hover:bg-muted/40 transition">
                        <td className="p-3 font-mono text-xs">{item.sku}</td>
                        <td className="p-3">
                          <strong className="text-foreground block">{item.name}</strong>
                          <span className="text-xs text-muted-foreground">Internal Kitchen Stock</span>
                        </td>
                        <td className="p-3">
                          <span className="text-xs font-semibold px-2 py-0.5 bg-secondary rounded text-foreground">
                            {item.category}
                          </span>
                        </td>
                        <td className="p-3">
                          <strong className="text-primary font-bold">{item.stock} Units</strong>
                        </td>
                        <td className="p-3 font-semibold">Rs. {item.price.toLocaleString()}</td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            Hidden from POS
                          </span>
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= 3. QUICK VIEW & NUTRITIONAL MODAL ================= */}
      <Dialog open={!!quickViewProduct} onOpenChange={(open) => !open && setQuickViewProduct(null)}>
        <DialogContent className="product-modal-dialog">
          {quickViewProduct && (
            <div className="product-modal-content">
              {/* Modal Hero Image */}
              <div className="modal-hero-image-wrap">
                <img
                  src={quickViewProduct.image}
                  alt={quickViewProduct.name}
                  className="modal-hero-image"
                />
                <div className="modal-image-overlay-badges">
                  <span className={`table-diet-badge ${quickViewProduct.dietary.toLowerCase()}`}>
                    <span className="table-diet-dot" />
                  </span>
                  <span className="modal-live-online-pill">
                    <span className="live-dot-pulse" /> LIVE ONLINE
                  </span>
                  {quickViewProduct.badge && (
                    <span className="table-promo-tag modal-tag">{quickViewProduct.badge}</span>
                  )}
                </div>
              </div>

              {/* Modal Body */}
              <div className="modal-details-body">
                <div className="modal-category-row">
                  <span className="modal-category-pill">{quickViewProduct.category}</span>
                  <span className="modal-cuisine-text">{quickViewProduct.cuisine} Cuisine</span>
                  <span className="modal-sku-text">{quickViewProduct.sku}</span>
                </div>

                <h2 className="modal-dish-title">{quickViewProduct.name}</h2>

                <div className="modal-price-rating-row">
                  <div className="modal-price-wrap">
                    <span className="modal-price-label">Price</span>
                    <strong className="modal-price-val">
                      Rs. {quickViewProduct.price.toLocaleString()}
                    </strong>
                    {quickViewProduct.originalPrice && (
                      <span className="modal-original-price">
                        Rs. {quickViewProduct.originalPrice.toLocaleString()}
                      </span>
                    )}
                  </div>

                  <div className="modal-rating-box">
                    <div className="table-rating-pill">
                      <Star size={13} className="star-icon" fill="currentColor" />
                      <span className="rating-num">{quickViewProduct.rating.toFixed(1)}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {quickViewProduct.reviewsCount} verified reviews
                    </span>
                  </div>
                </div>

                <p className="modal-description">{quickViewProduct.description}</p>

                {/* Nutritional Grid */}
                <div className="modal-nutrition-grid">
                  <div className="nutrition-cell">
                    <span className="nutrition-val">{quickViewProduct.calories}</span>
                    <span className="nutrition-lbl">Calories</span>
                  </div>
                  <div className="nutrition-cell">
                    <span className="nutrition-val">{quickViewProduct.prepTime}</span>
                    <span className="nutrition-lbl">Cook Time</span>
                  </div>
                  <div className="nutrition-cell">
                    <span className="nutrition-val">{quickViewProduct.stock}</span>
                    <span className="nutrition-lbl">Stock Left</span>
                  </div>
                  <div className="nutrition-cell">
                    <span className="nutrition-val">{quickViewProduct.ordersCount}</span>
                    <span className="nutrition-lbl">Total Sold</span>
                  </div>
                </div>

                {/* Ingredients Breakdown */}
                <div className="modal-section-box">
                  <h4 className="modal-section-title">Ingredients Used</h4>
                  <div className="modal-ingredients-chips">
                    {quickViewProduct.ingredients.map((ing) => (
                      <span key={ing} className="modal-ing-pill">
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Allergen Notice */}
                {quickViewProduct.allergens.length > 0 && (
                  <div className="modal-allergen-alert">
                    <AlertTriangle size={15} className="text-amber-500" />
                    <span>
                      <strong>Allergen Notice:</strong> Contains{" "}
                      {quickViewProduct.allergens.join(", ")}
                    </span>
                  </div>
                )}

                {/* Modal Footer Actions */}
                <div className="modal-actions-bar">
                  <Button
                    variant="outline"
                    className="modal-btn"
                    onClick={() => {
                      handleDuplicate(quickViewProduct, {} as any);
                      setQuickViewProduct(null);
                    }}
                  >
                    <Copy size={14} className="mr-1.5" /> Duplicate
                  </Button>

                  <Button asChild className="modal-btn primary-edit-btn">
                    <Link to="/product-add-edit">
                      <Pencil size={14} className="mr-1.5" /> Edit in Full Form
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ================= 4. ADD & MAP RECIPE MODAL (WITH AI INTERNET PHOTO & DEVICE UPLOAD) ================= */}
      <Dialog open={isRecipeModalOpen} onOpenChange={setIsRecipeModalOpen}>
        <DialogContent className="max-w-lg p-6 bg-card border rounded-2xl shadow-xl max-h-[90vh] overflow-y-auto">
          <form onSubmit={handleCreateRecipe} className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b">
              <div>
                <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                  <ChefHat className="text-primary" size={20} />
                  Add Recipe & Depletion Rule
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Save recipes with automatic AI food photos or custom computer uploads.
                </p>
              </div>
            </div>

            {/* Mode Switch: New Recipe Dish vs Map Existing */}
            <div className="flex items-center gap-2 p-1 bg-secondary/60 rounded-xl">
              <button
                type="button"
                onClick={() => setRecipeMode("new_dish")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition ${
                  recipeMode === "new_dish"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                + Create New Recipe Dish
              </button>
              <button
                type="button"
                onClick={() => setRecipeMode("existing_dish")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition ${
                  recipeMode === "existing_dish"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Link Existing Menu Dish {products.length > 0 ? `(${products.length})` : ""}
              </button>
            </div>

            <div className="space-y-3">
              {/* ================= NEW DISH SPECIFICATIONS ================= */}
              {recipeMode === "new_dish" ? (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-foreground">
                      Recipe / Dish Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Crispy Zinger Burger, Special Chicken Karahi, Dum Biryani"
                      className="w-full p-2.5 border rounded-lg bg-background text-foreground text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                      value={recipeDishName}
                      onChange={(e) => {
                        setRecipeDishName(e.target.value);
                        setAiPhotoSeed(0);
                      }}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-foreground">
                        Selling Price (Rs.) *
                      </label>
                      <input
                        type="number"
                        min="1"
                        placeholder="e.g. 650"
                        className="w-full p-2 border rounded-lg bg-background text-foreground text-sm"
                        value={recipePrice}
                        onChange={(e) => setRecipePrice(e.target.value ? Number(e.target.value) : "")}
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-foreground">
                        Category
                      </label>
                      <select
                        className="w-full p-2 border rounded-lg bg-background text-foreground text-sm"
                        value={recipeCategory}
                        onChange={(e) => setRecipeCategory(e.target.value)}
                      >
                        <option value="Main Course">Main Course</option>
                        <option value="Fast Food">Fast Food</option>
                        <option value="Pakistani">Pakistani</option>
                        <option value="Italian & Pizza">Italian & Pizza</option>
                        <option value="Chinese">Chinese</option>
                        <option value="Beverages">Beverages</option>
                        <option value="Desserts">Desserts</option>
                        <option value="Appetizers">Appetizers</option>
                        {categoriesList
                          .filter(
                            (c) =>
                              ![
                                "main course",
                                "fast food",
                                "pakistani",
                                "italian & pizza",
                                "chinese",
                                "beverages",
                                "desserts",
                                "appetizers",
                              ].includes(c.name.toLowerCase())
                          )
                          .map((c) => (
                            <option key={c.id} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  {/* ================= RECIPE IMAGE (AI INTERNET & DEVICE UPLOAD) ================= */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <Sparkles size={13} className="text-amber-500" />
                        Recipe Food Photo
                      </label>
                      <div className="flex items-center gap-2">
                        {!recipeCustomImage && (
                          <button
                            type="button"
                            onClick={handleNextAiPhoto}
                            className="text-[11px] font-bold text-primary hover:text-primary/80 flex items-center gap-1 transition cursor-pointer"
                            title="Take another AI photo matching this recipe"
                          >
                            <RefreshCw size={11} /> Refresh AI Photo
                          </button>
                        )}
                        <span className="text-[11px] text-muted-foreground">
                          {recipeCustomImage ? "Computer Device Upload" : "Live AI Internet Match"}
                        </span>
                      </div>
                    </div>

                    <div className="recipe-photo-preview-card relative group">
                      <img
                        src={activeRecipePhoto}
                        alt={recipeDishName || "Recipe Dish"}
                        className="recipe-photo-preview-img"
                        onError={(e: any) => {
                          e.currentTarget.src =
                            "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop";
                        }}
                      />

                      {/* Photo Source Badge */}
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
                        {recipeCustomImage ? (
                          <span className="recipe-photo-badge device-badge">
                            <Upload size={12} /> Computer Device Photo
                          </span>
                        ) : (
                          <span className="recipe-photo-badge ai-badge">
                            <Sparkles size={12} /> AI Internet Photo {aiPhotoSeed > 0 ? `(#${aiPhotoSeed + 1})` : ""}
                          </span>
                        )}
                      </div>

                      {/* Action buttons overlay */}
                      <div className="recipe-photo-actions-overlay z-10">
                        {!recipeCustomImage && (
                          <button
                            type="button"
                            onClick={handleNextAiPhoto}
                            className="recipe-photo-btn refresh-btn"
                            title="Take another AI photo for this recipe"
                          >
                            <RefreshCw size={13} />
                            Refresh AI Photo
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => recipeFileInputRef.current?.click()}
                          disabled={isUploadingRecipeImage}
                          className="recipe-photo-btn"
                          title="Click to select image file from computer"
                        >
                          <Camera size={13} />
                          {recipeCustomImage ? "Change Device Photo" : "Upload from Computer"}
                        </button>

                        {Boolean(recipeCustomImage) && (
                          <button
                            type="button"
                            onClick={handleResetRecipeImageToAi}
                            className="recipe-photo-btn"
                            title="Revert back to AI Internet Photo"
                          >
                            <RefreshCw size={13} />
                            Reset to AI
                          </button>
                        )}
                      </div>

                      {/* Native Hidden File Input */}
                      <input
                        type="file"
                        ref={recipeFileInputRef}
                        accept="image/*"
                        className="hidden"
                        onChange={handleRecipeDeviceFileUpload}
                      />
                    </div>
                  </div>
                </>
              ) : (
                /* ================= EXISTING DISH SELECTION ================= */
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Select Menu Dish (Product) *
                  </label>
                  <select
                    className="p-2 border rounded-lg bg-background text-foreground text-sm"
                    value={recipeDishId}
                    onChange={(e) => {
                      const idVal = e.target.value ? Number(e.target.value) : "";
                      setRecipeDishId(idVal);
                      const matched = products.find((p) => String(p.id) === String(idVal));
                      if (matched) {
                        setRecipeDishName(matched.name);
                        setRecipePrice(Number(matched.price) || 650);
                        setRecipeCustomImage(matched.image || "");
                      }
                    }}
                    required
                  >
                    <option value="">Select Menu Item...</option>
                    {products
                      .filter((p) => !p.isRawIngredient)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (Rs. {Number(p.price).toLocaleString()})
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <Button type="button" variant="outline" onClick={() => setIsRecipeModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmittingRecipe}
                className="bg-primary text-primary-foreground font-semibold"
              >
                {isSubmittingRecipe ? (
                  <>
                    <Loader2 size={14} className="mr-1.5 animate-spin" /> Saving Recipe...
                  </>
                ) : (
                  "Save Recipe"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* ================= 5. ADD RAW INGREDIENT MODAL ================= */}
      <Dialog open={isAddRawModalOpen} onOpenChange={setIsAddRawModalOpen}>
        <DialogContent className="max-w-md p-6 bg-card border rounded-2xl shadow-xl">
          <form onSubmit={handleSaveRawIngredientModal} className="space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b">
              <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Boxes size={20} />
              </div>
              <div>
                <h3 className="font-bold text-base text-foreground">Add Raw Ingredient</h3>
                <p className="text-xs text-muted-foreground">
                  Available in Product Management & Inventory (Hidden from POS)
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold block mb-1">Raw Ingredient Name</label>
                <input
                  type="text"
                  placeholder="e.g. San Marzano Tomatoes, Olive Oil, Beef Patties"
                  className="w-full text-xs p-2 rounded-md border bg-background"
                  value={rawName}
                  onChange={(e) => setRawName(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1">Kitchen Station / Cat</label>
                  <input
                    type="text"
                    placeholder="e.g. Main Kitchen, Pantry"
                    className="w-full text-xs p-2 rounded-md border bg-background"
                    value={rawStation}
                    onChange={(e) => setRawStation(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Cost Price (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full text-xs p-2 rounded-md border bg-background"
                    value={rawCostPrice}
                    onChange={(e) => setRawCostPrice(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold block mb-1">Quantity in Stock</label>
                  <input
                    type="number"
                    min="1"
                    className="w-full text-xs p-2 rounded-md border bg-background"
                    value={rawStockQty}
                    onChange={(e) => setRawStockQty(Number(e.target.value))}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold block mb-1">Reorder Level (Min)</label>
                  <input
                    type="number"
                    min="1"
                    className="w-full text-xs p-2 rounded-md border bg-background"
                    value={rawReorder}
                    onChange={(e) => setRawReorder(Number(e.target.value))}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsAddRawModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSavingRaw} className="bg-primary text-primary-foreground font-semibold">
                {isSavingRaw ? "Saving..." : "Add Raw Ingredient"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ProductListingPage;
