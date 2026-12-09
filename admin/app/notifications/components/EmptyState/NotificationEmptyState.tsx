import React from "react";
import { ShieldCheck, Sparkles } from "lucide-react";
import "./NotificationEmptyState.css";

interface NotificationEmptyStateProps {
  onRefresh?: (() => void) | undefined;
  filtered?: boolean;
  title?: string;
  description?: string;
  onReset?: (() => void) | undefined;
}

export function NotificationEmptyState({
  onRefresh,
  filtered = false,
  title,
  description,
  onReset,
}: NotificationEmptyStateProps) {
  return (
    <div className="notif-empty-state-card" role="status">
      <div className="notif-empty-badge">
        <ShieldCheck size={36} className="notif-empty-icon" />
      </div>
      <h3 className="notif-empty-title">
        {title || (filtered ? "No Matching Alerts Found" : "All clear! No active system or terminal alerts.")}
      </h3>
      <p className="notif-empty-desc">
        {description ||
          (filtered
            ? "No notifications match the active filter criteria. Try adjusting or resetting your filter options."
            : "Every connected terminal (POS, Kitchen KDS, Delivery, Manager Console, and System Automations) is running smoothly with zero unhandled incidents.")}
      </p>
      {(onReset || onRefresh) && (
        <button
          type="button"
          onClick={onReset || onRefresh}
          className="notif-empty-refresh-btn"
          aria-label={onReset ? "Reset filters" : "Refresh notifications"}
        >
          <Sparkles size={14} />
          <span>{onReset ? "Reset Filters" : "Check Status Now"}</span>
        </button>
      )}
    </div>
  );
}

export default NotificationEmptyState;
