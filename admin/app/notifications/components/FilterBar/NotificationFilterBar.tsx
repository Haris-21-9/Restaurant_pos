import React from "react";
import {
  Search,
  CheckCheck,
  Trash2,
  Volume2,
  VolumeX,
  Filter,
  CheckSquare,
  Square,
} from "lucide-react";
import { NotificationFilterState } from "../../types";
import "./NotificationFilterBar.css";

export interface NotificationFilterBarProps {
  filterState?: NotificationFilterState;
  filters?: NotificationFilterState;
  onFilterChange?: any;
  onMarkAllRead?: () => void;
  onClearAllClick?: () => void;
  unreadCount?: number;
  totalCount?: number;
  filteredCount?: number;
  selectedCount?: number;
  onSelectAll?: (select: boolean) => void;
  onBulkMarkRead?: () => void;
  onBulkDelete?: () => void;
  isAudioMuted?: boolean;
  onToggleAudio?: () => void;
}

const CATEGORIES = [
  { key: "ALL", label: "All Categories" },
  { key: "SYSTEM_ERROR", label: "System Errors" },
  { key: "TERMINAL_ISSUE", label: "Terminal Issues" },
  { key: "VOID_REQUEST", label: "Void Requests" },
  { key: "INVENTORY_ALERT", label: "Inventory Alerts" },
  { key: "SHIFT_EXCEPTION", label: "Shift Exceptions" },
  { key: "DELIVERY_ISSUE", label: "Delivery Issues" },
  { key: "KITCHEN_DELAY", label: "Kitchen Delays" },
];

const TERMINALS = [
  { key: "ALL", label: "All Terminals" },
  { key: "POS", label: "POS Cashier" },
  { key: "KITCHEN", label: "Kitchen KDS" },
  { key: "DELIVERY", label: "Delivery Hub" },
  { key: "MANAGER", label: "Manager Console" },
  { key: "SYSTEM", label: "Automated Triggers" },
];

export function NotificationFilterBar(props: NotificationFilterBarProps) {
  // Guaranteed non-null filter state
  const filterState: NotificationFilterState = props.filterState || props.filters || {
    activeTab: "all",
    status: "all",
    searchQuery: "",
    originTerminal: "ALL",
    category: "ALL",
  };

  const {
    onFilterChange,
    onMarkAllRead,
    onClearAllClick,
    unreadCount = 0,
    totalCount = 0,
    filteredCount = 0,
    selectedCount = 0,
    onSelectAll,
    onBulkMarkRead,
    onBulkDelete,
    isAudioMuted = false,
    onToggleAudio,
  } = props;

  const updateFilters = (updates: Partial<NotificationFilterState>) => {
    if (!onFilterChange) return;
    if (typeof onFilterChange === "function") {
      try {
        onFilterChange((prev: NotificationFilterState) => {
          if (prev && typeof prev === "object") {
            return { ...prev, ...updates };
          }
          return { ...filterState, ...updates };
        });
      } catch {
        onFilterChange(updates);
      }
    }
  };

  const isAllSelected = selectedCount > 0 && selectedCount === filteredCount;
  const searchQuery = filterState?.searchQuery || "";

  return (
    <div className="notif-filter-wrapper">
      {/* Upper row: Search input + Actions */}
      <div className="notif-filter-top">
        <div className="notif-search-box">
          <Search size={16} className="notif-search-icon" />
          <input
            type="text"
            className="notif-search-input"
            placeholder="Search alerts by title, order #, staff name, terminal..."
            value={searchQuery}
            onChange={(e) => updateFilters({ searchQuery: e.target.value })}
            aria-label="Search notifications"
          />
          {Boolean(searchQuery) && (
            <button
              type="button"
              className="notif-search-clear"
              onClick={() => updateFilters({ searchQuery: "" })}
              title="Clear search query"
            >
              ×
            </button>
          )}
        </div>

        <div className="notif-filter-actions">
          {/* Bulk Selection Actions when items selected */}
          {selectedCount > 0 ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="notif-tool-btn"
                onClick={() => onSelectAll && onSelectAll(!isAllSelected)}
                title={isAllSelected ? "Deselect all" : "Select all"}
              >
                {isAllSelected ? <CheckSquare size={15} /> : <Square size={15} />}
                <span className="tool-label">{selectedCount} selected</span>
              </button>

              {onBulkMarkRead && (
                <button
                  type="button"
                  className="notif-tool-btn mark-read"
                  onClick={onBulkMarkRead}
                  title="Mark selected as read"
                >
                  <CheckCheck size={15} />
                  <span className="tool-label">Mark Read</span>
                </button>
              )}

              {onBulkDelete && (
                <button
                  type="button"
                  className="notif-tool-btn clear-btn"
                  onClick={onBulkDelete}
                  title="Delete selected notifications"
                >
                  <Trash2 size={15} />
                  <span className="tool-label">Delete</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Optional Audio Chime Mute/Unmute */}
              {onToggleAudio && (
                <button
                  type="button"
                  className={`notif-tool-btn ${isAudioMuted ? "muted" : "active"}`}
                  onClick={onToggleAudio}
                  title={isAudioMuted ? "Unmute real-time audio chime" : "Mute real-time audio chime"}
                >
                  {isAudioMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                  <span className="tool-label">{isAudioMuted ? "Muted" : "Chime"}</span>
                </button>
              )}

              {/* Mark All Read Button */}
              {onMarkAllRead && (
                <button
                  type="button"
                  className="notif-tool-btn mark-read"
                  onClick={onMarkAllRead}
                  disabled={unreadCount === 0}
                  title="Mark all notifications as read in Supabase"
                >
                  <CheckCheck size={15} />
                  <span className="tool-label">Mark Read</span>
                </button>
              )}

              {/* Clear / Delete All Button */}
              {onClearAllClick && (
                <button
                  type="button"
                  className="notif-tool-btn clear-btn"
                  onClick={onClearAllClick}
                  disabled={totalCount === 0}
                  title="Clear and delete all notifications"
                >
                  <Trash2 size={15} />
                  <span className="tool-label">Clear</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Middle row: Category pills and Terminal Selector */}
      <div className="notif-filter-bottom">
        {/* Category Pills */}
        <div className="notif-pills-row">
          <span className="pills-heading">
            <Filter size={13} /> Category:
          </span>
          <div className="pills-scroll-container">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                className={`notif-pill ${(filterState?.category || "ALL") === c.key ? "selected" : ""}`}
                onClick={() => updateFilters({ category: c.key as any })}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Terminal Dropdown Selector */}
        <div className="notif-terminal-select-wrap">
          <label htmlFor="terminal-select" className="terminal-select-label">
            Terminal:
          </label>
          <select
            id="terminal-select"
            className="notif-terminal-select"
            value={filterState?.originTerminal || "ALL"}
            onChange={(e) => updateFilters({ originTerminal: e.target.value as any })}
          >
            {TERMINALS.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export default NotificationFilterBar;
