import React, { useState } from 'react';
import { RiderProfile, FleetSettings } from '../types';
import { formatCurrency } from '../currency';
import { AddEditRiderModal } from './AddEditRiderModal';
import { 
  Settings, 
  Sliders, 
  UserCheck, 
  UserPlus, 
  ShieldCheck, 
  Bike, 
  Car, 
  Edit3, 
  Check, 
  RotateCw,
  Power,
  Trash2
} from 'lucide-react';
import './FleetConfiguration.css';

interface FleetConfigurationProps {
  settings: FleetSettings;
  riders: RiderProfile[];
  isLoading: boolean;
  onRefresh: () => void;
  onUpdateSettings: (newSettings: Partial<FleetSettings>) => Promise<void>;
  onSaveRider: (riderData: Partial<RiderProfile>) => Promise<void>;
  onToggleApproval: (riderId: string, currentStatus: boolean) => Promise<void>;
  onDeleteRider: (rider: RiderProfile) => Promise<void>;
}

export const FleetConfiguration: React.FC<FleetConfigurationProps> = ({
  settings,
  riders,
  isLoading,
  onRefresh,
  onUpdateSettings,
  onSaveRider,
  onToggleApproval,
  onDeleteRider,
}) => {
  const [defaultPayout, setDefaultPayout] = useState<number>(settings.default_payout_per_delivery || 150);
  const [commissionType, setCommissionType] = useState<'FIXED' | 'PERCENTAGE'>(settings.commission_type || 'FIXED');
  const [commissionRate, setCommissionRate] = useState<number>(settings.commission_rate || 150);
  const [maxOrders, setMaxOrders] = useState<number>(settings.max_concurrent_deliveries || 3);
  const [autoAssign, setAutoAssign] = useState<boolean>(settings.auto_assign_enabled || false);

  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [activeModalRider, setActiveModalRider] = useState<RiderProfile | null | undefined>(undefined);

  const handleSaveGlobalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSavingSettings(true);
      await onUpdateSettings({
        default_payout_per_delivery: Number(defaultPayout),
        commission_type: commissionType,
        commission_rate: Number(commissionRate),
        max_concurrent_deliveries: Number(maxOrders),
        auto_assign_enabled: autoAssign,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingSettings(false);
    }
  };

  return (
    <div className="fleet-config-module">
      {/* Global Fleet Commission & Governance Rules Card */}
      <div className="config-card settings-card">
        <div className="card-header-row">
          <div className="header-title">
            <Sliders size={18} className="title-icon" />
            <div>
              <h3>Fleet Commission & Dispatch Rules (public.fleet_settings)</h3>
              <span className="subtitle">
                System-wide default driver payouts and capacity thresholds
              </span>
            </div>
          </div>

          <button className="sync-btn" onClick={onRefresh} disabled={isLoading}>
            <RotateCw size={13} className={isLoading ? 'spinning' : ''} />
            <span>Sync</span>
          </button>
        </div>

        <form onSubmit={handleSaveGlobalSettings}>
          <div className="settings-form-grid">
            <div className="setting-field">
              <label htmlFor="default-payout">Default Payout Rate (PKR)</label>
              <div className="input-prefix-box">
                <span className="prefix">Rs.</span>
                <input
                  id="default-payout"
                  type="number"
                  min="0"
                  step="5"
                  value={defaultPayout}
                  onChange={(e) => setDefaultPayout(Number(e.target.value))}
                  required
                />
              </div>
              <span className="field-hint">Standard fixed compensation per delivered ticket</span>
            </div>

            <div className="setting-field">
              <label htmlFor="commission-model">Commission Model</label>
              <select
                id="commission-model"
                value={commissionType}
                onChange={(e) => setCommissionType(e.target.value as 'FIXED' | 'PERCENTAGE')}
              >
                <option value="FIXED">Fixed Amount (Rs. per run)</option>
                <option value="PERCENTAGE">Percentage of Order Total (%)</option>
              </select>
              <span className="field-hint">
                {commissionType === 'FIXED' ? 'Flat rupee rate per trip' : '% cut from order subtotal'}
              </span>
            </div>

            <div className="setting-field">
              <label htmlFor="max-concurrent">Max Concurrent Orders / Rider</label>
              <input
                id="max-concurrent"
                type="number"
                min="1"
                max="8"
                value={maxOrders}
                onChange={(e) => setMaxOrders(Number(e.target.value))}
                required
              />
              <span className="field-hint">Prevents food from cooling off in stacked trips</span>
            </div>

            <div className="setting-field toggle-field">
              <label>Auto-Dispatch Claims Engine</label>
              <label className="toggle-switch">
                <input
                  type="checkbox"
                  checked={autoAssign}
                  onChange={(e) => setAutoAssign(e.target.checked)}
                />
                <span className="slider" />
                <span className="toggle-label-text">
                  {autoAssign ? 'Auto-Assign Nearest Idle Driver' : 'Manual / Self-Claim Pool'}
                </span>
              </label>
              <span className="field-hint">When off, riders claim tickets via phone terminal</span>
            </div>
          </div>

          <div className="form-actions-row">
            {savedSuccess && (
              <span className="save-feedback">
                <Check size={14} /> Settings synced to Supabase!
              </span>
            )}
            <button
              type="submit"
              className="save-settings-btn"
              disabled={isSavingSettings}
            >
              {isSavingSettings ? 'Saving...' : 'Save Fleet Configuration'}
            </button>
          </div>
        </form>
      </div>

      {/* Driver Roster Governance Card */}
      <div className="config-card roster-card">
        <div className="card-header-row">
          <div className="header-title">
            <UserCheck size={18} className="title-icon" />
            <div>
              <h3>Driver Roster & Account Approvals</h3>
              <span className="subtitle">
                Manage registered riders, approve personal drivers, and toggle access
              </span>
            </div>
          </div>

          <button
            className="register-driver-btn"
            onClick={() => setActiveModalRider(null)}
          >
            <UserPlus size={14} />
            <span>Register New Driver</span>
          </button>
        </div>

        <div className="table-responsive">
          <table className="roster-table">
            <thead>
              <tr>
                <th>Driver Name</th>
                <th>Station Hub</th>
                <th>Vehicle & License</th>
                <th>Commission Payout</th>
                <th>Max Capacity</th>
                <th>Account Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {riders.map((r) => {
                const isApproved = r.is_approved !== false;
                const vehicleIsCar = r.vehicle_type?.toLowerCase().includes('car');

                return (
                  <tr key={r.rider_id} className={!isApproved ? 'suspended-row' : ''}>
                    <td className="driver-identity-col">
                      <strong>{r.name}</strong>
                      <span className="sub-info">{r.phone || 'No phone'} • ID: {r.rider_id}</span>
                    </td>
                    <td>{r.station_name || 'Main Kitchen'}</td>
                    <td className="vehicle-col">
                      <span className="vehicle-badge">
                        {vehicleIsCar ? <Car size={12} /> : <Bike size={12} />}
                        <span>{r.vehicle_type || 'Motorbike'}</span>
                      </span>
                      {r.vehicle_plate && <span className="plate-sub">{r.vehicle_plate}</span>}
                    </td>
                    <td className="payout-col">
                      <strong>{formatCurrency(r.payout_rate || defaultPayout)}</strong>
                      <span className="per-run">/ delivery</span>
                    </td>
                    <td className="capacity-col">{r.max_active_orders || 3} orders</td>
                    <td>
                      <button
                        className={`approval-toggle-btn ${isApproved ? 'approved' : 'suspended'}`}
                        onClick={() => onToggleApproval(r.rider_id, isApproved)}
                        title={isApproved ? 'Click to suspend driver account' : 'Click to approve driver'}
                      >
                        <Power size={11} />
                        <span>{isApproved ? 'Active & Approved' : 'Suspended'}</span>
                      </button>
                    </td>
                    <td className="text-right actions-col">
                      <button
                        className="edit-profile-btn"
                        onClick={() => setActiveModalRider(r)}
                        title="Edit profile & rates"
                      >
                        <Edit3 size={13} />
                        <span>Edit</span>
                      </button>
                      <button
                        className="delete-profile-btn"
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete rider "${r.name}"?`)) {
                            onDeleteRider(r);
                          }
                        }}
                        title="Delete rider"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Rider Modal */}
      {activeModalRider !== undefined && (
        <AddEditRiderModal
          rider={activeModalRider}
          defaultPayoutRate={defaultPayout}
          onClose={() => setActiveModalRider(undefined)}
          onSaveRider={onSaveRider}
        />
      )}
    </div>
  );
};

