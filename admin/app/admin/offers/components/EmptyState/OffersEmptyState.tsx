import React from "react";
import { Tag, Plus, RotateCcw } from "lucide-react";
import "./OffersEmptyState.css";

interface OffersEmptyStateProps {
  isFiltered: boolean;
  onClearFilters: () => void;
  onOpenCreateModal: () => void;
}

export const OffersEmptyState: React.FC<OffersEmptyStateProps> = ({
  isFiltered,
  onClearFilters,
  onOpenCreateModal,
}) => {
  return (
    <div className="offers-empty-state-root">
      <div className="empty-icon-circle">
        <Tag size={26} />
      </div>
      <h3 className="empty-title">
        {isFiltered ? "No Matching Offers Found" : "No Promotional Deals Yet"}
      </h3>
      <p className="empty-subtitle">
        {isFiltered
          ? "We couldn't find any deals matching your search criteria or active filter. Try resetting filters or adjusting search terms."
          : "Boost customer retention and drive sales by creating special discount vouchers, BOGO combos, or happy hour promotions."}
      </p>
      {isFiltered ? (
        <button type="button" className="btn-empty-action" onClick={onClearFilters}>
          <RotateCcw size={14} />
          <span>Reset All Filters</span>
        </button>
      ) : (
        <button type="button" className="btn-empty-action" onClick={onOpenCreateModal}>
          <Plus size={15} />
          <span>+ Create First Offer</span>
        </button>
      )}
    </div>
  );
};

export default OffersEmptyState;

