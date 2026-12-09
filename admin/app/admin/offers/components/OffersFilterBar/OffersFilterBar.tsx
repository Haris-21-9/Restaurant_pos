import React from "react";
import { Search, X } from "lucide-react";
import { OfferFilterType } from "../../types";
import "./OffersFilterBar.css";

interface OffersFilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeFilter: OfferFilterType;
  onFilterChange: (filter: OfferFilterType) => void;
  counts: {
    all: number;
    active: number;
    percentage: number;
    flat: number;
    bogo: number;
    expired: number;
  };
}

export const OffersFilterBar: React.FC<OffersFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  counts,
}) => {
  const pills: { id: OfferFilterType; label: string; count: number }[] = [
    { id: "all", label: "All Deals", count: counts.all },
    { id: "active", label: "Active", count: counts.active },
    { id: "percentage", label: "Percentage (%)", count: counts.percentage },
    { id: "flat", label: "Flat Cash (Rs.)", count: counts.flat },
    { id: "bogo", label: "BOGO & Combos", count: counts.bogo },
    { id: "expired", label: "Expired", count: counts.expired },
  ];

  return (
    <div className="offers-filter-bar-root">
      {/* Search Input */}
      <div className="offers-search-row">
        <div className="offers-search-input-wrap">
          <Search size={16} className="offers-search-icon" />
          <input
            type="text"
            className="offers-search-input"
            placeholder="Search deals by offer name, coupon code (e.g. HAPPY50), or conditions..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="offers-search-clear"
              onClick={() => onSearchChange("")}
              title="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Filter Pills */}
      <div className="offers-filter-pills-row" role="tablist">
        {pills.map((pill) => (
          <button
            key={pill.id}
            type="button"
            role="tab"
            aria-selected={activeFilter === pill.id}
            onClick={() => onFilterChange(pill.id)}
            className={`offers-filter-pill-btn ${activeFilter === pill.id ? "active" : ""}`}
          >
            <span>{pill.label}</span>
            <span className="pill-count-badge">{pill.count}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default OffersFilterBar;

