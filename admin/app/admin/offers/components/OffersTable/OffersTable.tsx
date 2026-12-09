import React, { useState } from "react";
import { Copy, Check, Eye, Pencil, Trash2, Clock, AlertTriangle, AlertCircle, Utensils, Gift, Layers, Receipt, ChefHat } from "lucide-react";
import { toast } from "sonner";
import { Promotion } from "../../types";
import { getOnlineAiFoodPhoto } from "@/lib/aiFoodEngine";
import "./OffersTable.css";

interface OffersTableProps {
  promotions: Promotion[];
  productsMap?: Record<number, any>;
  onToggleStatus: (id: string, newStatus: boolean) => Promise<void>;
  onViewStats: (promotion: Promotion) => void;
  onEdit: (promotion: Promotion) => void;
  onDelete: (promotion: Promotion) => void;
}

export const OffersTable: React.FC<OffersTableProps> = ({
  promotions,
  productsMap = {},
  onToggleStatus,
  onViewStats,
  onEdit,
  onDelete,
}) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(`Coupon code "${code}" copied to clipboard!`);
    setTimeout(() => {
      setCopiedCode((prev) => (prev === code ? null : prev));
    }, 2000);
  };

  const formatExpiry = (dateStr: string | null) => {
    if (!dateStr) return { text: "No Expiry", status: "normal" as const };
    const date = new Date(dateStr);
    const now = new Date();
    const diffHours = (date.getTime() - now.getTime()) / (1000 * 60 * 60);

    const formatted = date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    if (diffHours <= 0) {
      return { text: formatted, status: "expired" as const };
    }
    if (diffHours <= 48) {
      return { text: formatted, status: "expiring-soon" as const };
    }
    return { text: formatted, status: "normal" as const };
  };

  const renderConnectedProductInfo = (promo: Promotion) => {
    const products = promo.promotion_products || [];

    if (promo.scope === "product") {
      const target =
        products.find((p) => p.role === "target") ||
        products.find((p) => p.product_id === promo.trigger_product_id);

      const prod = target?.product || (promo.trigger_product_id ? productsMap[promo.trigger_product_id] : null);

      if (prod) {
        const orig = Number(prod.price) || 0;
        const disc = Number(target?.discount_price ?? (orig * (1 - promo.discount_value / 100)));
        const img = prod.image_url || getOnlineAiFoodPhoto(prod.name);

        return (
          <div className="table-dish-preview-cell">
            <div className="table-dish-thumbnail-wrap">
              <img
                src={img}
                alt={prod.name}
                className="table-dish-thumbnail"
                onError={(e: any) => {
                  e.currentTarget.src =
                    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop";
                }}
              />
            </div>
            <div className="table-dish-info">
              <span className="table-dish-name">{prod.name}</span>
              <div className="table-dish-prices">
                <span className="table-dish-orig strike">Rs. {orig.toLocaleString()}</span>
                <span className="table-dish-disc">Rs. {Math.round(disc).toLocaleString()}</span>
              </div>
            </div>
          </div>
        );
      }
      return (
        <div className="connected-dish-badge">
          <Utensils size={11} className="shrink-0 text-emerald-600" />
          <span>Product Special ({promo.discount_value}% OFF)</span>
        </div>
      );
    }

    if (promo.scope === "bogo") {
      const trigger =
        products.find((p) => p.role === "trigger") ||
        products.find((p) => p.product_id === promo.trigger_product_id);
      const reward =
        products.find((p) => p.role === "reward") ||
        products.find((p) => p.product_id === promo.reward_product_id);

      if (trigger?.product && reward?.product) {
        return (
          <div className="connected-dish-badge" title={`Buy ${trigger.product.name}, get ${reward.quantity || promo.reward_quantity || 1}x ${reward.product.name} free`}>
            <Gift size={11} className="shrink-0 text-amber-500" />
            <span>
              Buy {trigger.product.name} &rarr; Free {reward.quantity || promo.reward_quantity || 1}x {reward.product.name}
            </span>
          </div>
        );
      }
      return (
        <div className="connected-dish-badge">
          <Gift size={11} className="shrink-0 text-amber-500" />
          <span>BOGO / Free Add-on Deal</span>
        </div>
      );
    }

    if (promo.scope === "combo") {
      const comboItems = products.filter((p) => p.role === "combo_item");
      if (comboItems.length > 0) {
        const names = comboItems.map((ci) => ci.product?.name).filter(Boolean).join(" + ");
        return (
          <div className="connected-dish-badge" title={names}>
            <Layers size={11} className="shrink-0 text-indigo-500" />
            <span>Combo: {names}</span>
          </div>
        );
      }
      return (
        <div className="connected-dish-badge">
          <Layers size={11} className="shrink-0 text-indigo-500" />
          <span>Combo Meal Bundle</span>
        </div>
      );
    }

    return (
      <div className="connected-dish-badge text-slate-500 bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700">
        <Receipt size={11} className="shrink-0" />
        <span>Entire Bill ({promo.discount_value}% off)</span>
      </div>
    );
  };

  const renderValueBadge = (promo: Promotion) => {
    let label = "";
    if (promo.scope === "combo" && promo.bundle_price) {
      label = `Bundle Rs. ${Math.round(promo.bundle_price).toLocaleString()}`;
    } else if (promo.discount_type === "PERCENTAGE") {
      label = `${promo.discount_value}% OFF`;
    } else if (promo.discount_type === "FLAT") {
      label = `Rs. ${Math.round(promo.discount_value).toLocaleString()} OFF`;
    } else if (promo.discount_type === "BOGO") {
      label = "BOGO / Free Add-on";
    } else if (promo.discount_type === "FREE_DELIVERY") {
      label = "Free Delivery";
    } else {
      label = promo.discount_value > 0 ? `Rs. ${Math.round(promo.discount_value).toLocaleString()} OFF` : "Special Combo";
    }

    return (
      <div>
        <span className="value-discount-badge">{label}</span>
        {promo.min_order_amount > 0 && (
          <span className="min-order-note">
            Min. order Rs. {Math.round(promo.min_order_amount).toLocaleString()}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="offers-table-wrapper">
      <div className="offers-table-container">
        <table className="offers-table">
          <thead>
            <tr>
              <th style={{ width: "60px" }}>Active</th>
              <th>Coupon &amp; Offer</th>
              <th>Connected Dish / Scope</th>
              <th>Description &amp; Type</th>
              <th>Value / Discount</th>
              <th>Validity &amp; Hours</th>
              <th>Channels</th>
              <th>Expiry Date</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {promotions.map((promo) => {
              const expiry = formatExpiry(promo.end_date);
              const isPaused = !promo.is_active;

              return (
                <tr key={promo.id} className={isPaused ? "row-paused" : ""}>
                  {/* 1. iOS Status Toggle */}
                  <td>
                    <label className="ios-toggle-label" title={promo.is_active ? "Click to pause deal" : "Click to activate deal"}>
                      <input
                        type="checkbox"
                        checked={promo.is_active}
                        onChange={(e) => onToggleStatus(promo.id, e.target.checked)}
                      />
                      <span className="ios-toggle-slider" />
                    </label>
                  </td>

                  {/* 2. Coupon & Name */}
                  <td>
                    <div className="coupon-name-col">
                      <span className="offer-name-text">{promo.name}</span>
                      <button
                        type="button"
                        onClick={() => handleCopy(promo.code)}
                        className="coupon-badge-wrap"
                        title="Click to copy coupon code"
                      >
                        <span>{promo.code}</span>
                        {copiedCode === promo.code ? (
                          <Check size={12} className="copy-icon text-emerald-500" />
                        ) : (
                          <Copy size={12} className="copy-icon" />
                        )}
                      </button>
                    </div>
                  </td>

                  {/* 3. Connected Dish / Scope */}
                  <td>{renderConnectedProductInfo(promo)}</td>

                  {/* 4. Description & Type */}
                  <td>
                    <div className="desc-type-col">
                      <p className="offer-desc-text">{promo.description || "—"}</p>
                      <span className={`type-pill ${promo.discount_type.toLowerCase()}`}>
                        {promo.discount_type}
                      </span>
                    </div>
                  </td>

                  {/* 5. Value / Discount */}
                  <td>{renderValueBadge(promo)}</td>

                  {/* 6. Validity & Hours */}
                  <td>
                    <span className="validity-hours-badge">
                      <Clock size={12} />
                      {promo.validity_hours || "All Day"}
                    </span>
                  </td>

                  {/* 7. Applicable Channels */}
                  <td>
                    <div className="channels-pills-wrap">
                      {Array.isArray(promo.applicable_channels) && promo.applicable_channels.length > 0 ? (
                        promo.applicable_channels.map((ch, idx) => (
                          <span key={idx} className="channel-tag">
                            {ch.replace("_", " ")}
                          </span>
                        ))
                      ) : (
                        <span className="channel-tag">All Channels</span>
                      )}
                    </div>
                  </td>

                  {/* 8. Expiry Date */}
                  <td>
                    <div className="expiry-date-col">
                      <span className="expiry-date-text">{expiry.text}</span>
                      {expiry.status === "expiring-soon" && (
                        <span className="expiry-indicator expiring-soon">
                          <AlertTriangle size={11} />
                          Expiring Soon
                        </span>
                      )}
                      {expiry.status === "expired" && (
                        <span className="expiry-indicator expired">
                          <AlertCircle size={11} />
                          Expired
                        </span>
                      )}
                    </div>
                  </td>

                  {/* 9. Actions */}
                  <td style={{ textAlign: "right" }}>
                    <div className="table-actions-group" style={{ justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        onClick={() => onViewStats(promo)}
                        className="action-icon-btn view"
                        title="View redemptions & analytics"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(promo)}
                        className="action-icon-btn edit"
                        title="Edit promotion details"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(promo)}
                        className="action-icon-btn delete"
                        title="Delete promotion"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default OffersTable;
