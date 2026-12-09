import React from "react";
import {
  Bell,
  AlertTriangle,
  Server,
  Truck,
  CheckCircle2,
} from "lucide-react";
import { AdminNotificationRecord } from "../../types";
import "./NotificationKPIs.css";

export interface NotificationKPIsProps {
  notifications?: AdminNotificationRecord[];
  total?: number;
  unread?: number;
  urgent?: number;
  resolved?: number;
  activeStatus?: string | undefined;
  activeTab?: string | undefined;
  onSelectStatus?: (status: "all" | "unread" | "urgent" | "resolved") => void;
  onSelectTab?: (status: "all" | "unread" | "urgent" | "resolved") => void;
}

export function NotificationKPIs({
  notifications,
  total,
  unread,
  urgent,
  resolved,
  activeStatus,
  activeTab,
  onSelectStatus,
  onSelectTab,
}: NotificationKPIsProps) {
  const list = Array.isArray(notifications) ? notifications : [];
  
  const displayTotal = total !== undefined ? total : list.length;
  const displayUnread = unread !== undefined ? unread : list.filter((n) => !n.is_read || n.status === "unread").length;
  const displayUrgent = urgent !== undefined ? urgent : list.filter((n) => n.is_urgent && n.status !== "resolved").length;
  const displayResolved = resolved !== undefined ? resolved : list.filter((n) => n.status === "resolved").length;
  const terminalAlerts = list.filter((n) =>
    ["SYSTEM_ERROR", "TERMINAL_ISSUE", "KITCHEN_DELAY"].includes(n.category),
  ).length;

  const currentTab = activeTab || activeStatus || "all";
  const handleSelect = (tab: "all" | "unread" | "urgent" | "resolved") => {
    if (onSelectTab) onSelectTab(tab);
    if (onSelectStatus) onSelectStatus(tab);
  };

  return (
    <div className="notif-kpis-grid" role="region" aria-label="Notification Overview KPIs">
      {/* 1. Total Live Alerts */}
      <button
        type="button"
        className={`notif-kpi-card ${currentTab === "all" ? "active" : ""}`}
        onClick={() => handleSelect("all")}
      >
        <div className="notif-kpi-icon-box kpi-blue">
          <Bell size={20} />
        </div>
        <div className="notif-kpi-content">
          <span className="notif-kpi-label">Total Live Alerts</span>
          <div className="notif-kpi-value">{displayTotal}</div>
        </div>
      </button>

      {/* 2. Urgent / Critical Exceptions */}
      <button
        type="button"
        className={`notif-kpi-card ${currentTab === "urgent" ? "active" : ""}`}
        onClick={() => handleSelect("urgent")}
      >
        <div className="notif-kpi-icon-box kpi-rose">
          <AlertTriangle size={20} />
        </div>
        <div className="notif-kpi-content">
          <span className="notif-kpi-label">Critical / Urgent</span>
          <div className="notif-kpi-value">{displayUrgent}</div>
        </div>
      </button>

      {/* 3. System & Terminal Telemetry */}
      <button
        type="button"
        className="notif-kpi-card"
        onClick={() => handleSelect("all")}
      >
        <div className="notif-kpi-icon-box kpi-amber">
          <Server size={20} />
        </div>
        <div className="notif-kpi-content">
          <span className="notif-kpi-label">Terminal Telemetry</span>
          <div className="notif-kpi-value">{terminalAlerts > 0 ? terminalAlerts : displayTotal}</div>
        </div>
      </button>

      {/* 4. Unread In Tray */}
      <button
        type="button"
        className={`notif-kpi-card ${currentTab === "unread" ? "active" : ""}`}
        onClick={() => handleSelect("unread")}
      >
        <div className="notif-kpi-icon-box kpi-indigo">
          <Truck size={20} />
        </div>
        <div className="notif-kpi-content">
          <span className="notif-kpi-label">Unread In Tray</span>
          <div className="notif-kpi-value">{displayUnread}</div>
        </div>
      </button>

      {/* 5. Resolved Alerts */}
      <button
        type="button"
        className={`notif-kpi-card ${currentTab === "resolved" ? "active" : ""}`}
        onClick={() => handleSelect("resolved")}
      >
        <div className="notif-kpi-icon-box kpi-emerald">
          <CheckCircle2 size={20} />
        </div>
        <div className="notif-kpi-content">
          <span className="notif-kpi-label">Resolved / Handled</span>
          <div className="notif-kpi-value">{displayResolved}</div>
        </div>
      </button>
    </div>
  );
}

export default NotificationKPIs;
