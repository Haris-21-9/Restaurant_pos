import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Tag,
  Loader2,
  Sparkles,
  Receipt,
  Utensils,
  Gift,
  Layers,
  Search,
  CheckCircle2,
  ChefHat,
  Percent,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { DiscountType, Promotion, CreateOfferInput, PromotionScope, ProductItem } from "../../types";
import { getOnlineAiFoodPhoto } from "@/lib/aiFoodEngine";
import "./CreateOfferModal.css";

interface CreateOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: CreateOfferInput) => Promise<void>;
  initialData?: Promotion | null;
  preselectedProductId?: number | null;
}

export const CreateOfferModal: React.FC<CreateOfferModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  preselectedProductId,
}) => {
  const [mounted, setMounted] = useState(false);
  const [productsList, setProductsList] = useState<ProductItem[]>([]);
  const [recipesList, setRecipesList] = useState<any[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);

  // Form State
  const [scope, setScope] = useState<PromotionScope>("product");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState<number>(20);
  const [minOrderAmount, setMinOrderAmount] = useState<number>(0);
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<string>("");
  const [validityHours, setValidityHours] = useState("All Day");
  const [channels, setChannels] = useState<string[]>(["dine_in", "takeaway", "delivery"]);
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0] || "");
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0] || ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Scope Specific Selections
  const [targetProductId, setTargetProductId] = useState<number | null>(null);
  const [targetDiscountPrice, setTargetDiscountPrice] = useState<number | null>(null);

  const [triggerProductId, setTriggerProductId] = useState<number | null>(null);
  const [rewardProductId, setRewardProductId] = useState<number | null>(null);
  const [rewardQuantity, setRewardQuantity] = useState<number>(1);

  const [comboProductIds, setComboProductIds] = useState<number[]>([]);
  const [bundlePrice, setBundlePrice] = useState<number>(850);

  // Dish Picker Search & Filter State
  const [dishSearch, setDishSearch] = useState("");
  const [dishTab, setDishTab] = useState<"all" | "recipes">("all");

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch real products & recipes from Supabase
  useEffect(() => {
    if (!isOpen) return;
    const loadProducts = async () => {
      setIsLoadingProducts(true);
      try {
        const { data: prodData, error: prodErr } = await supabase
          .from("products")
          .select("id, name, price, sku, category_id, description, image_url")
          .order("name", { ascending: true });

        if (prodErr) console.warn("Supabase products fetch warning:", prodErr);

        let recDataList: any[] = [];
        const { data: recData, error: recErr } = await supabase
          .from("recipes")
          .select("*, product:products(*), raw_ingredient:inventories(*, product:products(*))");

        if (!recErr && Array.isArray(recData)) {
          recDataList = recData;
        } else {
          // Resilient fallback query
          const { data: fallbackRec } = await supabase
            .from("recipes")
            .select("*, product:products(*)");
          if (Array.isArray(fallbackRec)) {
            recDataList = fallbackRec;
          }
        }

        const recipeProductIds = new Set<number>();
        setRecipesList(recDataList);
        recDataList.forEach((r: any) => {
          if (r.product_id) recipeProductIds.add(Number(r.product_id));
          if (r.product?.id) recipeProductIds.add(Number(r.product.id));
        });

        const combinedMap = new Map<number, ProductItem>();

        // 1. Add all dishes from products table (excluding internal raw ingredients)
        (prodData || []).forEach((p: any) => {
          if (!(p.sku || "").toUpperCase().startsWith("RAW-")) {
            combinedMap.set(p.id, {
              id: p.id,
              name: p.name,
              price: Number(p.price) || 0,
              sku: p.sku,
              category_id: p.category_id,
              description: p.description,
              image_url: p.image_url,
              is_recipe: recipeProductIds.has(p.id),
            });
          }
        });

        // 2. Ensure all recipes created in Product Management are included
        recDataList.forEach((r: any) => {
          if (r.product && !combinedMap.has(r.product.id)) {
            combinedMap.set(r.product.id, {
              id: r.product.id,
              name: r.product.name,
              price: Number(r.product.price) || 0,
              sku: r.product.sku,
              category_id: r.product.category_id,
              description: r.product.description,
              image_url: r.product.image_url,
              is_recipe: true,
            });
          }
        });

        const list = Array.from(combinedMap.values());
        setProductsList(list);

        // Pre-select if preselectedProductId is provided or editing
        const candidateId = preselectedProductId
          ? Number(preselectedProductId)
          : initialData?.scope === "product"
            ? Number(initialData?.trigger_product_id)
            : null;

        if (candidateId && combinedMap.has(candidateId)) {
          handleSelectTargetProduct(candidateId, list);
        } else if (!targetProductId && list.length > 0 && !initialData) {
          // Auto select first recipe if available
          const firstRecipe = list.find((p) => p.is_recipe) || list[0];
          if (firstRecipe) {
            handleSelectTargetProduct(firstRecipe.id, list);
          }
        }
      } catch (err) {
        console.error("Failed to load products/recipes:", err);
      } finally {
        setIsLoadingProducts(false);
      }
    };
    loadProducts();
  }, [isOpen, preselectedProductId]);

  // Pre-fill on open or edit
  useEffect(() => {
    if (initialData) {
      setScope(initialData.scope || "product");
      setName(initialData.name || "");
      setCode(initialData.code || "");
      setDescription(initialData.description || "");
      setDiscountType(initialData.discount_type || "PERCENTAGE");
      setDiscountValue(Number(initialData.discount_value) || 0);
      setMinOrderAmount(Number(initialData.min_order_amount) || 0);
      setMaxDiscountAmount(
        initialData.max_discount_amount != null ? String(initialData.max_discount_amount) : ""
      );
      setValidityHours(initialData.validity_hours || "All Day");
      setChannels(
        Array.isArray(initialData.applicable_channels) && initialData.applicable_channels.length > 0
          ? initialData.applicable_channels
          : ["dine_in", "takeaway", "delivery"]
      );
      if (initialData.start_date) {
        setStartDate(new Date(initialData.start_date).toISOString().split("T")[0] || "");
      }
      if (initialData.end_date) {
        setEndDate(new Date(initialData.end_date).toISOString().split("T")[0] || "");
      } else {
        setEndDate("");
      }

      setTriggerProductId(initialData.trigger_product_id || null);
      setRewardProductId(initialData.reward_product_id || null);
      setRewardQuantity(initialData.reward_quantity || 1);
      setBundlePrice(Number(initialData.bundle_price) || 850);

      // Connected promotion products
      if (initialData.promotion_products && initialData.promotion_products.length > 0) {
        if (initialData.scope === "product") {
          const tgt = initialData.promotion_products.find((pp) => pp.role === "target");
          if (tgt) {
            setTargetProductId(tgt.product_id);
            setTargetDiscountPrice(tgt.discount_price ?? null);
          }
        } else if (initialData.scope === "combo") {
          const comboIds = initialData.promotion_products.map((pp) => pp.product_id);
          setComboProductIds(comboIds);
        }
      } else if (initialData.trigger_product_id) {
        setTargetProductId(initialData.trigger_product_id);
      }
    } else if (!preselectedProductId) {
      setScope("product");
      setName("");
      setCode("");
      setDescription("");
      setDiscountType("PERCENTAGE");
      setDiscountValue(20);
      setMinOrderAmount(0);
      setMaxDiscountAmount("");
      setValidityHours("All Day");
      setChannels(["dine_in", "takeaway", "delivery"]);
      setStartDate(new Date().toISOString().split("T")[0] || "");
      setEndDate(
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0] || ""
      );
      setTargetProductId(null);
      setTargetDiscountPrice(null);
      setTriggerProductId(null);
      setRewardProductId(null);
      setRewardQuantity(1);
      setComboProductIds([]);
      setBundlePrice(850);
    }
  }, [initialData, isOpen]);

  // Auto-fill suggested name, code & discount when picking target dish
  const handleSelectTargetProduct = (prodId: number, customList?: ProductItem[]) => {
    const list = customList || productsList;
    const prod = list.find((p) => p.id === prodId);
    if (!prod) return;

    setTargetProductId(prodId);
    setTriggerProductId(prodId);

    const origPrice = Number(prod.price) || 0;
    const currentDiscountPct = discountType === "PERCENTAGE" && discountValue > 0 ? discountValue : 20;
    const discPrice = Math.max(0, Math.round(origPrice * (1 - currentDiscountPct / 100)));

    setTargetDiscountPrice(discPrice);
    setDiscountValue(currentDiscountPct);
    setDiscountType("PERCENTAGE");

    setName(`${prod.name} ${currentDiscountPct}% OFF Deal`);
    const codeBase = prod.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase();
    setCode(`${codeBase}${currentDiscountPct}`);
    setDescription(
      `Special promotional offer on fresh ${prod.name}! Regular menu price Rs. ${origPrice.toLocaleString()} discounted to Rs. ${discPrice.toLocaleString()}.`
    );
  };

  // Quick preset discount percentage handler
  const handleApplyPresetDiscount = (pct: number) => {
    setDiscountType("PERCENTAGE");
    setDiscountValue(pct);

    const prod = productsList.find((p) => p.id === targetProductId);
    if (prod) {
      const orig = Number(prod.price) || 0;
      const newPrice = Math.max(0, Math.round(orig * (1 - pct / 100)));
      setTargetDiscountPrice(newPrice);
      setName(`${prod.name} ${pct}% OFF Deal`);
      const codeBase = prod.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase();
      setCode(`${codeBase}${pct}`);
      setDescription(
        `Special ${pct}% off promotion on freshly prepared ${prod.name}! Regular price Rs. ${orig.toLocaleString()} now only Rs. ${newPrice.toLocaleString()}.`
      );
    }
  };

  // Quick preset flat cash discount handler
  const handleApplyFlatDiscount = (flatAmount: number) => {
    setDiscountType("FLAT");
    setDiscountValue(flatAmount);

    const prod = productsList.find((p) => p.id === targetProductId);
    if (prod) {
      const orig = Number(prod.price) || 0;
      const newPrice = Math.max(0, orig - flatAmount);
      setTargetDiscountPrice(newPrice);
      setName(`${prod.name} Rs. ${flatAmount} OFF Deal`);
      const codeBase = prod.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase();
      setCode(`${codeBase}${flatAmount}`);
      setDescription(
        `Flat Rs. ${flatAmount.toLocaleString()} discount on ${prod.name}! Regular price Rs. ${orig.toLocaleString()} now Rs. ${newPrice.toLocaleString()}.`
      );
    }
  };

  const handleSelectBogoTrigger = (prodId: number) => {
    setTriggerProductId(prodId);
    const trig = productsList.find((p) => p.id === prodId);
    if (!trig) return;
    if (!name || name === "") {
      setName(`${trig.name} BOGO Special`);
    }
    if (!code || code === "") {
      const codeBase = trig.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 8).toUpperCase();
      setCode(`${codeBase}FREE`);
    }
  };

  const handleSelectBogoReward = (rewardId: number) => {
    setRewardProductId(rewardId);
    const trig = productsList.find((p) => p.id === triggerProductId);
    const rew = productsList.find((p) => p.id === rewardId);
    if (trig && rew) {
      setDescription(`Order ${trig.name} (Rs. ${Number(trig.price).toLocaleString()}) and get ${rewardQuantity}x ${rew.name} Free!`);
    }
  };

  const toggleComboProduct = (id: number) => {
    setComboProductIds((prev) => {
      const next = prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id];
      const selected = productsList.filter((p) => next.includes(p.id));
      if (selected.length > 0) {
        const sumNormal = selected.reduce((acc, p) => acc + Number(p.price), 0);
        setDescription(`Bundle combo including ${selected.map((p) => p.name).join(" + ")} (Regular price: Rs. ${sumNormal.toLocaleString()}) for only Rs. ${bundlePrice.toLocaleString()}!`);
      }
      return next;
    });
  };

  const selectedTargetProd = productsList.find((p) => p.id === targetProductId);

  const comboSumPrice = useMemo(() => {
    return productsList
      .filter((p) => comboProductIds.includes(p.id))
      .reduce((acc, p) => acc + Number(p.price), 0);
  }, [productsList, comboProductIds]);

  // Filtered dishes for visual card selector
  const visibleDishes = useMemo(() => {
    return productsList.filter((p) => {
      if (dishTab === "recipes" && !p.is_recipe) return false;
      if (!dishSearch.trim()) return true;
      const q = dishSearch.toLowerCase();
      return p.name.toLowerCase().includes(q) || (p.sku || "").toLowerCase().includes(q);
    });
  }, [productsList, dishSearch, dishTab]);

  if (!isOpen || !mounted) return null;

  const handleChannelToggle = (channelKey: string) => {
    setChannels((prev) =>
      prev.includes(channelKey) ? prev.filter((c) => c !== channelKey) : [...prev, channelKey]
    );
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = e.target.value.toUpperCase().replace(/\s+/g, "");
    setCode(clean);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter an offer name.");
      return;
    }
    if (!code.trim()) {
      toast.error("Please enter a coupon code.");
      return;
    }

    if (scope === "product" && !targetProductId) {
      toast.error("Please select a menu dish for this deal.");
      return;
    }

    if (scope === "bogo" && (!triggerProductId || !rewardProductId)) {
      toast.error("Please select both a trigger dish and a free reward item.");
      return;
    }

    if (scope === "combo" && comboProductIds.length < 2) {
      toast.error("Please select at least 2 dishes for a combo meal.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateOfferInput = {
        name: name.trim(),
        code: code.trim(),
        description: description.trim(),
        scope,
        discount_type: scope === "bogo" ? "BOGO" : scope === "combo" ? "COMBO" : discountType,
        discount_value: Number(discountValue) || 0,
        min_order_amount: Number(minOrderAmount) || 0,
        max_discount_amount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
        validity_hours: validityHours.trim() || "All Day",
        applicable_channels: channels,
        start_date: startDate ? new Date(startDate).toISOString() : new Date().toISOString(),
        end_date: endDate ? new Date(endDate).toISOString() : null,
        is_active: initialData?.is_active ?? true,
        reward_quantity: rewardQuantity,
        combo_product_ids: comboProductIds,
        bundle_price: bundlePrice,
      };

      if (initialData?.id) payload.id = initialData.id;
      if (targetProductId) payload.target_product_id = targetProductId;
      if (targetDiscountPrice) payload.target_discount_price = targetDiscountPrice;
      const trigId = scope === "product" ? targetProductId : triggerProductId;
      if (trigId) payload.trigger_product_id = trigId;
      if (rewardProductId) payload.reward_product_id = rewardProductId;

      await onSubmit(payload);
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to save promotion offer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div className="offer-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="offer-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="offer-modal-header">
          <h3>
            <Tag size={18} className="text-blue-500" />
            <span>{initialData ? "Edit Promotion Offer" : "Apply Offer on Dish / Create Promotion"}</span>
          </h3>
          <button type="button" className="btn-modal-close" onClick={onClose} title="Close modal">
            <X size={16} />
          </button>
        </div>

        {/* Body & Form */}
        <form onSubmit={handleSubmit} className="offer-modal-form">
          <div className="offer-modal-body">
            {/* 1. Promotion Scope Selector */}
            <div className="scope-selector-container">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Select Promotion Type *
              </label>
              <div className="scope-selector-grid">
                {/* Scope 1: Specific Menu Dish */}
                <button
                  type="button"
                  className={`scope-btn ${scope === "product" ? "active" : ""}`}
                  onClick={() => {
                    setScope("product");
                    setDiscountType("PERCENTAGE");
                  }}
                >
                  <div className="scope-icon-wrap">
                    <Utensils size={15} />
                  </div>
                  <div>
                    <div className="scope-title">Menu Dish Discount</div>
                    <div className="scope-desc">Discounts a specific recipe or dish (e.g. Karahi 20% off)</div>
                  </div>
                </button>

                {/* Scope 2: BOGO Free Addon */}
                <button
                  type="button"
                  className={`scope-btn ${scope === "bogo" ? "active" : ""}`}
                  onClick={() => {
                    setScope("bogo");
                    setDiscountType("BOGO");
                  }}
                >
                  <div className="scope-icon-wrap">
                    <Gift size={15} />
                  </div>
                  <div>
                    <div className="scope-title">BOGO / Free Add-on</div>
                    <div className="scope-desc">Trigger dish awards free reward item</div>
                  </div>
                </button>

                {/* Scope 3: Combo Meal */}
                <button
                  type="button"
                  className={`scope-btn ${scope === "combo" ? "active" : ""}`}
                  onClick={() => {
                    setScope("combo");
                    setDiscountType("COMBO");
                  }}
                >
                  <div className="scope-icon-wrap">
                    <Layers size={15} />
                  </div>
                  <div>
                    <div className="scope-title">Combo Meal Bundle</div>
                    <div className="scope-desc">Bundle 2+ items for one unified price</div>
                  </div>
                </button>

                {/* Scope 4: Entire Bill Discount */}
                <button
                  type="button"
                  className={`scope-btn ${scope === "bill" ? "active" : ""}`}
                  onClick={() => setScope("bill")}
                >
                  <div className="scope-icon-wrap">
                    <Receipt size={15} />
                  </div>
                  <div>
                    <div className="scope-title">Entire Bill Discount</div>
                    <div className="scope-desc">Percentage or flat off total invoice</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Scope A: Visual Dish & Recipe Selector */}
            {scope === "product" && (
              <div className="product-picker-panel">
                <div className="dish-selector-header">
                  <div className="picker-panel-title">
                    <ChefHat size={15} className="text-blue-500" />
                    <span>Select Menu Dish / Recipe from Product Management *</span>
                  </div>
                  <div className="dish-filter-tabs">
                    <button
                      type="button"
                      className={`dish-tab-pill ${dishTab === "all" ? "active" : ""}`}
                      onClick={() => setDishTab("all")}
                    >
                      All Dishes ({productsList.length})
                    </button>
                    <button
                      type="button"
                      className={`dish-tab-pill ${dishTab === "recipes" ? "active" : ""}`}
                      onClick={() => setDishTab("recipes")}
                    >
                      ⭐ Recipes ({productsList.filter((p) => p.is_recipe).length})
                    </button>
                  </div>
                </div>

                {/* Search Bar for Dishes */}
                <div className="dish-search-box">
                  <Search size={14} className="text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search dish by name (e.g. Beef karahi, Burger, Biryani)..."
                    value={dishSearch}
                    onChange={(e) => setDishSearch(e.target.value)}
                    className="dish-search-input"
                  />
                  {dishSearch && (
                    <button
                      type="button"
                      onClick={() => setDishSearch("")}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Visual Dish Cards Scroll Area */}
                <div className="dish-cards-grid">
                  {visibleDishes.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      No matching dishes found in catalog. Create recipes in Product Management first.
                    </div>
                  ) : (
                    visibleDishes.map((prod) => {
                      const isSelected = targetProductId === prod.id;
                      const dishImage = prod.image_url || getOnlineAiFoodPhoto(prod.name);
                      return (
                        <div
                          key={prod.id}
                          className={`dish-select-card ${isSelected ? "selected" : ""}`}
                          onClick={() => handleSelectTargetProduct(prod.id)}
                        >
                          <div className="dish-card-img-wrap">
                            <img
                              src={dishImage}
                              alt={prod.name}
                              className="dish-card-img"
                              onError={(e: any) => {
                                e.currentTarget.src =
                                  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop";
                              }}
                            />
                            {prod.is_recipe && (
                              <span className="recipe-ribbon" title="Recipe-Mapped Depletion Dish">
                                <ChefHat size={10} /> Recipe
                              </span>
                            )}
                          </div>
                          <div className="dish-card-content">
                            <h4 className="dish-card-title">{prod.name}</h4>
                            <div className="dish-card-pricing">
                              <span className="dish-regular-price">Rs. {Number(prod.price).toLocaleString()}</span>
                              {isSelected && (
                                <span className="dish-selected-badge">
                                  <Check size={11} /> Selected
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Selected Dish Discount Controls */}
                {selectedTargetProd && (
                  <div className="discount-controls-box mt-3">
                    <label className="text-[11.5px] font-bold text-slate-700 dark:text-slate-300 block mb-1.5">
                      Choose Discount Preset or Set Custom Price for "{selectedTargetProd.name}":
                    </label>

                    {/* Quick Preset Buttons */}
                    <div className="discount-preset-pills">
                      {[10, 15, 20, 25, 30, 50].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          className={`preset-btn ${discountType === "PERCENTAGE" && discountValue === pct ? "active" : ""}`}
                          onClick={() => handleApplyPresetDiscount(pct)}
                        >
                          {pct}% OFF
                        </button>
                      ))}
                      <button
                        type="button"
                        className={`preset-btn ${discountType === "FLAT" && discountValue === 100 ? "active" : ""}`}
                        onClick={() => handleApplyFlatDiscount(100)}
                      >
                        Rs. 100 OFF
                      </button>
                    </div>

                    <div className="modal-grid-2 mt-3">
                      <div className="offer-form-field">
                        <label>Discount Type</label>
                        <select
                          className="offer-select-input"
                          value={discountType}
                          onChange={(e) => {
                            const newType = e.target.value as DiscountType;
                            setDiscountType(newType);
                            if (newType === "PERCENTAGE") {
                              const pct = 20;
                              setDiscountValue(pct);
                              const orig = Number(selectedTargetProd.price) || 0;
                              setTargetDiscountPrice(Math.round(orig * (1 - pct / 100)));
                            } else {
                              const flat = 100;
                              setDiscountValue(flat);
                              const orig = Number(selectedTargetProd.price) || 0;
                              setTargetDiscountPrice(Math.max(0, orig - flat));
                            }
                          }}
                        >
                          <option value="PERCENTAGE">Percentage (%)</option>
                          <option value="FLAT">Flat Cash (Rs.)</option>
                        </select>
                      </div>

                      <div className="offer-form-field">
                        <label>
                          {discountType === "PERCENTAGE" ? "Discount Percentage (%)" : "Flat Discount (Rs.)"}
                        </label>
                        <div className="offer-input-prefix-wrap">
                          <span className="offer-input-prefix">
                            {discountType === "PERCENTAGE" ? "%" : "Rs."}
                          </span>
                          <input
                            type="number"
                            min="1"
                            max={discountType === "PERCENTAGE" ? 100 : Number(selectedTargetProd.price)}
                            className="offer-text-input with-prefix font-bold"
                            value={discountValue}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0;
                              setDiscountValue(val);
                              const orig = Number(selectedTargetProd.price) || 0;
                              if (discountType === "PERCENTAGE") {
                                const newPrice = Math.max(0, Math.round(orig * (1 - val / 100)));
                                setTargetDiscountPrice(newPrice);
                              } else {
                                const newPrice = Math.max(0, orig - val);
                                setTargetDiscountPrice(newPrice);
                              }
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Live Pricing Summary Box */}
                    <div className="dish-pricing-summary-card">
                      <div className="dish-summary-col">
                        <span className="summary-label">Regular Menu Price</span>
                        <span className="summary-val strike">Rs. {Number(selectedTargetProd.price).toLocaleString()}</span>
                      </div>
                      <div className="dish-summary-col discount">
                        <span className="summary-label">Offer Discount</span>
                        <span className="summary-val text-amber-600">
                          {discountType === "PERCENTAGE" ? `-${discountValue}%` : `-Rs. ${discountValue}`}
                        </span>
                      </div>
                      <div className="dish-summary-col result">
                        <span className="summary-label">New Selling Price on POS</span>
                        <span className="summary-val text-emerald-600 font-extrabold text-base">
                          Rs. {(targetDiscountPrice ?? Number(selectedTargetProd.price)).toLocaleString()}
                        </span>
                      </div>
                      <div className="dish-summary-col savings">
                        <span className="summary-label">Customer Saves</span>
                        <span className="summary-badge-pill">
                          Save Rs. {Math.max(0, Number(selectedTargetProd.price) - (targetDiscountPrice ?? 0)).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Scope B: BOGO Free Addon Picker */}
            {scope === "bogo" && (
              <div className="product-picker-panel">
                <span className="picker-panel-title">
                  <Gift size={14} />
                  Configure Trigger Dish &amp; Free Reward Item
                </span>
                <div className="modal-grid-2">
                  <div className="offer-form-field">
                    <label>Trigger Dish (Customer Buys) *</label>
                    <select
                      className="offer-select-input"
                      value={triggerProductId || ""}
                      onChange={(e) => handleSelectBogoTrigger(Number(e.target.value))}
                    >
                      <option value="">-- Choose Trigger Dish --</option>
                      {productsList.map((prod) => (
                        <option key={prod.id} value={prod.id}>
                          {prod.name} (Rs. {Number(prod.price).toLocaleString()}){prod.is_recipe ? " [Recipe Dish]" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="offer-form-field">
                    <label>Reward Item (Customer Gets Free) *</label>
                    <select
                      className="offer-select-input"
                      value={rewardProductId || ""}
                      onChange={(e) => handleSelectBogoReward(Number(e.target.value))}
                    >
                      <option value="">-- Choose Free Reward Product --</option>
                      {productsList.map((prod) => (
                        <option key={prod.id} value={prod.id}>
                          {prod.name} (Value: Rs. {Number(prod.price).toLocaleString()}){prod.is_recipe ? " [Recipe Dish]" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="modal-grid-2">
                  <div className="offer-form-field">
                    <label>Free Quantity Awarded</label>
                    <input
                      type="number"
                      min="1"
                      className="offer-text-input"
                      value={rewardQuantity}
                      onChange={(e) => setRewardQuantity(parseInt(e.target.value) || 1)}
                    />
                  </div>
                  <div className="offer-form-field">
                    <label>Discount Rule</label>
                    <input
                      type="text"
                      disabled
                      value="Free (100% Off Reward Item)"
                      className="offer-text-input opacity-70 cursor-not-allowed font-semibold text-emerald-600"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Scope C: Combo Meal Picker */}
            {scope === "combo" && (
              <div className="product-picker-panel">
                <span className="picker-panel-title">
                  <Layers size={14} />
                  Select Combo Items &amp; Set Bundle Price
                </span>

                <div className="offer-form-field">
                  <label>Select Multiple Menu Dishes for this Combo *</label>
                  <div className="combo-items-list">
                    {productsList.map((prod) => {
                      const isSelected = comboProductIds.includes(prod.id);
                      return (
                        <div
                          key={prod.id}
                          className={`combo-item-row ${isSelected ? "selected" : ""}`}
                          onClick={() => toggleComboProduct(prod.id)}
                        >
                          <span className="text-xs font-semibold">
                            {prod.name} {prod.is_recipe ? "⭐" : ""}
                          </span>
                          <span className="text-xs font-mono text-slate-500">
                            {isSelected ? "✓ Included" : `Rs. ${Number(prod.price).toLocaleString()}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="modal-grid-2">
                  <div className="offer-form-field">
                    <label>Combined Regular Total</label>
                    <input
                      type="text"
                      disabled
                      value={`Rs. ${comboSumPrice.toLocaleString()}`}
                      className="offer-text-input opacity-70 cursor-not-allowed font-bold"
                    />
                  </div>

                  <div className="offer-form-field">
                    <label>Bundle Promotional Price *</label>
                    <div className="offer-input-prefix-wrap">
                      <span className="offer-input-prefix">Rs.</span>
                      <input
                        type="number"
                        min="0"
                        className="offer-text-input with-prefix font-bold text-blue-600"
                        value={bundlePrice}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setBundlePrice(val);
                          setDiscountValue(Math.max(0, comboSumPrice - val));
                        }}
                      />
                    </div>
                  </div>
                </div>

                {comboSumPrice > bundlePrice && (
                  <div className="pricing-preview-badge">
                    <CheckCircle2 size={15} />
                    <span>
                      Customer saves <strong>Rs. {(comboSumPrice - bundlePrice).toLocaleString()}</strong> by ordering this combo!
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Offer Name & Coupon Code */}
            <div className="modal-grid-2">
              <div className="offer-form-field">
                <label>Offer Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Beef karahi 20% OFF Deal"
                  className="offer-text-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="offer-form-field">
                <label>Coupon Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BEEF20"
                  className="offer-text-input font-mono font-bold"
                  value={code}
                  onChange={handleCodeChange}
                />
              </div>
            </div>

            {/* Description */}
            <div className="offer-form-field">
              <label>Description &amp; Highlights</label>
              <textarea
                placeholder="Details of discount conditions..."
                className="offer-textarea-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Entire Bill Scope Fields */}
            {scope === "bill" && (
              <div className="modal-grid-2">
                <div className="offer-form-field">
                  <label>Discount Type</label>
                  <select
                    className="offer-select-input"
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FLAT">Flat Cash (Rs.)</option>
                    <option value="FREE_DELIVERY">Free Delivery</option>
                  </select>
                </div>

                <div className="offer-form-field">
                  <label>
                    {discountType === "PERCENTAGE" ? "Percentage Value (%)" : "Flat Discount (Rs.)"}
                  </label>
                  <div className="offer-input-prefix-wrap">
                    <span className="offer-input-prefix">
                      {discountType === "PERCENTAGE" ? "%" : "Rs."}
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      className="offer-text-input with-prefix"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Min Order & Max Discount Cap */}
            <div className="modal-grid-2">
              <div className="offer-form-field">
                <label>Minimum Order Threshold (Rs.)</label>
                <div className="offer-input-prefix-wrap">
                  <span className="offer-input-prefix">Rs.</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    className="offer-text-input with-prefix"
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(parseFloat(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="offer-form-field">
                <label>Max Discount Cap (Rs.) [Optional]</label>
                <div className="offer-input-prefix-wrap">
                  <span className="offer-input-prefix">Rs.</span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="No limit"
                    className="offer-text-input with-prefix"
                    value={maxDiscountAmount}
                    onChange={(e) => setMaxDiscountAmount(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Validity Hours */}
            <div className="offer-form-field">
              <label>Validity Window / Daily Hours</label>
              <input
                type="text"
                placeholder="e.g. 3 PM - 5 PM Daily, Every Weekend, All Day"
                className="offer-text-input"
                value={validityHours}
                onChange={(e) => setValidityHours(e.target.value)}
              />
            </div>

            {/* Applicable Channels */}
            <div className="offer-form-field">
              <label>Applicable Channels *</label>
              <div className="channels-checkbox-group">
                <label className="channel-check-label">
                  <input
                    type="checkbox"
                    checked={channels.includes("dine_in")}
                    onChange={() => handleChannelToggle("dine_in")}
                  />
                  <span>Dine-In</span>
                </label>
                <label className="channel-check-label">
                  <input
                    type="checkbox"
                    checked={channels.includes("takeaway")}
                    onChange={() => handleChannelToggle("takeaway")}
                  />
                  <span>Takeaway</span>
                </label>
                <label className="channel-check-label">
                  <input
                    type="checkbox"
                    checked={channels.includes("delivery")}
                    onChange={() => handleChannelToggle("delivery")}
                  />
                  <span>Delivery</span>
                </label>
              </div>
            </div>

            {/* Date Range: Start Date & Expiry Date */}
            <div className="modal-grid-2">
              <div className="offer-form-field">
                <label>Start Date</label>
                <input
                  type="date"
                  className="offer-text-input"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="offer-form-field">
                <label>Expiry Date</label>
                <input
                  type="date"
                  className="offer-text-input"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="offer-modal-footer">
            <button
              type="button"
              className="btn-modal-cancel"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn-modal-submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Saving to Database...</span>
                </>
              ) : (
                <>
                  <Sparkles size={15} />
                  <span>{initialData ? "Update Offer" : "Save & Sync to POS"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default CreateOfferModal;
