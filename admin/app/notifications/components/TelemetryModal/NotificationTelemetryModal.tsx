import React from 'react';
import { 
  X, 
  Terminal, 
  Cpu, 
  AlertTriangle, 
  Clock, 
  Hash, 
  User, 
  CheckCircle,
  Copy,
  DollarSign
} from 'lucide-react';
import { AdminNotificationRecord } from '../../types';
import './NotificationTelemetryModal.css';

interface NotificationTelemetryModalProps {
  notification: AdminNotificationRecord | null;
  isOpen: boolean;
  onClose: () => void;
  onResolve?: (id: string) => void;
}

export const NotificationTelemetryModal: React.FC<NotificationTelemetryModalProps> = ({
  notification,
  isOpen,
  onClose,
  onResolve,
}) => {
  if (!isOpen || !notification) return null;

  const [copied, setCopied] = React.useState(false);

  const handleCopyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(notification.metadata || {}, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const meta = notification.metadata || {};
  const formattedDate = new Date(notification.created_at).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  // Format currency helper
  const formatCurrency = (val: number | string | undefined) => {
    if (val === undefined || val === null) return null;
    const num = Number(val);
    if (isNaN(num)) return String(val);
    return `Rs. ${num.toLocaleString()}`;
  };

  return (
    <div className="telemetry-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="telemetry-modal-container" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="telemetry-modal-header">
          <div className="telemetry-header-title-box">
            <div className={`telemetry-category-icon ${notification.is_urgent ? 'urgent' : ''}`}>
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <div className="telemetry-title-sub">
                <span className="telemetry-badge-terminal">{notification.origin_terminal}</span>
                <span className="telemetry-badge-category">{notification.category}</span>
                {notification.is_urgent && (
                  <span className="telemetry-badge-urgent">
                    <AlertTriangle className="w-3 h-3 mr-1 inline" /> URGENT
                  </span>
                )}
              </div>
              <h2 className="telemetry-title-text">{notification.title}</h2>
            </div>
          </div>
          <button 
            className="telemetry-close-button" 
            onClick={onClose} 
            title="Close Telemetry Dialog"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="telemetry-modal-body">
          {/* Main message */}
          <div className="telemetry-section">
            <h4 className="telemetry-section-heading">Alert Description</h4>
            <p className="telemetry-message-box">{notification.message}</p>
          </div>

          {/* Quick telemetry stats grid */}
          <div className="telemetry-quick-grid">
            <div className="telemetry-stat-card">
              <div className="telemetry-stat-label">
                <Clock className="w-3.5 h-3.5 mr-1" /> Timestamp
              </div>
              <div className="telemetry-stat-value">{formattedDate}</div>
            </div>

            <div className="telemetry-stat-card">
              <div className="telemetry-stat-label">
                <Hash className="w-3.5 h-3.5 mr-1" /> Reference ID
              </div>
              <div className="telemetry-stat-value font-mono">
                {notification.reference_id || 'N/A'}
              </div>
            </div>

            <div className="telemetry-stat-card">
              <div className="telemetry-stat-label">
                <User className="w-3.5 h-3.5 mr-1" /> Reported By / User
              </div>
              <div className="telemetry-stat-value">
                {notification.employee_name || 'System Auto-Generated'}
              </div>
            </div>

            <div className="telemetry-stat-card">
              <div className="telemetry-stat-label">
                <Cpu className="w-3.5 h-3.5 mr-1" /> Status
              </div>
              <div className={`telemetry-stat-value font-semibold status-${notification.status}`}>
                {notification.status.toUpperCase()}
              </div>
            </div>
          </div>

          {/* COD Held or Currency specifics if applicable */}
          {(meta["cod_held"] || meta["amount"] || meta["total_cod"]) && (
            <div className="telemetry-section telemetry-finance-box">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-semibold mb-1">
                <DollarSign className="w-4 h-4" />
                <span>Financial Hold / COD Trace</span>
              </div>
              <p className="text-sm text-gray-700 dark:text-gray-300">
                Amount Held: <strong className="font-bold text-base text-red-600 dark:text-red-400">
                  {formatCurrency(meta["cod_held"] || meta["amount"] || meta["total_cod"])}
                </strong>
              </p>
            </div>
          )}

          {/* Terminal / Device Info */}
          {(meta["device_info"] || meta["ip_address"] || meta["user_agent"] || meta["terminal_id"]) && (
            <div className="telemetry-section">
              <h4 className="telemetry-section-heading">Terminal & Network Diagnostics</h4>
              <div className="telemetry-diagnostics-table">
                {meta["terminal_id"] && (
                  <div className="telemetry-diagnostic-row">
                    <span className="diag-key">Terminal ID</span>
                    <span className="diag-val font-mono">{String(meta["terminal_id"])}</span>
                  </div>
                )}
                {meta["ip_address"] && (
                  <div className="telemetry-diagnostic-row">
                    <span className="diag-key">IP Address</span>
                    <span className="diag-val font-mono">{String(meta["ip_address"])}</span>
                  </div>
                )}
                {meta["device_info"] && (
                  <div className="telemetry-diagnostic-row">
                    <span className="diag-key">Device Specification</span>
                    <span className="diag-val">{String(meta["device_info"])}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Raw JSON / Stack trace */}
          <div className="telemetry-section">
            <div className="flex items-center justify-between mb-2">
              <h4 className="telemetry-section-heading mb-0">Payload & Raw Metadata</h4>
              <button 
                onClick={handleCopyJSON} 
                className="telemetry-copy-btn"
                type="button"
              >
                <Copy className="w-3.5 h-3.5 mr-1" />
                {copied ? 'Copied!' : 'Copy JSON'}
              </button>
            </div>
            <pre className="telemetry-json-viewer">
              <code>{JSON.stringify(notification.metadata, null, 2)}</code>
            </pre>
          </div>
        </div>

        {/* Footer actions */}
        <div className="telemetry-modal-footer">
          <button 
            type="button" 
            className="telemetry-btn-secondary" 
            onClick={onClose}
          >
            Close
          </button>
          {notification.status !== 'resolved' && onResolve && (
            <button 
              type="button" 
              className="telemetry-btn-primary"
              onClick={() => {
                onResolve(notification.id);
                onClose();
              }}
            >
              <CheckCircle className="w-4 h-4 mr-1.5" />
              Mark as Resolved
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
