import { useState, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { api, ApiCategory, ApiCuisineStyle } from "@/lib/api";
import {
  ArrowLeft,
  UploadCloud,
  Check,
  Sparkles,
  Clock,
  Flame,
  Leaf,
  Package,
  Tag,
  Utensils,
  AlertTriangle,
  Image as ImageIcon,
  Trash2,
  Eye,
  Plus,
  X,
  Star,
  CheckCircle2,
  Loader2,
  Smartphone,
  Monitor,
  RefreshCw,
  ShoppingBag,
  Bot,
  Zap,
  Globe,
  Search,
  Link2,
  Boxes,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  getOnlineAiFoodPhoto,
  synthesizeAiDish,
  searchInternetFoodPhotos,
  InternetFoodPhotoResult,
} from "@/lib/aiFoodEngine";
import "./ProductAddEditPage.css";

// Preset sample photos from project
const presetPhotos = [
  { label: "Burrata Pizza", url: "/images/burrata_pizza.jpg", cat: "Pizza" },
  { label: "Wagyu Burger", url: "/images/burger.jpg", cat: "Burgers" },
  { label: "Street Tacos", url: "/images/tacos.jpg", cat: "Mexican" },
  { label: "Truffle Pasta", url: "/images/pasta.jpg", cat: "Pasta" },
  { label: "Indian Thali", url: "/images/indian_thali.jpg", cat: "Curries" },
  { label: "Lava Cake", url: "/images/lava_cake.jpg", cat: "Dessert" },
  { label: "Mint Mocktail", url: "/images/beverage.jpg", cat: "Beverages" },
];

export function ProductAddEditPage() {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Clean form state without mock data
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [dietary, setDietary] = useState<"Veg" | "Non-Veg">("Non-Veg");
  const [badge, setBadge] = useState<string>("");
  const [price, setPrice] = useState("");
  const [originalPrice, setOriginalPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [unitsSold, setUnitsSold] = useState("0");
  const [prepTime, setPrepTime] = useState("15 mins");
  const [calories, setCalories] = useState("");
  const [available, setAvailable] = useState(true);
  const [image, setImage] = useState("");
  const [description, setDescription] = useState("");

  // Item Type: Menu Dish (Sellable) vs Raw Ingredient (Internal Stock)
  const [itemType, setItemType] = useState<"dish" | "raw">("dish");
  const [inventoriesList, setInventoriesList] = useState<any[]>([]);
  const [recipeMappings, setRecipeMappings] = useState<
    { raw_ingredient_id: number; quantity: number; unit: string }[]
  >([]);

  // Live Categories & Cuisine Styles from Backend
  const [categoriesList, setCategoriesList] = useState<ApiCategory[]>([]);
  const [cuisineStylesList, setCuisineStylesList] = useState<ApiCuisineStyle[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedCuisineStyleId, setSelectedCuisineStyleId] = useState<number | null>(null);

  // Inline Category Addition State
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  // Inline Cuisine Style Addition State
  const [isAddingCuisineStyle, setIsAddingCuisineStyle] = useState(false);
  const [newCuisineStyleName, setNewCuisineStyleName] = useState("");
  const [isSavingCuisineStyle, setIsSavingCuisineStyle] = useState(false);

  const [editProductId, setEditProductId] = useState<string | null>(null);

  // Fetch categories and cuisine styles on mount & load product if editing
  useEffect(() => {
    let isMounted = true;
    const fetchDropdownOptions = async () => {
      try {
        const [cats, styles, invs] = await Promise.all([
          api.getCategories().catch(() => []),
          api.getCuisineStyles().catch(() => []),
          api.getInventory().catch(() => []),
        ]);
        if (!isMounted) return;
        setCategoriesList(cats || []);
        setCuisineStylesList(styles || []);
        setInventoriesList(invs || []);
      } catch (err) {
        console.error("Failed to load categories/cuisine styles:", err);
      }
    };
    fetchDropdownOptions();

    // Check if editing an existing product
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const idParam = searchParams.get("id");
      if (idParam) {
        setEditProductId(idParam);
        api
          .getProduct(idParam)
          .then((p) => {
            if (!isMounted || !p) return;
            setName(p.name || "");
            setSku(p.sku || "");
            setPrice(String(p.price || ""));
            setUnitsSold(String(p.units_sold || "0"));
            setCategory(p.category?.name || "");
            if (p.category_id) setSelectedCategoryId(p.category_id);
            setCuisine(p.cuisine_style?.name || "");
            if (p.cuisine_style_id) setSelectedCuisineStyleId(p.cuisine_style_id);
            if (p.inventory?.quantity_in_stock !== undefined) {
              setStock(String(p.inventory.quantity_in_stock));
            }
            if (p.description) setDescription(p.description);
            if (p.image_url) setImage(p.image_url);
            if (p.is_available !== undefined) setAvailable(Boolean(p.is_available));
          })
          .catch((err) => {
            console.error("Failed to load product for editing:", err);
          });
      }
    }

    return () => {
      isMounted = false;
    };
  }, []);

  // Save new category inline
  const handleSaveNewCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      toast.error("Please enter a category name");
      return;
    }
    try {
      setIsSavingCategory(true);
      const created = await api.createCategory({ name: trimmed });
      toast.success(`Category "${created.name}" created and selected!`);
      setCategoriesList((prev) => {
        if (prev.some((c) => c.id === created.id)) return prev;
        return [...prev, created];
      });
      setSelectedCategoryId(created.id);
      setCategory(created.name);
      setIsAddingCategory(false);
      setNewCategoryName("");
    } catch (err: any) {
      toast.error(err.message || "Failed to create category");
    } finally {
      setIsSavingCategory(false);
    }
  };

  // Save new cuisine style inline
  const handleSaveNewCuisineStyle = async () => {
    const trimmed = newCuisineStyleName.trim();
    if (!trimmed) {
      toast.error("Please enter a cuisine style name");
      return;
    }
    try {
      setIsSavingCuisineStyle(true);
      const created = await api.createCuisineStyle({ name: trimmed });
      toast.success(`Cuisine Style "${created.name}" created and selected!`);
      setCuisineStylesList((prev) => {
        if (prev.some((s) => s.id === created.id)) return prev;
        return [...prev, created];
      });
      setSelectedCuisineStyleId(created.id);
      setCuisine(created.name);
      setIsAddingCuisineStyle(false);
      setNewCuisineStyleName("");
    } catch (err: any) {
      toast.error(err.message || "Failed to create cuisine style");
    } finally {
      setIsSavingCuisineStyle(false);
    }
  };

  // AI Live Online Preview & Generator State
  const [photoSeed, setPhotoSeed] = useState(0);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [previewMode, setPreviewMode] = useState<"mobile" | "pos">("mobile");
  const [aiScore, setAiScore] = useState(96);
  const [aiTip, setAiTip] = useState("Dish is ready for digital POS and online customer ordering.");

  // Live Internet Photo Search Engine State
  const [internetPhotos, setInternetPhotos] = useState<InternetFoodPhotoResult[]>([]);
  const [isSearchingInternet, setIsSearchingInternet] = useState(false);
  const [customSearchQuery, setCustomSearchQuery] = useState("");
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(-1);
  const [isDirectUrlInputOpen, setIsDirectUrlInputOpen] = useState(false);

  // Real-time computed AI online photo if user hasn't uploaded custom photo
  const currentPreviewImage =
    image || getOnlineAiFoodPhoto(name || "Signature Dish", category, photoSeed);

  // Ingredients tags state
  const [ingredients, setIngredients] = useState<string[]>([]);
  const [newIngredient, setNewIngredient] = useState("");

  // Allergens checklist
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([]);

  const allAllergens = ["Dairy", "Gluten", "Eggs", "Nuts", "Fish", "Shellfish", "Soy", "Sesame"];

  const toggleAllergen = (item: string) => {
    setSelectedAllergens((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  const handleAddIngredient = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newIngredient.trim()) return;
    if (!ingredients.includes(newIngredient.trim())) {
      setIngredients([...ingredients, newIngredient.trim()]);
    }
    setNewIngredient("");
  };

  const handleRemoveIngredient = (tag: string) => {
    setIngredients(ingredients.filter((t) => t !== tag));
  };

  const handleCustomFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const objUrl = URL.createObjectURL(file);
      setImage(objUrl);
      toast.success("Custom image uploaded!");
    }
  };

  // Search Live Internet Photos (Wikipedia, TheMealDB & Culinary Web)
  const handleSearchInternet = async (queryTerm?: string) => {
    const term = (queryTerm !== undefined ? queryTerm : customSearchQuery || name).trim();
    if (!term) {
      toast.info("Please enter a dish name to look over the internet for photos");
      return;
    }

    try {
      setIsSearchingInternet(true);
      const results = await searchInternetFoodPhotos(term, category);
      setInternetPhotos(results);
      if (results.length > 0 && results[0]) {
        setImage(results[0].url);
        setActivePhotoIndex(0);
        toast.success(
          `🌐 Found ${results.length} live photos on the internet for "${term}"! Top photo selected.`,
        );
      } else {
        toast.info(`No online images found for "${term}". Keeping current photo.`);
      }
    } catch (err: any) {
      toast.error("Failed to search internet photos: " + err.message);
    } finally {
      setIsSearchingInternet(false);
    }
  };

  // AI Auto-Fill & Online Preview Generator
  const handleAiAutoFill = () => {
    if (!name.trim()) {
      toast.info("Please enter a dish name first to let AI generate online specs!");
      return;
    }
    setIsAiGenerating(true);
    const aiData = synthesizeAiDish(name, category);

    // Also look over internet in parallel for the exact dish photos
    handleSearchInternet(name);

    setTimeout(() => {
      setCategory(aiData.category);
      setCuisine(aiData.cuisine);
      // Auto-match IDs if they exist in live lists
      const matchedCat = categoriesList.find(
        (c) => c.name.toLowerCase() === aiData.category.toLowerCase(),
      );
      if (matchedCat) setSelectedCategoryId(matchedCat.id);
      const matchedStyle = cuisineStylesList.find(
        (s) => s.name.toLowerCase() === aiData.cuisine.toLowerCase(),
      );
      if (matchedStyle) setSelectedCuisineStyleId(matchedStyle.id);

      setDietary(aiData.dietary);
      if (!price) setPrice(String(aiData.price));
      if (!originalPrice) setOriginalPrice(String(aiData.originalPrice));
      if (!badge) setBadge(aiData.badge);
      setPrepTime(aiData.prepTime);
      setCalories(aiData.calories);
      setDescription(aiData.description);
      setIngredients(aiData.ingredients);
      setSelectedAllergens(aiData.allergens);
      if (!image) setImage(aiData.imageUrl);
      setAiScore(aiData.aiScore);
      setAiTip(aiData.aiTip);
      setIsAiGenerating(false);
      toast.success(`✨ AI generated live online preview & looking up photos for "${name}"!`);
    }, 450);
  };

  // AI Fresh Online Photo Switcher (Cycles internet photos or culinary gallery)
  const handleRegenerateAiPhoto = () => {
    if (internetPhotos.length > 1) {
      const nextIndex = (activePhotoIndex + 1) % internetPhotos.length;
      const nextPhoto = internetPhotos[nextIndex];
      if (nextPhoto) {
        setActivePhotoIndex(nextIndex);
        setImage(nextPhoto.url);
        toast.success(`✨ Swapped to internet photo: ${nextPhoto.title}`);
        return;
      }
    }
    if (name.trim()) {
      handleSearchInternet(name);
      return;
    }
    const nextSeed = photoSeed + 1;
    setPhotoSeed(nextSeed);
    const newPhoto = getOnlineAiFoodPhoto(name || "Dish", category, nextSeed);
    setImage(newPhoto);
    toast.success("✨ Swapped with alternative AI online culinary photo!");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter a product name");
      return;
    }
    if (!price || parseFloat(price) <= 0) {
      toast.error("Please enter a valid price");
      return;
    }

    try {
      setIsSubmitting(true);
      const isRaw = itemType === "raw";
      const finalImage = currentPreviewImage;
      const payload: any = {
        name: name.trim(),
        price: parseFloat(price),
        units_sold: parseInt(unitsSold, 10) || 0,
        category_name: category.trim() || (isRaw ? "Raw Ingredients" : "General"),
        stock: parseInt(stock, 10) || 0,
        is_raw_ingredient: isRaw,
        is_available: isRaw ? false : available,
      };
      if (isRaw && !sku.trim()) {
        payload.sku = `RAW-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      } else if (sku.trim()) {
        payload.sku = sku.trim();
      }
      if (selectedCategoryId) {
        payload.category_id = selectedCategoryId;
      }
      if (selectedCuisineStyleId) {
        payload.cuisine_style_id = selectedCuisineStyleId;
      }
      if (cuisine.trim()) {
        payload.cuisine_style_name = cuisine.trim();
      }
      if (description.trim()) payload.description = description.trim();
      if (finalImage) payload.image_url = finalImage;

      let savedProduct: any;
      if (editProductId) {
        savedProduct = await api.updateProduct(editProductId, payload);
        toast.success(`Product "${name}" updated successfully in database!`);
      } else {
        savedProduct = await api.createProduct(payload);
        toast.success(
          isRaw
            ? `Raw ingredient "${name}" saved! Tracked in Inventory & Product Management (Hidden from POS).`
            : `Product "${name}" saved! Live Online on POS and digital menus.`
        );
      }

      // If raw ingredient, ensure inventory record is updated
      if (isRaw && savedProduct?.id) {
        await api.saveInventory({
          product_id: savedProduct.id,
          quantity_in_stock: parseInt(stock, 10) || 0,
          reorder_level: 5,
        }).catch(() => {});
      }

      navigate({ to: "/product-listing" });
    } catch (err: any) {
      toast.error(err.message || "Failed to save product in database");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="product-form-master">
      {/* ================= TOP ACTION BAR & BREADCRUMB ================= */}
      <div className="product-form-header-bar">
        <div className="header-left-col">
          <Button variant="ghost" size="sm" asChild className="back-link-btn">
            <Link to="/product-listing">
              <ArrowLeft size={16} className="mr-1.5" /> Back to Products
            </Link>
          </Button>
          <div className="form-title-group">
            <h1 className="form-main-title">Add / Edit Product</h1>
            <p className="form-subtitle">
              Configure menu details, pricing, kitchen specs & visual preview
            </p>
          </div>
        </div>

        <div className="header-right-col">
          {/* Availability Toggle */}
          <div className="header-status-toggle">
            <label className="header-switch-wrap">
              <input
                type="checkbox"
                checked={available}
                onChange={(e) => {
                  setAvailable(e.target.checked);
                  toast.info(e.target.checked ? "Marked as Live on Menu" : "Marked as Sold Out");
                }}
              />
              <span className="header-switch-slider" />
            </label>
            <span className={`header-status-text ${available ? "live" : "off"}`}>
              {available ? "Live on Menu" : "Sold Out"}
            </span>
          </div>

          <Button variant="outline" asChild size="sm">
            <Link to="/product-listing">Cancel</Link>
          </Button>

          <Button
            type="button"
            size="sm"
            className="save-dish-btn"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 size={15} className="mr-1.5 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Check size={15} className="mr-1.5" /> Save Product
              </>
            )}
          </Button>
        </div>
      </div>

      {/* ================= TWO COLUMN FORM & PREVIEW LAYOUT ================= */}
      <form onSubmit={handleSubmit} className="product-form-layout">
        {/* LEFT COLUMN: EDIT FORM PANELS */}
        <div className="form-fields-column">
          {/* Panel 1: General Product Information */}
          <section className="form-panel-card">
            <div className="form-panel-head">
              <div className="panel-title-wrap">
                <Utensils size={18} className="panel-icon text-emerald-500" />
                <h3>General Information</h3>
              </div>
              <span className="panel-badge">Required</span>
            </div>

            <div className="form-panel-body">
              {/* Item Type Selector */}
              <div className="form-input-group wide mb-4">
                <label className="form-label mb-1.5">Item Classification</label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-secondary/70 rounded-xl border">
                  <button
                    type="button"
                    className={`py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${itemType === "dish" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                    onClick={() => {
                      setItemType("dish");
                      if (category === "Raw Ingredients") setCategory("Main Kitchen");
                    }}
                  >
                    <Utensils size={14} className="text-primary" />
                    Menu Dish (Sellable on POS)
                  </button>
                  <button
                    type="button"
                    className={`py-2 px-3 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${itemType === "raw" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
                    onClick={() => {
                      setItemType("raw");
                      setCategory("Raw Ingredients");
                    }}
                  >
                    <Boxes size={14} className="text-amber-500" />
                    Raw Ingredient (Internal Stock - Hidden from POS)
                  </button>
                </div>
              </div>

              {/* Product Name with AI Button */}
              <div className="form-input-group wide">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="form-label mb-0">
                    Dish Title <span className="req">*</span>
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    className="ai-autofill-btn"
                    onClick={handleAiAutoFill}
                    disabled={isAiGenerating}
                    title="Let AI generate gourmet description, tags, pricing and online photo"
                  >
                    {isAiGenerating ? (
                      <>
                        <Loader2 size={13} className="mr-1.5 animate-spin" /> Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles size={13} className="mr-1.5 text-amber-300 animate-pulse" />{" "}
                        Auto-Fill & Preview by AI
                      </>
                    )}
                  </Button>
                </div>
                <input
                  type="text"
                  className="form-text-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Italian Burrata Pizza, Wagyu Burger, Chicken Biryani..."
                  required
                />
              </div>

              {/* SKU & Category & Cuisine */}
              <div className="form-grid-3">
                <div className="form-input-group">
                  <label className="form-label">SKU / Item ID</label>
                  <input
                    type="text"
                    className="form-text-input"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="PRD-101"
                  />
                </div>

                <div className="form-input-group">
                  <label className="form-label">
                    Category <span className="req">*</span>
                  </label>
                  <select
                    className="form-select-input"
                    value={
                      isAddingCategory
                        ? "__ADD_NEW__"
                        : selectedCategoryId
                          ? String(selectedCategoryId)
                          : categoriesList.find(
                                (c) => c.name.toLowerCase() === category.toLowerCase(),
                              )?.id
                            ? String(
                                categoriesList.find(
                                  (c) => c.name.toLowerCase() === category.toLowerCase(),
                                )?.id,
                              )
                            : ""
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "__ADD_NEW__") {
                        setIsAddingCategory(true);
                        setNewCategoryName("");
                      } else {
                        setIsAddingCategory(false);
                        const numVal = val ? Number(val) : null;
                        setSelectedCategoryId(numVal);
                        const found = categoriesList.find((c) => String(c.id) === val);
                        setCategory(found ? found.name : "");
                      }
                    }}
                    required
                  >
                    <option value="">-- Select Category --</option>
                    {categoriesList.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                    <option value="__ADD_NEW__" className="font-semibold text-blue-600">
                      + Add New...
                    </option>
                  </select>

                  {/* Inline Add New Category Box */}
                  {isAddingCategory && (
                    <div className="inline-add-input-box">
                      <input
                        type="text"
                        className="inline-add-text-input"
                        placeholder="Enter new category name..."
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSaveNewCategory();
                          } else if (e.key === "Escape") {
                            setIsAddingCategory(false);
                            setNewCategoryName("");
                          }
                        }}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="inline-add-save-btn"
                        onClick={handleSaveNewCategory}
                        disabled={isSavingCategory}
                      >
                        {isSavingCategory ? (
                          <>
                            <Loader2 size={12} className="animate-spin" /> Saving...
                          </>
                        ) : (
                          "Save"
                        )}
                      </button>
                      <button
                        type="button"
                        className="inline-add-cancel-btn"
                        title="Cancel"
                        onClick={() => {
                          setIsAddingCategory(false);
                          setNewCategoryName("");
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="form-input-group">
                  <label className="form-label">Cuisine Style</label>
                  <select
                    className="form-select-input"
                    value={
                      isAddingCuisineStyle
                        ? "__ADD_NEW__"
                        : selectedCuisineStyleId
                          ? String(selectedCuisineStyleId)
                          : cuisineStylesList.find(
                                (s) => s.name.toLowerCase() === cuisine.toLowerCase(),
                              )?.id
                            ? String(
                                cuisineStylesList.find(
                                  (s) => s.name.toLowerCase() === cuisine.toLowerCase(),
                                )?.id,
                              )
                            : ""
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "__ADD_NEW__") {
                        setIsAddingCuisineStyle(true);
                        setNewCuisineStyleName("");
                      } else {
                        setIsAddingCuisineStyle(false);
                        const numVal = val ? Number(val) : null;
                        setSelectedCuisineStyleId(numVal);
                        const found = cuisineStylesList.find((s) => String(s.id) === val);
                        setCuisine(found ? found.name : "");
                      }
                    }}
                  >
                    <option value="">-- Select Cuisine Style --</option>
                    {cuisineStylesList.map((style) => (
                      <option key={style.id} value={style.id}>
                        {style.name}
                      </option>
                    ))}
                    <option value="__ADD_NEW__" className="font-semibold text-blue-600">
                      + Add New...
                    </option>
                  </select>

                  {/* Inline Add New Cuisine Style Box */}
                  {isAddingCuisineStyle && (
                    <div className="inline-add-input-box">
                      <input
                        type="text"
                        className="inline-add-text-input"
                        placeholder="Enter new cuisine style..."
                        value={newCuisineStyleName}
                        onChange={(e) => setNewCuisineStyleName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSaveNewCuisineStyle();
                          } else if (e.key === "Escape") {
                            setIsAddingCuisineStyle(false);
                            setNewCuisineStyleName("");
                          }
                        }}
                        autoFocus
                      />
                      <button
                        type="button"
                        className="inline-add-save-btn"
                        onClick={handleSaveNewCuisineStyle}
                        disabled={isSavingCuisineStyle}
                      >
                        {isSavingCuisineStyle ? (
                          <>
                            <Loader2 size={12} className="animate-spin" /> Saving...
                          </>
                        ) : (
                          "Save"
                        )}
                      </button>
                      <button
                        type="button"
                        className="inline-add-cancel-btn"
                        title="Cancel"
                        onClick={() => {
                          setIsAddingCuisineStyle(false);
                          setNewCuisineStyleName("");
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Dietary Type & Promotional Tag */}
              <div className="form-grid-2">
                <div className="form-input-group">
                  <label className="form-label">Dietary Preference</label>
                  <div className="dietary-toggle-buttons">
                    <button
                      type="button"
                      className={`diet-btn ${dietary === "Veg" ? "active-veg" : ""}`}
                      onClick={() => setDietary("Veg")}
                    >
                      <span className="diet-dot veg" />
                      🌱 Vegetarian
                    </button>
                    <button
                      type="button"
                      className={`diet-btn ${dietary === "Non-Veg" ? "active-non-veg" : ""}`}
                      onClick={() => setDietary("Non-Veg")}
                    >
                      <span className="diet-dot non-veg" />
                      🥩 Non-Vegetarian
                    </button>
                  </div>
                </div>

                <div className="form-input-group">
                  <label className="form-label">Promotional Badge</label>
                  <select
                    className="form-select-input"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                  >
                    <option value="Best Seller">🔥 Best Seller</option>
                    <option value="Chef's Special">⭐ Chef's Special</option>
                    <option value="Popular">💎 Popular Favorite</option>
                    <option value="Spicy">🌶️ Fiery Spicy</option>
                    <option value="New">✨ New Arrival</option>
                    <option value="Classic">Classic Menu</option>
                    <option value="">None</option>
                  </select>
                </div>
              </div>

              {/* Description */}
              <div className="form-input-group wide">
                <label className="form-label">Appetizing Description</label>
                <textarea
                  className="form-textarea-input"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe taste profile, preparation craft, and aroma..."
                />
              </div>
            </div>
          </section>

          {/* Panel 2: Pricing & Kitchen Inventory */}
          <section className="form-panel-card">
            <div className="form-panel-head">
              <div className="panel-title-wrap">
                <Package size={18} className="panel-icon text-sky-500" />
                <h3>Pricing & Kitchen Inventory</h3>
              </div>
            </div>

            <div className="form-panel-body">
              <div className="form-grid-4">
                <div className="form-input-group">
                  <label className="form-label">
                    Price per Unit (PKR) <span className="req">*</span>
                  </label>
                  <div className="currency-input-wrap">
                    <span className="currency-prefix">PKR</span>
                    <input
                      type="number"
                      className="form-text-input with-prefix"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="1850"
                      required
                    />
                  </div>
                </div>

                <div className="form-input-group">
                  <label className="form-label">Units Sold</label>
                  <input
                    type="number"
                    min="0"
                    className="form-text-input"
                    value={unitsSold}
                    onChange={(e) => setUnitsSold(e.target.value)}
                    placeholder="0"
                  />
                </div>

                <div className="form-input-group">
                  <label className="form-label">Stock Portions</label>
                  <input
                    type="number"
                    className="form-text-input"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="38"
                  />
                </div>

                <div className="form-input-group">
                  <label className="form-label">Prep Time</label>
                  <input
                    type="text"
                    className="form-text-input"
                    value={prepTime}
                    onChange={(e) => setPrepTime(e.target.value)}
                    placeholder="15 mins"
                  />
                </div>
              </div>

              {/* Revenue Formula Note */}
              <div className="mt-3 p-3 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/40 rounded-lg flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 font-medium">
                  <Sparkles size={14} className="text-emerald-600" />
                  <span>
                    Formula: <b>Total Revenue = Price per Unit × Units Sold</b>
                  </span>
                </div>
                <div className="text-emerald-900 dark:text-emerald-200 font-bold">
                  Revenue: PKR{" "}
                  {((parseFloat(price) || 0) * (parseInt(unitsSold, 10) || 0)).toLocaleString()}
                </div>
              </div>
            </div>
          </section>

          {/* Panel 3: Ingredients & Allergen Warnings */}
          <section className="form-panel-card">
            <div className="form-panel-head">
              <div className="panel-title-wrap">
                <Leaf size={18} className="panel-icon text-emerald-500" />
                <h3>Ingredients & Allergens</h3>
              </div>
            </div>

            <div className="form-panel-body">
              {/* Ingredients tag adder */}
              <div className="form-input-group wide">
                <label className="form-label">Ingredients Used</label>
                <div className="ingredient-tag-list">
                  {ingredients.map((ing) => (
                    <span key={ing} className="tag-chip">
                      {ing}
                      <button
                        type="button"
                        onClick={() => handleRemoveIngredient(ing)}
                        aria-label={`Remove ${ing}`}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="add-tag-input-row">
                  <input
                    type="text"
                    className="form-text-input tag-input"
                    placeholder="Add ingredient (e.g. San Marzano, Fresh Basil)..."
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
                    size="sm"
                    variant="outline"
                    onClick={() => handleAddIngredient()}
                  >
                    <Plus size={14} className="mr-1" /> Add
                  </Button>
                </div>
              </div>

              {/* Allergen Checkbox Grid */}
              <div className="form-input-group wide mt-2">
                <label className="form-label">Allergen Notice</label>
                <div className="allergens-checkbox-grid">
                  {allAllergens.map((item) => {
                    const checked = selectedAllergens.includes(item);
                    return (
                      <label
                        key={item}
                        className={`allergen-toggle-chip ${checked ? "selected" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAllergen(item)}
                        />
                        <span>{item}</span>
                        {checked && <Check size={12} className="ml-1 text-emerald-600" />}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Panel 4: Media & Live Internet Photo Search */}
          <section className="form-panel-card">
            <div className="form-panel-head">
              <div className="panel-title-wrap">
                <ImageIcon size={18} className="panel-icon text-purple-500" />
                <h3>Product Photo & AI Imagery</h3>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="ai-gen-photo-top-btn"
                  disabled={isSearchingInternet}
                  onClick={() => handleSearchInternet(customSearchQuery || name)}
                >
                  <Globe size={13} className="mr-1.5 text-blue-500 animate-pulse" /> Look over
                  Internet
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="ai-gen-photo-top-btn"
                  onClick={handleRegenerateAiPhoto}
                >
                  <Sparkles size={13} className="mr-1.5 text-indigo-500" /> Swap Next
                </Button>
              </div>
            </div>

            <div className="form-panel-body">
              {/* AI Online Photo Status Banner */}
              <div className="ai-photo-generator-box">
                <div className="ai-photo-gen-info">
                  <div className="ai-gen-icon-wrap">
                    <Globe size={18} className="text-blue-500 animate-pulse" />
                  </div>
                  <div>
                    <strong>Live Internet Image Engine</strong>
                    <p>
                      Searches Wikipedia, TheMealDB & open culinary web for real food photos in
                      real-time
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={isSearchingInternet}
                  className="ai-swap-photo-btn"
                  onClick={() => handleSearchInternet(customSearchQuery || name)}
                >
                  {isSearchingInternet ? (
                    <>
                      <Loader2 size={13} className="mr-1.5 animate-spin" /> Scanning Web...
                    </>
                  ) : (
                    <>
                      <Globe size={13} className="mr-1.5" /> Search Internet
                    </>
                  )}
                </Button>
              </div>

              {/* Dedicated Live Internet Food Search Bar */}
              <div className="internet-search-bar-wrap">
                <label className="form-label text-xs font-semibold flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Search size={13} className="text-blue-500" /> Look over internet for photos:
                  </span>
                  <button
                    type="button"
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-normal"
                    onClick={() => setIsDirectUrlInputOpen((prev) => !prev)}
                  >
                    <Link2 size={11} />{" "}
                    {isDirectUrlInputOpen ? "Hide URL paste" : "Paste web image URL"}
                  </button>
                </label>
                <div className="internet-search-input-group">
                  <div className="internet-input-with-icon">
                    <Search size={14} className="internet-input-search-icon" />
                    <input
                      type="text"
                      className="form-text-input internet-search-input"
                      value={customSearchQuery}
                      onChange={(e) => setCustomSearchQuery(e.target.value)}
                      placeholder={
                        name
                          ? `Search internet for "${name}" photos...`
                          : "Type dish name (e.g. Chicken Karahi, Biryani, Lava Cake)..."
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleSearchInternet(customSearchQuery || name);
                        }
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isSearchingInternet}
                    className="internet-search-action-btn"
                    onClick={() => handleSearchInternet(customSearchQuery || name)}
                  >
                    {isSearchingInternet ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <>
                        <Globe size={14} className="mr-1" /> Search
                      </>
                    )}
                  </Button>
                </div>

                {/* Direct Image URL input option */}
                {isDirectUrlInputOpen && (
                  <div className="direct-url-input-box mt-2 flex gap-2">
                    <input
                      type="url"
                      className="form-text-input text-xs"
                      placeholder="https://images.unsplash.com/... or any internet image URL"
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (image) toast.success("Image URL updated!");
                      }}
                    >
                      Apply
                    </Button>
                  </div>
                )}
              </div>

              {/* Searching State Banner */}
              {isSearchingInternet && (
                <div className="internet-searching-card">
                  <Loader2 size={20} className="animate-spin text-blue-500 flex-shrink-0" />
                  <div className="internet-searching-text">
                    <span className="font-semibold text-xs">
                      Looking over the internet for "{customSearchQuery || name || "dish"}"...
                    </span>
                    <span className="text-[11px] text-muted-foreground block">
                      Connecting to Wikipedia culinary archives & TheMealDB global recipe database
                    </span>
                  </div>
                </div>
              )}

              {/* Internet Photos Found Gallery (1-Click Selection) */}
              {internetPhotos.length > 0 && (
                <div className="internet-photos-tray">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <span className="live-online-dot-pulse" />
                      <span className="text-xs font-bold text-foreground">
                        🌐 Internet Photos Found ({internetPhotos.length})
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      Click any photo to select
                    </span>
                  </div>
                  <div className="internet-photos-grid">
                    {internetPhotos.map((item, idx) => {
                      const isSelected = image === item.url;
                      return (
                        <div
                          key={`${item.url}-${idx}`}
                          className={`internet-photo-card ${isSelected ? "selected" : ""}`}
                          onClick={() => {
                            setImage(item.url);
                            setActivePhotoIndex(idx);
                            toast.success(`✨ Photo selected: ${item.title}`);
                          }}
                        >
                          <div className="internet-photo-card-img-wrap">
                            <img src={item.url} alt={item.title} loading="lazy" />
                            {isSelected && (
                              <div className="internet-photo-selected-badge">
                                <Check size={11} className="mr-0.5" /> Applied
                              </div>
                            )}
                            <span className="internet-photo-source-tag">{item.source}</span>
                          </div>
                          <span className="internet-photo-card-title" title={item.title}>
                            {item.title}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Drop / Upload zone */}
              <label className="custom-photo-dropzone">
                <UploadCloud size={30} className="dropzone-icon" />
                <span className="dropzone-title">
                  Drop your custom image here, or click to browse
                </span>
                <span className="dropzone-sub">
                  Upload file or pick live photo from internet above
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCustomFileUpload}
                  aria-label="Upload custom food photo"
                />
              </label>

              {/* Quick Preset Selector */}
              <div className="preset-gallery-wrap">
                <span className="preset-gallery-label">
                  Or choose from restaurant culinary library:
                </span>
                <div className="preset-cards-row">
                  {presetPhotos.map((item) => {
                    const isCurrent = image === item.url;
                    return (
                      <div
                        key={item.label}
                        className={`preset-thumb-card ${isCurrent ? "active" : ""}`}
                        onClick={() => {
                          setImage(item.url);
                          toast.success(`Photo set to ${item.label}`);
                        }}
                      >
                        <img src={item.url} alt={item.label} />
                        <span className="preset-name">{item.label}</span>
                        {isCurrent && <Check size={12} className="preset-check-icon" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: LIVE INTERACTIVE PREVIEW ONLINE BY AI */}
        <div className="form-preview-column">
          <div className="preview-sticky-card">
            {/* Header with live online badge */}
            <div className="preview-header">
              <div className="flex items-center gap-2">
                <span className="live-online-dot-pulse" />
                <h4>Live Online Preview</h4>
              </div>
              <div className="preview-mode-switch-group">
                <button
                  type="button"
                  className={`preview-tab-btn ${previewMode === "mobile" ? "active" : ""}`}
                  onClick={() => setPreviewMode("mobile")}
                  title="Mobile Customer App View"
                >
                  <Smartphone size={13} className="mr-1" /> Customer App
                </button>
                <button
                  type="button"
                  className={`preview-tab-btn ${previewMode === "pos" ? "active" : ""}`}
                  onClick={() => setPreviewMode("pos")}
                  title="POS Terminal Card View"
                >
                  <Monitor size={13} className="mr-1" /> POS Card
                </button>
              </div>
            </div>

            {/* AI Optimization Status Banner */}
            <div className="ai-preview-status-banner">
              <div className="ai-status-left">
                <div className="ai-score-badge">
                  <Sparkles size={13} className="text-amber-400" />
                  <span>
                    AI Score: <strong>{aiScore}%</strong>
                  </span>
                </div>
                <span className="ai-online-indicator">
                  <span className="ai-online-dot" /> ONLINE LIVE
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="ai-refresh-photo-btn"
                onClick={handleRegenerateAiPhoto}
                title="Generate another online AI photo"
              >
                <RefreshCw size={12} className="mr-1" /> AI Photo
              </Button>
            </div>

            {/* Simulated Product Card / List Preview */}
            <div
              className={`simulated-preview-box ${previewMode === "mobile" ? "mobile-styled" : "pos-styled"}`}
            >
              {/* Hero Photo with Badges */}
              <div className="preview-image-wrap">
                <img
                  src={currentPreviewImage}
                  alt={name || "Dish Preview"}
                  onError={(e: any) => {
                    e.currentTarget.src =
                      "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop";
                  }}
                />
                <div className="preview-badges-overlay">
                  <span className={`table-diet-badge ${dietary.toLowerCase()}`}>
                    <span className="table-diet-dot" />
                  </span>
                  {badge && <span className="preview-promo-badge">{badge}</span>}
                </div>

                <div className="preview-online-tag-row">
                  <span className="preview-online-pill">
                    <Globe size={11} className="mr-1" /> Online Store Active
                  </span>
                  <span className="preview-stock-pill">
                    {Number(stock) > 0 ? `${stock} available` : "Sold Out"}
                  </span>
                </div>
              </div>

              {/* Details Body */}
              <div className="preview-content-body">
                <div className="preview-cat-row">
                  <span className="preview-cuisine">{cuisine || "Global"}</span>
                  <span className="preview-dot">•</span>
                  <span className="preview-sku">{sku || "PRD-AUTO"}</span>
                  <span className="preview-time">
                    <Clock size={11} className="mr-1" />
                    {prepTime || "15 mins"}
                  </span>
                </div>

                <h3 className="preview-dish-title">{name || "Untitled Gourmet Dish"}</h3>
                <p className="preview-desc-text">
                  {description ||
                    "Artisanal culinary preparation with rich seasonings, delicate aromas, and fresh kitchen ingredients."}
                </p>

                {/* Key Ingredients */}
                <div className="preview-tags-row">
                  {ingredients.slice(0, 4).map((ing) => (
                    <span key={ing} className="preview-tag-pill">
                      {ing}
                    </span>
                  ))}
                  {ingredients.length > 4 && (
                    <span className="preview-tag-pill more">+{ingredients.length - 4}</span>
                  )}
                </div>

                {/* Price & Rating Row */}
                <div className="preview-price-row">
                  <div className="preview-price-block">
                    <strong className="preview-price-val">
                      PKR {Number(price || 1200).toLocaleString()}
                    </strong>
                    {originalPrice && Number(originalPrice) > Number(price) && (
                      <span className="preview-price-strike">
                        PKR {Number(originalPrice).toLocaleString()}
                      </span>
                    )}
                  </div>

                  <div className="preview-rating-pill">
                    <Star size={11} className="star-icon" fill="currentColor" />
                    <span>4.9</span>
                    <small>(128+ Orders)</small>
                  </div>
                </div>

                {/* Interactive Simulated Online Customer Order Button */}
                <button
                  type="button"
                  className="simulated-order-btn"
                  onClick={() =>
                    toast.success(
                      `Simulated Customer Order: Added 1x "${name || "Dish"}" to online basket! 🛒`,
                    )
                  }
                >
                  <ShoppingBag size={14} className="mr-1.5" /> + Add to Online Order
                </button>

                {/* Simulated Customer Social Proof */}
                <div className="simulated-review-snippet">
                  <div className="review-snippet-header">
                    <div className="review-stars">★★★★★</div>
                    <span className="review-verified">Verified Guest</span>
                  </div>
                  <p>
                    &quot;Super fresh and bursting with flavor. Definitely ordering again!&quot;
                  </p>
                </div>
              </div>
            </div>

            {/* AI Assistant Guidance Card */}
            <div className="ai-tip-card">
              <div className="ai-tip-header">
                <Bot size={15} className="text-indigo-500" />
                <span className="font-semibold text-xs text-indigo-700 dark:text-indigo-300">
                  AI Culinary Insight
                </span>
              </div>
              <p className="ai-tip-text">{aiTip}</p>
            </div>

            {/* Quick summary specs box */}
            <div className="preview-specs-box">
              <div className="spec-row">
                <span>Category</span>
                <strong>{category || "General"}</strong>
              </div>
              <div className="spec-row">
                <span>Dietary</span>
                <strong>{dietary === "Veg" ? "Vegetarian" : "Non-Vegetarian"}</strong>
              </div>
              <div className="spec-row">
                <span>Estimated Calories</span>
                <strong>{calories || "580 kcal"}</strong>
              </div>
              <div className="spec-row">
                <span>Allergens</span>
                <strong>
                  {selectedAllergens.length > 0 ? selectedAllergens.join(", ") : "None Reported"}
                </strong>
              </div>
            </div>

            {/* Bottom Form Action Buttons */}
            <div className="preview-actions-bottom">
              <Button
                type="button"
                className="w-full save-btn-main"
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="mr-1.5 animate-spin" /> Saving Dish...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} className="mr-1.5" /> Save Product & Publish Online
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}

export default ProductAddEditPage;
