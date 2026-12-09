import React from "react";
import {
  AlertTriangle,
  Clock,
  User,
  Hash,
  Check,
  RotateCcw,
  CheckCircle2,
  Trash2,
  Cpu,
  Flame,
  Truck,
  Receipt,
  Boxes,
  Users,
  CheckSquare,
  Square,
} from "lucide-react";
import { AdminNotificationRecord, NotificationCategory } from "../../types";
import "./NotificationCard.css";

export interface NotificationCardProps {
  item?: AdminNotificationRecord;
  notification?: AdminNotificationRecord;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  onToggleRead?: (id: string) => void;
  onMarkAsRead?: (id: string) => void;
  onMarkAsUnread?: (id: string) => void;
  onResolve?: (id: string) => void;
  onDelete?: (id: string) => void;
  onViewTelemetry?: (item: AdminNotificationRecord) => void;
  onInspectTelemetry?: (item: AdminNotificationRecord) => void;
}

function getCategoryIcon(cat?: NotificationCategory | string) {
  switch (cat) {
    case "SYSTEM_ERROR":
      return <Cpu size={16} className="cat-icon error" />;
    case "TERMINAL_ISSUE":
      return <AlertTriangle size={16} className="cat-icon warning" />;
    case "VOID_REQUEST":
      return <Receipt size={16} className="cat-icon void" />;
    case "INVENTORY_ALERT":
      return <Boxes size={16} className="cat-icon inventory" />;
    case "SHIFT_EXCEPTION":
      return <Users size={16} className="cat-icon shift" />;
    case "DELIVERY_ISSUE":
      return <Truck size={16} className="cat-icon delivery" />;
    case "KITCHEN_DELAY":
      return <Flame size={16} className="cat-icon kitchen" />;
    case "GENERAL":
    default:
      return <CheckCircle2 size={16} className="cat-icon general" />;
  }
}

function formatRelativeTime(dateStr?: string): string {
  if (!dateStr) return "Just now";
  try {
    const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return new Date(dateStr).toLocaleDateString("en-GB", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export function NotificationCard(props: NotificationCardProps) {
  const item = props.notification || props.item;
  if (!item) return null;

  const {
    isSelected = false,
    onToggleSelect,
    onToggleRead,
    onMarkAsRead,
    onMarkAsUnread,
    onResolve,
    onDelete,
    onViewTelemetry,
    onInspectTelemetry,
  } = props;

  const isResolved = item.status === "resolved";
  const isRead = item.is_read || item.status === "read" || isResolved;

  const handleToggleReadStatus = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleRead) {
      onToggleRead(item.id);
    } else if (isRead && onMarkAsUnread) {
      onMarkAsUnread(item.id);
    } else if (!isRead && onMarkAsRead) {
      onMarkAsRead(item.id);
    }
  };

  const handleTelemetryClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onInspectTelemetry) {
      onInspectTelemetry(item);
    } else if (onViewTelemetry) {
      onViewTelemetry(item);
    }
  };

  const handleResolveClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onResolve) onResolve(item.id);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDelete) onDelete(item.id);
  };

  return (
    <div
      className={`notif-card-item ${!isRead ? "unread" : "read"} ${item.is_urgent ? "urgent" : ""} ${isResolved ? "resolved" : ""} ${isSelected ? "selected" : ""}`}
      role="article"
      aria-label={item.title}
      onClick={() => onToggleSelect && onToggleSelect(item.id)}
    >
      {/* Optional Multi-Select Checkbox */}
      {onToggleSelect && (
        <div 
          className="notif-card-select-col" 
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect(item.id);
          }}
        >
          {isSelected ? (
            <CheckSquare size={17} className="text-primary cursor-pointer" />
          ) : (
            <Square size={17} className="text-slate-400 hover:text-slate-600 cursor-pointer" />
          )}
        </div>
      )}

      {/* Left accent column / icon */}
      <div className="notif-card-icon-col">
        <div className={`notif-card-icon-box ${(item.category || "general").toLowerCase()}`}>
          {getCategoryIcon(item.category)}
        </div>
      </div>

      {/* Main content body */}
      <div className="notif-card-body">
        {/* Badges Bar */}
        <div className="notif-card-badges">
          {/* Origin Terminal Badge */}
          {item.origin_terminal && (
            <span className={`terminal-badge ${item.origin_terminal.toLowerCase()}`}>
              {item.origin_terminal}
            </span>
          )}

          {/* Category Tag */}
          {item.category && (
            <span className="category-tag">
              {item.category.replace(/_/g, " ")}
            </span>
          )}

          {/* Urgent Glow Pill */}
          {item.is_urgent && (
            <span className="urgent-badge" title="High-priority exception requiring admin action">
              🔥 Urgent Exception
            </span>
          )}

          {/* Status Badge */}
          {isResolved ? (
            <span className="status-badge resolved">Resolved</span>
          ) : !isRead ? (
            <span className="status-badge new">New</span>
          ) : null}

          {/* Time */}
          <span className="notif-time-tag">
            <Clock size={12} />
            <span>{formatRelativeTime(item.created_at)}</span>
          </span>
        </div>

        {/* Title */}
        <h4 className="notif-card-title">{item.title}</h4>

        {/* Message */}
        <p className="notif-card-message">{item.message}</p>

        {/* Reference Metadata Pills */}
        <div className="notif-card-meta-row">
          {item.reference_id && (
            <span className="meta-pill ref" title="Reference ID">
              <Hash size={12} />
              <span>{item.reference_id}</span>
            </span>
          )}

          {item.employee_name && (
            <span className="meta-pill staff" title="Staff In-Charge">
              <User size={12} />
              <span>{item.employee_name}</span>
            </span>
          )}

          {item.metadata && Object.keys(item.metadata).length > 0 && (
            <button
              type="button"
              className="meta-pill telemetry-btn"
              onClick={handleTelemetryClick}
              title="View full terminal telemetry & metadata payload"
            >
              <Cpu size={12} />
              <span>Telemetry Data</span>
            </button>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="notif-card-actions">
        {/* Mark Read/Unread Toggle */}
        <button
          type="button"
          className="notif-action-icon-btn"
          onClick={handleToggleReadStatus}
          title={isRead ? "Mark as unread" : "Mark as read"}
          aria-label={isRead ? "Mark as unread" : "Mark as read"}
        >
          {isRead ? <RotateCcw size={15} /> : <Check size={15} />}
        </button>

        {/* Resolve Button */}
        {!isResolved && onResolve && (
          <button
            type="button"
            className="notif-action-icon-btn resolve-btn"
            onClick={handleResolveClick}
            title="Mark issue as resolved"
            aria-label="Resolve issue"
          >
            <CheckCircle2 size={15} />
          </button>
        )}

        {/* Delete / Dismiss Button */}
        {onDelete && (
          <button
            type="button"
            className="notif-action-icon-btn delete-btn"
            onClick={handleDeleteClick}
            title="Delete notification permanently"
            aria-label="Delete notification"
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

export default NotificationCard;
