import React, { useState } from 'react';
import { RiderSettlementLog } from '../types';
import { formatCurrency } from '../currency';
import { 
  History, 
  Search, 
  RotateCw, 
  FileCheck, 
  User, 
  Calendar, 
  ArrowUpDown,
  Download
} from 'lucide-react';
import './SettlementHistoryTable.css';

interface SettlementHistoryTableProps {
  settlements: RiderSettlementLog[];
  isLoading: boolean;
  onRefresh: () => void;
}

export const SettlementHistoryTable: React.FC<SettlementHistoryTableProps> = ({
  settlements,
  isLoading,
  onRefresh,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'SHIFT_CLOSE' | 'MID_DAY_DROP'>('ALL');

  const filteredLogs = settlements.filter((log) => {
    const matchesType = typeFilter === 'ALL' || log.settlement_type === typeFilter;
    const q = searchTerm.toLowerCase().trim();
    const matchesSearch =
      !q ||
      log.rider_name.toLowerCase().includes(q) ||
      log.rider_id.toLowerCase().includes(q) ||
      (log.admin_id && log.admin_id.toLowerCase().includes(q)) ||
      (log.notes && log.notes.toLowerCase().includes(q));

    return matchesType && matchesSearch;
  });

  const exportCSV = () => {
    if (settlements.length === 0) return;
    const headers = ['Settled At', 'Rider ID', 'Rider Name', 'Admin ID', 'Type', 'COD Collected', 'Payout Paid', 'Net Settled', 'Notes'];
    const rows = filteredLogs.map((s) => [
      new Date(s.settled_at).toLocaleString(),
      s.rider_id,
      `"${s.rider_name}"`,
      s.admin_id,
      s.settlement_type,
      s.cod_cash_collected,
      s.payout_fees_paid,
      s.net_amount_settled,
      `"${s.notes || ''}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `rider_settlements_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="settlement-history-card">
      <div className="history-header-row">
        <div className="header-title">
          <History size={18} className="history-icon" />
          <div>
            <h4>Rider Settlement Audit Log (public.rider_settlements)</h4>
            <span className="subtitle">Official verified cash handover audit trail</span>
          </div>
        </div>

        <div className="header-actions">
          <button className="export-btn" onClick={exportCSV} disabled={settlements.length === 0}>
            <Download size={13} />
            <span>Export CSV</span>
          </button>

          <button className="refresh-btn" onClick={onRefresh} disabled={isLoading}>
            <RotateCw size={13} className={isLoading ? 'spinning' : ''} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      <div className="history-filters-bar">
        <div className="search-input-wrap">
          <Search size={14} className="search-icon" />
          <input
            type="text"
            placeholder="Search by rider name, ID, or notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button className="clear-btn" onClick={() => setSearchTerm('')}>×</button>
          )}
        </div>

        <div className="type-toggle-group">
          <button
            className={`type-btn ${typeFilter === 'ALL' ? 'active' : ''}`}
            onClick={() => setTypeFilter('ALL')}
          >
            All Logs
          </button>
          <button
            className={`type-btn ${typeFilter === 'SHIFT_CLOSE' ? 'active' : ''}`}
            onClick={() => setTypeFilter('SHIFT_CLOSE')}
          >
            Shift Close
          </button>
          <button
            className={`type-btn ${typeFilter === 'MID_DAY_DROP' ? 'active' : ''}`}
            onClick={() => setTypeFilter('MID_DAY_DROP')}
          >
            Mid-Day Drop
          </button>
        </div>
      </div>

      <div className="table-responsive-wrapper">
        <table className="settlements-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Rider Identity</th>
              <th>Settlement Type</th>
              <th className="text-right">COD Collected</th>
              <th className="text-right">Commission Deducted</th>
              <th className="text-right">Net Deposited</th>
              <th>Verified By</th>
              <th>Audit Notes</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length > 0 ? (
              filteredLogs.map((log) => (
                <tr key={log.id}>
                  <td className="timestamp-cell">
                    <span className="date-str">{new Date(log.settled_at).toLocaleDateString()}</span>
                    <span className="time-str">{new Date(log.settled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </td>
                  <td className="rider-cell">
                    <strong>{log.rider_name}</strong>
                    <span className="id-sub">{log.rider_id}</span>
                  </td>
                  <td>
                    <span className={`settlement-tag ${log.settlement_type === 'SHIFT_CLOSE' ? 'tag-close' : 'tag-drop'}`}>
                      {log.settlement_type === 'SHIFT_CLOSE' ? 'Shift Close' : 'Mid-Day Drop'}
                    </span>
                  </td>
                  <td className="text-right num-cell">{formatCurrency(log.cod_cash_collected)}</td>
                  <td className="text-right num-cell fee-cell">-{formatCurrency(log.payout_fees_paid)}</td>
                  <td className="text-right num-cell net-cell">
                    <strong>{formatCurrency(log.net_amount_settled)}</strong>
                  </td>
                  <td className="admin-cell">
                    <span className="admin-tag">{log.admin_id || 'Admin'}</span>
                  </td>
                  <td className="notes-cell">{log.notes || '—'}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} className="empty-row">
                  <FileCheck size={28} className="empty-icon" />
                  <p>No settlement records match your criteria.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

