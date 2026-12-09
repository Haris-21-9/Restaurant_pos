import React from "react";
import { BadgePercent, Download, Plus, CheckCircle2, ShoppingBag, Banknote } from "lucide-react";
import { OfferStats } from "../../types";
import "./OffersHeader.css";

interface OffersHeaderProps {
  stats: OfferStats;
  onOpenCreateModal: () => void;
  onExportCsv: () => void;
}

export const OffersHeader: React.FC<OffersHeaderProps> = ({
  stats,
  onOpenCreateModal,
  onExportCsv,
}) => {
  return (
    <header className="offers-header-root">
      {/* Breadcrumbs */}
      <nav className="offers-breadcrumbs" aria-label="Breadcrumb">
        <span>System</span>
        <span className="crumb-sep">&gt;</span>
        <span className="crumb-current">Offers</span>
      </nav>

      {/* Main Title & Action Bar */}
      <div className="offers-header-top-row">
        <div className="offers-title-group">
          <h1 className="offers-main-heading">
            <span className="offers-heading-icon-wrap">
              <BadgePercent size={22} />
            </span>
            Offers &amp; Promotions
          </h1>
          <p className="offers-subtitle">
            Create and manage customer discounts, BOGO combos, and coupon codes synced across POS and Delivery.
          </p>
        </div>

        {/* Top Metric Cards */}
        <div className="offers-metric-cards">
          {/* Card 1: Active Deals */}
          <div className="offers-metric-card">
            <div className="metric-icon-wrap active-deals">
              <CheckCircle2 size={20} />
            </div>
            <div className="metric-text-group">
              <span className="metric-label">Active Deals</span>
              <div className="metric-value-row">
                <span className="live-pulse-dot" />
                <span className="metric-value">{stats.activeCount} Live</span>
              </div>
            </div>
          </div>

          {/* Card 2: Total Redemptions */}
          <div className="offers-metric-card">
            <div className="metric-icon-wrap redemptions">
              <ShoppingBag size={20} />
            </div>
            <div className="metric-text-group">
              <span className="metric-label">Total Redemptions</span>
              <div className="metric-value-row">
                <span className="metric-value">{stats.totalRedemptions} Used</span>
              </div>
            </div>
          </div>

          {/* Card 3: Total Discount Value */}
          <div className="offers-metric-card">
            <div className="metric-icon-wrap discount-value">
              <Banknote size={20} />
            </div>
            <div className="metric-text-group">
              <span className="metric-label">Discount Value</span>
              <div className="metric-value-row">
                <span className="metric-value">Rs. {stats.totalDiscountSaved.toLocaleString()} Saved</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Group */}
      <div className="offers-actions-row">
        <button
          type="button"
          onClick={onExportCsv}
          className="btn-export-csv"
          title="Export promotions list as CSV spreadsheet"
        >
          <Download size={15} />
          <span>Export CSV</span>
        </button>

        <button
          type="button"
          onClick={onOpenCreateModal}
          className="btn-add-offer-primary"
          title="Create a new promotional discount or coupon code"
        >
          <Plus size={16} />
          <span>+ Add New Offer</span>
        </button>
      </div>
    </header>
  );
};

export default OffersHeader;

