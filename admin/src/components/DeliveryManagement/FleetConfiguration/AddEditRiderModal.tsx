import React, { useState } from 'react';
import { RiderProfile } from '../types';
import { 
  X, 
  UserPlus, 
  Bike, 
  Car, 
  MapPin, 
  Phone, 
  Hash, 
  Percent, 
  Check, 
  AlertCircle 
} from 'lucide-react';
import './AddEditRiderModal.css';

interface AddEditRiderModalProps {
  rider?: RiderProfile | null;
  defaultPayoutRate: number;
  onClose: () => void;
  onSaveRider: (riderData: Partial<RiderProfile>) => Promise<void>;
}

export const AddEditRiderModal: React.FC<AddEditRiderModalProps> = ({
  rider,
  defaultPayoutRate,
  onClose,
  onSaveRider,
}) => {
  const isEditing = Boolean(rider);

  const [name, setName] = useState(rider?.name || '');
  const [phone, setPhone] = useState(rider?.phone || '');
  const [vehicleType, setVehicleType] = useState(rider?.vehicle_type || 'Honda 125 Motorbike');
  const [vehiclePlate, setVehiclePlate] = useState(rider?.vehicle_plate || '');
  const [stationName, setStationName] = useState(rider?.station_name || 'Main Kitchen');
  const [payoutRate, setPayoutRate] = useState<number>(rider?.payout_rate || defaultPayoutRate);
  const [maxActiveOrders, setMaxActiveOrders] = useState<number>(rider?.max_active_orders || 3);
  const [isApproved, setIsApproved] = useState<boolean>(rider?.is_approved ?? true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      setIsSubmitting(true);
      const riderId = rider?.rider_id || `rider-${Date.now().toString().slice(-4)}`;
      const payload: Partial<RiderProfile> = {
        rider_id: riderId,
        name: name.trim(),
        phone: phone.trim(),
        vehicle_type: vehicleType.trim(),
        vehicle_plate: vehiclePlate.trim().toUpperCase(),
        station_name: stationName.trim(),
        payout_rate: Number(payoutRate),
        max_active_orders: Number(maxActiveOrders),
        is_approved: isApproved,
        is_online: rider?.is_online ?? true,
        duty_status: rider?.duty_status ?? 'IDLE_WAITING',
      };
      if (rider?.id) {
        payload.id = rider.id;
      }
      await onSaveRider(payload);
      onClose();
    } catch (err) {
      console.error('Error saving rider:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rider-modal-overlay" onClick={onClose}>
      <div className="rider-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="header-title">
            <UserPlus size={18} className="modal-icon" />
            <div>
              <h3>{isEditing ? 'Edit Rider Profile' : 'Register New Fleet Rider'}</h3>
              <span className="subtitle">
                {isEditing ? `ID: ${rider?.rider_id}` : 'Create registered driver profile in Supabase'}
              </span>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-row two-cols">
              <div className="form-group">
                <label htmlFor="rider-name">Driver Full Name *</label>
                <input
                  id="rider-name"
                  type="text"
                  required
                  placeholder="e.g. Asad Qureshi"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="rider-phone">Contact Phone *</label>
                <input
                  id="rider-phone"
                  type="tel"
                  required
                  placeholder="e.g. +92 300 1234567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row two-cols">
              <div className="form-group">
                <label htmlFor="rider-vehicle">Vehicle Make & Model</label>
                <input
                  id="rider-vehicle"
                  type="text"
                  placeholder="e.g. Yamaha YBR 125"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="rider-plate">License Plate Number</label>
                <input
                  id="rider-plate"
                  type="text"
                  placeholder="e.g. LE-2024-904"
                  value={vehiclePlate}
                  onChange={(e) => setVehiclePlate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-row two-cols">
              <div className="form-group">
                <label htmlFor="rider-station">Base Dispatch Station</label>
                <select
                  id="rider-station"
                  value={stationName}
                  onChange={(e) => setStationName(e.target.value)}
                >
                  <option value="Main Kitchen">Main Kitchen (Default)</option>
                  <option value="Station 1 - Downtown">Station 1 - Downtown</option>
                  <option value="Station 2 - North Sector">Station 2 - North Sector</option>
                  <option value="Highway Express Hub">Highway Express Hub</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="rider-payout">Delivery Commission (Rs./order)</label>
                <input
                  id="rider-payout"
                  type="number"
                  min="0"
                  step="5"
                  value={payoutRate}
                  onChange={(e) => setPayoutRate(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="form-row two-cols">
              <div className="form-group">
                <label htmlFor="rider-max-orders">Max Concurrent Orders</label>
                <input
                  id="rider-max-orders"
                  type="number"
                  min="1"
                  max="10"
                  value={maxActiveOrders}
                  onChange={(e) => setMaxActiveOrders(Number(e.target.value))}
                />
              </div>

              <div className="form-group toggle-group">
                <label>Account Approval Status</label>
                <label className="toggle-switch-label">
                  <input
                    type="checkbox"
                    checked={isApproved}
                    onChange={(e) => setIsApproved(e.target.checked)}
                  />
                  <span className="toggle-slider" />
                  <span className="toggle-text">
                    {isApproved ? 'Approved & Active' : 'Deactivated / Suspended'}
                  </span>
                </label>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="cancel-btn"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="save-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving to Supabase...' : isEditing ? 'Update Profile' : 'Register Driver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

