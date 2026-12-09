"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, X, CheckCircle, Eye, Tag, Calendar, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { Promotion, OfferFilterType, CreateOfferInput, OfferStats } from "./types";
import { OffersHeader } from "./components/OffersHeader/OffersHeader";
import { OffersFilterBar } from "./components/OffersFilterBar/OffersFilterBar";
import { OffersTable } from "./components/OffersTable/OffersTable";
import { CreateOfferModal } from "./components/OfferModal/CreateOfferModal";
import { OffersEmptyState } from "./components/EmptyState/OffersEmptyState";
import "./page.css";

export default function OffersAdminPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [productsMap, setProductsMap] = useState<Record<number, any>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeFilter, setActiveFilter] = useState<OfferFilterType>("all");

  // Modal States
  const [mounted, setMounted] = useState<boolean>(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [preselectedDishId, setPreselectedDishId] = useState<number | null>(null);
  const [editingPromo, setEditingPromo] = useState<Promotion | null>(null);
  const [viewingStatsPromo, setViewingStatsPromo] = useState<Promotion | null>(null);
  const [deletingPromo, setDeletingPromo] = useState<Promotion | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);

    // Read dishId / productId from URL search parameters (e.g. from Product Management)
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const dishIdParam = params.get("dishId") || params.get("productId");
      if (dishIdParam) {
        const pId = Number(dishIdParam);
        if (pId) {
          setPreselectedDishId(pId);
          setIsCreateModalOpen(true);
        }
      }
    }
  }, []);

  // 1. Fetch live promotions & products from Supabase
  const fetchPromotions = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("promotions")
        .select("*, promotion_products(*, product:products(*))")
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("Supabase promotions fetch warning:", error);
      } else if (data) {
        setPromotions(data as Promotion[]);
      }

      // Fetch products lookup map
      const { data: prodData } = await supabase
        .from("products")
        .select("id, name, price, sku, category_id, image_url");
      if (prodData) {
        const pMap: Record<number, any> = {};
        prodData.forEach((p: any) => {
          pMap[p.id] = p;
        });
        setProductsMap(pMap);
      }
    } catch (err) {
      console.error("Error fetching promotions:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 2. Initial load + Realtime Channel Listener
  useEffect(() => {
    fetchPromotions();

    const channel = supabase
      .channel("promotions_realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "promotions" },
        (payload) => {
          fetchPromotions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchPromotions]);

  // 3. Status Toggle Handler (Live update to Supabase)
  const handleToggleStatus = async (id: string, newStatus: boolean) => {
    // Optimistic UI update
    setPromotions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, is_active: newStatus } : p))
    );

    try {
      const { error } = await supabase
        .from("promotions")
        .update({ is_active: newStatus, updated_at: new Date().toISOString() })
        .eq("id", id);

      if (error) throw error;
      toast.success(newStatus ? "Deal activated successfully" : "Deal paused");
    } catch (err: any) {
      // Revert optimistic update
      setPromotions((prev) =>
        prev.map((p) => (p.id === id ? { ...p, is_active: !newStatus } : p))
      );
      toast.error(err.message || "Failed to update deal status");
    }
  };

  // 4. Create or Edit Offer Handler
  const handleSaveOffer = async (input: CreateOfferInput) => {
    const triggerId =
      input.scope === "product"
        ? (input.target_product_id || input.trigger_product_id || null)
        : (input.trigger_product_id || null);

    const payload = {
      name: input.name,
      code: input.code,
      description: input.description,
      discount_type: input.discount_type,
      discount_value: input.discount_value,
      min_order_amount: input.min_order_amount,
      max_discount_amount: input.max_discount_amount,
      validity_hours: input.validity_hours,
      applicable_channels: input.applicable_channels,
      start_date: input.start_date,
      end_date: input.end_date,
      is_active: input.is_active ?? true,
      scope: input.scope || "product",
      trigger_product_id: triggerId,
      reward_product_id: input.reward_product_id ?? null,
      reward_quantity: input.reward_quantity ?? 1,
      bundle_price: input.bundle_price ?? null,
      updated_at: new Date().toISOString(),
    };

    let promoId = input.id;

    if (promoId) {
      // Update
      const { error } = await supabase
        .from("promotions")
        .update(payload)
        .eq("id", promoId);

      if (error) throw error;

      // Clean old promotion_products for re-linking
      await supabase.from("promotion_products").delete().eq("promotion_id", promoId);

      // Log activity
      try {
        await supabase.from("system_activity_logs").insert({
          terminal: "Administrator",
          terminal_badge: "ADMIN",
          actor: "Admin Administrator",
          page_name: "Offers & Promos",
          route: "/offers",
          category: "offers",
          action: `Admin updated promotion offer [${input.code}] "${input.name}"`,
        });
      } catch (logErr) {
        console.warn("Failed to write to system_activity_logs:", logErr);
      }

      toast.success(`Offer "${input.name}" updated successfully!`);
    } else {
      // Create new
      const { data, error } = await supabase
        .from("promotions")
        .insert([{ ...payload, redemptions_count: 0, total_discount_given: 0 }])
        .select();

      if (error) throw error;
      if (data && data.length > 0) {
        promoId = data[0].id;
      }

      // Log activity
      try {
        await supabase.from("system_activity_logs").insert({
          terminal: "Administrator",
          terminal_badge: "ADMIN",
          actor: "Admin Administrator",
          page_name: "Offers & Promos",
          route: "/offers",
          category: "offers",
          action: `Admin created offer [${input.code}] "${input.name}"`,
        });
      } catch (logErr) {
        console.warn("Failed to write to system_activity_logs:", logErr);
      }

      toast.success(`New offer [${input.code}] created and synced with POS!`);
    }

    // Link promotion_products based on scope
    if (promoId) {
      const itemsToInsert: any[] = [];
      if (input.scope === "product" && input.target_product_id) {
        itemsToInsert.push({
          promotion_id: promoId,
          product_id: input.target_product_id,
          discount_price: input.target_discount_price ?? null,
          role: "target",
          quantity: 1,
        });
      } else if (input.scope === "bogo") {
        if (input.trigger_product_id) {
          itemsToInsert.push({
            promotion_id: promoId,
            product_id: input.trigger_product_id,
            role: "trigger",
            quantity: 1,
          });
        }
        if (input.reward_product_id) {
          itemsToInsert.push({
            promotion_id: promoId,
            product_id: input.reward_product_id,
            discount_price: 0,
            role: "reward",
            quantity: input.reward_quantity || 1,
          });
        }
      } else if (input.scope === "combo" && input.combo_product_ids && input.combo_product_ids.length > 0) {
        input.combo_product_ids.forEach((pid) => {
          itemsToInsert.push({
            promotion_id: promoId,
            product_id: pid,
            role: "combo_item",
            quantity: 1,
          });
        });
      }

      if (itemsToInsert.length > 0) {
        const { error: ppError } = await supabase.from("promotion_products").insert(itemsToInsert);
        if (ppError) {
          console.warn("Error inserting promotion_products:", ppError);
        }
      }
    }

    // Refresh promotions
    await fetchPromotions();
  };

  // 5. Delete Offer Handler
  const handleDeleteOffer = async () => {
    if (!deletingPromo) return;
    setIsDeleting(true);

    try {
      const { error } = await supabase
        .from("promotions")
        .delete()
        .eq("id", deletingPromo.id);

      if (error) throw error;

      // Log deletion
      try {
        await supabase.from("system_activity_logs").insert({
          terminal: "Administrator",
          terminal_badge: "ADMIN",
          actor: "Admin Administrator",
          page_name: "Offers & Promos",
          route: "/offers",
          category: "offers",
          action: `Admin deleted promotion offer [${deletingPromo.code}]`,
        });
      } catch (logErr) {
        console.warn("Activity log insert failed:", logErr);
      }

      setPromotions((prev) => prev.filter((p) => p.id !== deletingPromo.id));
      toast.success(`Offer [${deletingPromo.code}] permanently deleted.`);
      setDeletingPromo(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete promotion.");
    } finally {
      setIsDeleting(false);
    }
  };

  // 6. CSV Export Function
  const handleExportCsv = () => {
    if (promotions.length === 0) {
      toast.info("No promotions available to export.");
      return;
    }

    const headers = [
      "Offer Name",
      "Coupon Code",
      "Type",
      "Discount Value",
      "Min Order",
      "Max Cap",
      "Validity Hours",
      "Channels",
      "Status",
      "Redemptions",
      "Total Saved",
      "Expiry Date",
    ];

    const rows = filteredPromotions.map((p) => [
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.code}"`,
      `"${p.discount_type}"`,
      p.discount_type === "PERCENTAGE" ? `"${p.discount_value}%"` : `"Rs. ${p.discount_value}"`,
      `"Rs. ${p.min_order_amount || 0}"`,
      p.max_discount_amount ? `"Rs. ${p.max_discount_amount}"` : `"Unlimited"`,
      `"${p.validity_hours || "All Day"}"`,
      `"${(p.applicable_channels || []).join(", ")}"`,
      p.is_active ? `"Active"` : `"Paused"`,
      `"${p.redemptions_count || 0}"`,
      `"Rs. ${Math.round(p.total_discount_given || 0).toLocaleString()}"`,
      `"${p.end_date ? new Date(p.end_date).toLocaleDateString() : "No Expiry"}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `promotions_export_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Promotions CSV downloaded successfully!");
  };

  // 7. Filtering & Search Logic
  const filteredPromotions = useMemo(() => {
    return promotions.filter((promo) => {
      // Search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesName = promo.name.toLowerCase().includes(query);
        const matchesCode = promo.code.toLowerCase().includes(query);
        const matchesDesc = (promo.description || "").toLowerCase().includes(query);
        const matchesHours = (promo.validity_hours || "").toLowerCase().includes(query);
        if (!matchesName && !matchesCode && !matchesDesc && !matchesHours) {
          return false;
        }
      }

      // Filter Pill
      const now = new Date();
      const isExpired = promo.end_date ? new Date(promo.end_date).getTime() < now.getTime() : false;

      if (activeFilter === "active") return promo.is_active && !isExpired;
      if (activeFilter === "percentage") return promo.discount_type === "PERCENTAGE";
      if (activeFilter === "flat") return promo.discount_type === "FLAT";
      if (activeFilter === "bogo") return promo.discount_type === "BOGO" || promo.discount_type === "COMBO";
      if (activeFilter === "expired") return isExpired;

      return true;
    });
  }, [promotions, searchQuery, activeFilter]);

  // 8. Stats & Counts
  const stats: OfferStats = useMemo(() => {
    const now = new Date();
    const activeDeals = promotions.filter(
      (p) => p.is_active && (!p.end_date || new Date(p.end_date).getTime() >= now.getTime())
    );
    const totalRedemptions = promotions.reduce((acc, p) => acc + (p.redemptions_count || 0), 0);
    const totalDiscountSaved = promotions.reduce(
      (acc, p) => acc + (Number(p.total_discount_given) || 0),
      0
    );

    return {
      activeCount: activeDeals.length,
      totalRedemptions,
      totalDiscountSaved: Math.round(totalDiscountSaved),
      totalDeals: promotions.length,
    };
  }, [promotions]);

  const counts = useMemo(() => {
    const now = new Date();
    return {
      all: promotions.length,
      active: promotions.filter(
        (p) => p.is_active && (!p.end_date || new Date(p.end_date).getTime() >= now.getTime())
      ).length,
      percentage: promotions.filter((p) => p.discount_type === "PERCENTAGE").length,
      flat: promotions.filter((p) => p.discount_type === "FLAT").length,
      bogo: promotions.filter((p) => p.discount_type === "BOGO" || p.discount_type === "COMBO").length,
      expired: promotions.filter(
        (p) => p.end_date && new Date(p.end_date).getTime() < now.getTime()
      ).length,
    };
  }, [promotions]);

  const isFiltered = searchQuery.trim().length > 0 || activeFilter !== "all";

  return (
    <div className="offers-admin-page-container">
      {/* 1. Header with Breadcrumbs, Heading & Metric Cards */}
      <OffersHeader
        stats={stats}
        onOpenCreateModal={() => {
          setEditingPromo(null);
          setIsCreateModalOpen(true);
        }}
        onExportCsv={handleExportCsv}
      />

      {/* 2. Filter Bar with Search & Quick Filter Pills */}
      <OffersFilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        counts={counts}
      />

      {/* 3. Promotions Data Table or Empty State */}
      {filteredPromotions.length > 0 ? (
        <OffersTable
          promotions={filteredPromotions}
          productsMap={productsMap}
          onToggleStatus={handleToggleStatus}
          onViewStats={(promo) => setViewingStatsPromo(promo)}
          onEdit={(promo) => {
            setEditingPromo(promo);
            setIsCreateModalOpen(true);
          }}
          onDelete={(promo) => setDeletingPromo(promo)}
        />
      ) : (
        <OffersEmptyState
          isFiltered={isFiltered}
          onClearFilters={() => {
            setSearchQuery("");
            setActiveFilter("all");
          }}
          onOpenCreateModal={() => {
            setEditingPromo(null);
            setIsCreateModalOpen(true);
          }}
        />
      )}

      {/* 4. Create / Edit Offer Modal */}
      <CreateOfferModal
        isOpen={isCreateModalOpen}
        onClose={() => {
          setIsCreateModalOpen(false);
          setEditingPromo(null);
          setPreselectedDishId(null);
        }}
        onSubmit={handleSaveOffer}
        initialData={editingPromo}
        preselectedProductId={preselectedDishId}
      />

      {/* 5. View Stats Modal */}
      {viewingStatsPromo && mounted && createPortal(
        <div
          className="stats-modal-overlay"
          onClick={() => setViewingStatsPromo(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="stats-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="stats-modal-header">
              <h3>
                <Tag size={17} className="text-blue-500 inline mr-2" />
                <span>Deal Analytics: {viewingStatsPromo.name}</span>
              </h3>
              <button
                type="button"
                className="btn-modal-close"
                onClick={() => setViewingStatsPromo(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="stats-modal-body">
              <div className="stats-summary-grid">
                <div className="stats-summary-box">
                  <span className="stat-lbl">Coupon Code</span>
                  <span className="stat-num font-mono text-blue-600 dark:text-blue-400">
                    {viewingStatsPromo.code}
                  </span>
                </div>
                <div className="stats-summary-box">
                  <span className="stat-lbl">Times Redeemed</span>
                  <span className="stat-num text-emerald-600 dark:text-emerald-400">
                    {viewingStatsPromo.redemptions_count || 0} orders
                  </span>
                </div>
                <div className="stats-summary-box">
                  <span className="stat-lbl">Total Discount Saved</span>
                  <span className="stat-num text-indigo-600 dark:text-indigo-400">
                    Rs. {Math.round(viewingStatsPromo.total_discount_given || 0).toLocaleString()}
                  </span>
                </div>
                <div className="stats-summary-box">
                  <span className="stat-lbl">Status</span>
                  <span className="stat-num text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        viewingStatsPromo.is_active ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                    />
                    {viewingStatsPromo.is_active ? "Live & Synced" : "Paused"}
                  </span>
                </div>
              </div>

              <div className="stats-detail-list">
                <div className="stats-detail-row">
                  <span className="lbl">Discount Type:</span>
                  <span className="val">{viewingStatsPromo.discount_type}</span>
                </div>
                <div className="stats-detail-row">
                  <span className="lbl">Discount Value:</span>
                  <span className="val">
                    {viewingStatsPromo.discount_type === "PERCENTAGE"
                      ? `${viewingStatsPromo.discount_value}% OFF`
                      : viewingStatsPromo.discount_type === "FLAT"
                      ? `Rs. ${Math.round(viewingStatsPromo.discount_value).toLocaleString()} OFF`
                      : "BOGO / Combo"}
                  </span>
                </div>
                <div className="stats-detail-row">
                  <span className="lbl">Minimum Order:</span>
                  <span className="val">
                    Rs. {Math.round(viewingStatsPromo.min_order_amount || 0).toLocaleString()}
                  </span>
                </div>
                <div className="stats-detail-row">
                  <span className="lbl">Maximum Discount Cap:</span>
                  <span className="val">
                    {viewingStatsPromo.max_discount_amount
                      ? `Rs. ${Math.round(viewingStatsPromo.max_discount_amount).toLocaleString()}`
                      : "Unlimited"}
                  </span>
                </div>
                <div className="stats-detail-row">
                  <span className="lbl">Validity Window:</span>
                  <span className="val">{viewingStatsPromo.validity_hours || "All Day"}</span>
                </div>
                <div className="stats-detail-row">
                  <span className="lbl">Applicable Channels:</span>
                  <span className="val">
                    {(viewingStatsPromo.applicable_channels || []).join(", ") || "All Channels"}
                  </span>
                </div>
                <div className="stats-detail-row">
                  <span className="lbl">Expiry Date:</span>
                  <span className="val">
                    {viewingStatsPromo.end_date
                      ? new Date(viewingStatsPromo.end_date).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "No Expiry"}
                  </span>
                </div>
              </div>
            </div>

            <div className="stats-modal-footer">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setViewingStatsPromo(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 6. Delete Confirmation Modal */}
      {deletingPromo && mounted && createPortal(
        <div
          className="stats-modal-overlay"
          onClick={() => setDeletingPromo(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="stats-modal-card delete-confirm-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="delete-confirm-body">
              <div className="delete-warn-icon">
                <AlertTriangle size={24} />
              </div>
              <h3 className="delete-confirm-title">Delete Promotion Offer?</h3>
              <p className="delete-confirm-msg">
                Are you sure you want to permanently remove <strong>{deletingPromo.name}</strong>{" "}
                (Coupon: <code>{deletingPromo.code}</code>)? This coupon code will be instantly
                deactivated and invalidated across all POS terminals and Delivery channels.
              </p>
            </div>
            <div className="stats-modal-footer">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setDeletingPromo(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-delete-confirm"
                onClick={handleDeleteOffer}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Yes, Delete Deal"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

