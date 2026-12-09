import React from 'react';
import { Trash2, AlertTriangle, X, Check } from 'lucide-react';
import './ClearConfirmationModal.css';

interface ClearConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isClearing?: boolean;
  notificationCount?: number;
}

export const ClearConfirmationModal: React.FC<ClearConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isClearing = false,
  notificationCount = 0,
}) => {
  if (!isOpen) return null;

  return (
    <div className="clear-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="clear-modal-container" onClick={(e) => e.stopPropagation()}>
        {/* Close icon top right */}
        <button 
          className="clear-modal-close-icon" 
          onClick={onClose} 
          disabled={isClearing}
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Warning Icon Badge */}
        <div className="clear-modal-icon-badge">
          <Trash2 className="w-7 h-7 text-red-500" />
        </div>

        {/* Heading */}
        <h3 className="clear-modal-heading">Clear All Notifications</h3>

        {/* Description paragraph */}
        <p className="clear-modal-description">
          Are you sure you want to permanently clear all notifications
          {notificationCount > 0 ? ` (${notificationCount} items)` : ''}? 
          This action will purge existing alert logs from your dashboard and cannot be undone.
        </p>

        {/* Action Buttons */}
        <div className="clear-modal-actions">
          <button
            type="button"
            className="clear-modal-cancel-btn"
            onClick={onClose}
            disabled={isClearing}
          >
            <X className="w-4 h-4 mr-1.5" />
            Cancel
          </button>

          <button
            type="button"
            className="clear-modal-delete-btn"
            onClick={onConfirm}
            disabled={isClearing}
          >
            <Trash2 className="w-4 h-4 mr-1.5" />
            {isClearing ? 'Clearing...' : 'Delete All'}
          </button>
        </div>
      </div>
    </div>
  );
};
