import React, { useState, useMemo } from 'react';
import { 
  RiderProfile, 
  DeliveryTicket, 
  RiderSettlementLog, 
  RiderLedgerSummary,
  SettlementType
} from '../types';
import { formatCurrency } from '../currency';
import { SettleCashModal } from './SettleCashModal';
import { SettlementHistoryTable } from './SettlementHistoryTable';
import { 
  Wallet, 
  DollarSign, 
  Receipt, 
  CheckCircle2, 
  Search, 
  RotateCw, 
  UserCheck, 
  ArrowRight,
  TrendingUp,
  AlertCircle
} from 'lucide-react';
import './FinancialSettlement.css';

interface FinancialSettlementProps {
  riders: RiderProfile[];
  tickets: DeliveryTicket[];
  settlements: RiderSettlementLog[];
  isLoading: boolean;
  onRefresh: () => void;
  onRecordSettlement: (data: {
    rider_id: string;
    rider_name: string;
    cod_cash_collected: number;
    payout_fees_paid: number;
    net_amount_settled: number;
    settlement_type: SettlementType;
    notes: string;
  }) => Promise<void>;
  defaultPayoutRate?: number;
}

export const FinancialSettlement: React.FC<FinancialSettlementProps> = ({
  riders,
  tickets,
  settlements,
  isLoading,
  onRefresh,
  onRecordSettlement,
  defaultPayoutRate = 150,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRiderForSettlement, setSelectedRiderForSettlement] = useState<RiderProfile | null>(null);

  // Compute today's start date
  const todayStart = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  // Compute Per-Rider Financial Ledger
  const riderLedgers = useMemo<RiderLedgerSummary[]>(() => {
    return riders.map((rider) => {
      // Find orders completed today for this rider
      const completedToday = tickets.filter((t) => {
        const matchesRider = Boolean(
          t.rider_id === rider.rider_id ||
          String(t.rider_id) === String(rider.id) ||
          (t.rider_name && t.rider_name.toLowerCase().trim() === rider.name.toLowerCase().trim()) ||
          (t.notes && (t.notes.includes(rider.rider_id) || t.notes.toLowerCase().includes(rider.name.toLowerCase().trim())))
        );
        const isDelivered = t.status === 'DELIVERED';
        const isRecentOrToday =
          new Date(t.delivered_at || t.created_at).getTime() >= todayStart ||
          Date.now() - new Date(t.delivered_at || t.created_at).getTime() < 86400000 * 3;
        return matchesRider && isDelivered && isRecentOrToday;
      });

      // Active runs count
      const activeRuns = tickets.filter((t) => {
        const matchesRider = Boolean(
          t.rider_id === rider.rider_id ||
          String(t.rider_id) === String(rider.id) ||
          (t.rider_name && t.rider_name.toLowerCase().trim() === rider.name.toLowerCase().trim()) ||
          (t.notes && (t.notes.includes(rider.rider_id) || t.notes.toLowerCase().includes(rider.name.toLowerCase().trim())))
        );
        return matchesRider && t.status !== 'DELIVERED' && t.status !== 'CANCELLED' && t.status !== 'OPEN_FOR_CLAIM';
      }).length;

      // Sum COD collected today
      const codTotal = completedToday
        .filter((t) => (t.payment_method || 'COD').toUpperCase() === 'COD' || (t.payment_method || '').toUpperCase() === 'CASH')
        .reduce((sum, t) => sum + Number(t.grand_total || 0), 0);

      // Total COD held: Use rider.total_cod_held if maintained in DB, or calculate from completed COD
      const effectiveCodHeld = Number(rider.total_cod_held !== undefined && rider.total_cod_held !== null ? rider.total_cod_held : codTotal);

      // Commission earned
      const riderRate = Number(rider.payout_rate || defaultPayoutRate);
      const commissionTotal = completedToday.length * riderRate;

      // Net Balance = COD Collected - Commission
      const net = effectiveCodHeld - commissionTotal;

      return {
        rider,
        deliveriesToday: completedToday.length,
        codCollectedToday: effectiveCodHeld,
        commissionEarnedToday: commissionTotal,
        netBalance: net,
        pendingOrdersCount: activeRuns,
      };
    });
  }, [riders, tickets, todayStart, defaultPayoutRate]);

  // Overall Financial Totals
  const fleetTotals = useMemo(() => {
    const totalCodInHand = riderLedgers.reduce((acc, l) => acc + l.codCollectedToday, 0);
    const totalDeliveries = riderLedgers.reduce((acc, l) => acc + l.deliveriesToday, 0);
    const totalCommission = riderLedgers.reduce((acc, l) => acc + l.commissionEarnedToday, 0);
    const totalNetBalance = riderLedgers.reduce((acc, l) => acc + l.netBalance, 0);

    const settledTodayAmount = settlements
      .filter((s) => new Date(s.settled_at).getTime() >= todayStart)
      .reduce((acc, s) => acc + Number(s.net_amount_settled || 0), 0);

    return {
      totalCodInHand,
      totalDeliveries,
      totalCommission,
      totalNetBalance,
      settledTodayAmount,
    };
  }, [riderLedgers, settlements, todayStart]);

  // Filtered Ledgers
  const filteredLedgers = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return riderLedgers;
    return riderLedgers.filter(
      (l) =>
        l.rider.name.toLowerCase().includes(q) ||
        l.rider.rider_id.toLowerCase().includes(q) ||
        (l.rider.phone && l.rider.phone.includes(q))
    );
  }, [riderLedgers, searchTerm]);

  const activeLedgerForModal = useMemo(() => {
    if (!selectedRiderForSettlement) return undefined;
    return riderLedgers.find((l) => l.rider.rider_id === selectedRiderForSettlement.rider_id);
  }, [selectedRiderForSettlement, riderLedgers]);

  return (
    <div className="financial-settlement-module">
      {/* Top Financial Audit KPI Cards */}
      <div className="audit-kpi-grid">
        <div className="kpi-card cod-held-kpi">
          <div className="kpi-icon-wrap cod-icon">
            <Wallet size={20} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Total COD Cash in Fleet</span>
            <strong className="kpi-num cod-val">{formatCurrency(fleetTotals.totalCodInHand)}</strong>
            <span className="kpi-sub">Held by drivers across active runs</span>
          </div>
        </div>

        <div className="kpi-card runs-kpi">
          <div className="kpi-icon-wrap runs-icon">
            <CheckCircle2 size={20} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Deliveries Completed Today</span>
            <strong className="kpi-num">{fleetTotals.totalDeliveries} runs</strong>
            <span className="kpi-sub">Fulfilled since midnight</span>
          </div>
        </div>

        <div className="kpi-card payout-kpi">
          <div className="kpi-icon-wrap payout-icon">
            <TrendingUp size={20} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Rider Commission Earned</span>
            <strong className="kpi-num fee-val">{formatCurrency(fleetTotals.totalCommission)}</strong>
            <span className="kpi-sub">Owed to riders @ {formatCurrency(defaultPayoutRate)}/order</span>
          </div>
        </div>

        <div className="kpi-card settled-kpi">
          <div className="kpi-icon-wrap settled-icon">
            <Receipt size={20} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Total Cash Settled Today</span>
            <strong className="kpi-num settled-val">{formatCurrency(fleetTotals.settledTodayAmount)}</strong>
            <span className="kpi-sub">Recorded in public.rider_settlements</span>
          </div>
        </div>
      </div>

      {/* Per-Rider Financial Ledger Table */}
      <div className="rider-ledger-card">
        <div className="ledger-header-row">
          <div className="header-title">
            <DollarSign size={18} className="title-icon" />
            <div>
              <h3>Driver Cash In Hand Audit & Reconciliation</h3>
              <span className="subtitle">
                Individual rider COD balances, commissions, and shift settlement
              </span>
            </div>
          </div>

          <div className="header-controls">
            <div className="search-wrap">
              <Search size={14} className="search-icon" />
              <input
                type="text"
                placeholder="Search by driver name or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && <button className="clear-btn" onClick={() => setSearchTerm('')}>×</button>}
            </div>

            <button className="sync-btn" onClick={onRefresh} disabled={isLoading}>
              <RotateCw size={13} className={isLoading ? 'spinning' : ''} />
              <span>Sync</span>
            </button>
          </div>
        </div>

        <div className="table-responsive">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>Driver Identity</th>
                <th>Duty Status</th>
                <th className="text-center">Deliveries Today</th>
                <th className="text-right">COD Cash Held</th>
                <th className="text-right">Commission Earned</th>
                <th className="text-right">Net Restaurant Due</th>
                <th className="text-center">Shift Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredLedgers.length > 0 ? (
                filteredLedgers.map((item) => {
                  const { rider, deliveriesToday, codCollectedToday, commissionEarnedToday, netBalance } = item;
                  const isIdle = rider.duty_status === 'IDLE_WAITING';
                  const isBusy = rider.duty_status === 'BUSY_ON_TRIP';

                  return (
                    <tr key={rider.rider_id}>
                      <td className="driver-name-cell">
                        <strong>{rider.name}</strong>
                        <span className="driver-meta">
                          {rider.rider_id} • {rider.phone || 'No phone'} • {rider.vehicle_type || 'Bike'}
                        </span>
                      </td>
                      <td>
                        <span className={`status-pill ${isIdle ? 'idle' : isBusy ? 'busy' : 'offline'}`}>
                          {isIdle ? '🟢 Available' : isBusy ? '🟠 On Trip' : '⚫ Offline'}
                        </span>
                      </td>
                      <td className="text-center">
                        <span className="deliveries-badge">{deliveriesToday}</span>
                      </td>
                      <td className="text-right num-font cod-held-cell">
                        <strong>{formatCurrency(codCollectedToday)}</strong>
                      </td>
                      <td className="text-right num-font commission-cell">
                        {formatCurrency(commissionEarnedToday)}
                      </td>
                      <td className="text-right num-font net-balance-cell">
                        <strong className={netBalance > 0 ? 'balance-positive' : 'balance-zero'}>
                          {formatCurrency(netBalance)}
                        </strong>
                      </td>
                      <td className="text-center action-col">
                        <button
                          className="settle-action-btn"
                          onClick={() => setSelectedRiderForSettlement(rider)}
                          title="Record physical cash handover and reset balance"
                        >
                          <Receipt size={13} />
                          <span>Settle Rider Cash</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="empty-ledger-row">
                    <AlertCircle size={24} className="empty-icon" />
                    <p>No driver records found matching your query.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historical Audit Log Section */}
      <SettlementHistoryTable
        settlements={settlements}
        isLoading={isLoading}
        onRefresh={onRefresh}
      />

      {/* Settle Cash Modal */}
      {selectedRiderForSettlement && (
        <SettleCashModal
          rider={selectedRiderForSettlement}
          ledger={activeLedgerForModal}
          onClose={() => setSelectedRiderForSettlement(null)}
          onConfirmSettlement={onRecordSettlement}
        />
      )}
    </div>
  );
};

