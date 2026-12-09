'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import styles from './terminal.module.css';
import LiveStaffRosterWidget from '@/components/LiveStaffRosterWidget';
import { useNotifications } from '@/context/NotificationContext';
import {
  ShieldAlert,
  ShieldCheck,
  Lock,
  Clock,
  Users,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  DollarSign,
  Receipt,
  Search,
  Filter,
  RefreshCw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  LogOut,
  Printer,
  UserCheck,
  Flame,
  ChevronRight,
  Sparkles,
  Coffee,
  Bell,
  KeyRound,
  Delete,
  ArrowDownToLine,
  FileSpreadsheet,
  Check,
  X,
  Utensils,
} from 'lucide-react';

/* ==========================================================================
   1. TYPES & INTERFACES
   ========================================================================== */

export type TableStatus = 'occupied' | 'awaiting_payment' | 'dirty_bussing' | 'available';

export interface BillItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  notes?: string;
  status: 'prep' | 'ready' | 'served';
  station: 'Grill' | 'Sauté' | 'Bar' | 'Pantry';
}

export interface TableItem {
  id: string;
  number: string;
  name: string;
  zone: 'Main Dining' | 'Patio & Terrace' | 'Bar & High Tops' | 'VIP Booths';
  guests: number;
  capacity: number;
  status: TableStatus;
  elapsedMinutes: number;
  ticketTotal: number;
  server: string;
  ticketId?: string;
  hasKitchenAlert?: boolean;
  alertReason?: string;
  items: BillItem[];
}

export interface OverrideRequest {
  id: string;
  cashierName: string;
  station: string;
  type: 'void_item' | 'discount_comp' | 'void_ticket' | 'price_override';
  details: string;
  reason: string;
  tableNumber: string;
  amount: number;
  timestamp: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Mains' | 'Steaks' | 'Bar & Cocktails' | 'Appetizers' | 'Desserts';
  price: number;
  inStock: boolean;
  remainingCount: number;
  station: 'Kitchen Grill' | 'Line 1' | 'Bar Wells' | 'Pastry';
}

export interface StaffShift {
  id: string;
  name: string;
  role: string;
  station: 'Cashier 1' | 'Cashier 2' | 'Line Cook' | 'Grill' | 'Bar' | 'Rider 2' | 'Floor Lead';
  clockInTime: string;
  shiftHours: string;
  status: 'active' | 'on_break';
  breakMinutesRemaining?: number;
}

export interface CashReconciliation {
  openingFloat: number;
  expectedCash: number;
  netCardPayments: number;
  totalSales: number;
  cashDropsTotal: number;
  tipsRecorded: number;
  voidsTotal: number;
  discountsTotal: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description: string;
  type: 'success' | 'warning' | 'error' | 'info';
}

/* ==========================================================================
   2. INITIAL MOCK DATA
   ========================================================================== */

const INITIAL_TABLES: TableItem[] = [];
const INITIAL_OVERRIDES: OverrideRequest[] = [];
const INITIAL_INVENTORY: InventoryItem[] = [];
const INITIAL_STAFF: StaffShift[] = [];

const INITIAL_RECONCILIATION: CashReconciliation = {
  openingFloat: 0.00,
  expectedCash: 0.00,
  netCardPayments: 0.00,
  totalSales: 0.00,
  cashDropsTotal: 0.00,
  tipsRecorded: 0.00,
  voidsTotal: 0.00,
  discountsTotal: 0.00,
};

/* ==========================================================================
   3. SOUND SYNTHESIZER
   ========================================================================== */

function playTone(freq: number, type: OscillatorType = 'sine', duration = 0.12, gainValue = 0.08) {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // Audio contexts might be blocked until first user interaction; ignore safely
  }
}

/* ==========================================================================
   4. MAIN MANAGER TERMINAL COMPONENT
   ========================================================================== */

function ManagerTerminalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isConsoleMode = searchParams.get('console') === 'true' || searchParams.get('view') === 'console';

  useEffect(() => {
    if (!isConsoleMode) {
      router.replace('/');
    }
  }, [isConsoleMode, router]);

  // Terminal Master States
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isPinLocked, setIsPinLocked] = useState<boolean>(false);

  // Operational Datasets
  const [tables, setTables] = useState<TableItem[]>(INITIAL_TABLES);
  const [overrides, setOverrides] = useState<OverrideRequest[]>(INITIAL_OVERRIDES);
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [staff, setStaff] = useState<StaffShift[]>(INITIAL_STAFF);
  const [reconciliation, setReconciliation] = useState<CashReconciliation>(INITIAL_RECONCILIATION);

  // Filters & Search
  const [selectedZone, setSelectedZone] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<TableStatus | 'all'>('all');
  const [tableSearch, setTableSearch] = useState<string>('');
  const [inventorySearch, setInventorySearch] = useState<string>('');
  const [inventoryCategory, setInventoryCategory] = useState<string>('All');

  // Interactive Modals State
  const [inspectTable, setInspectTable] = useState<TableItem | null>(null);
  const [pinModalState, setPinModalState] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onAuthorize: () => void;
  } | null>(null);
  const [pinInput, setPinInput] = useState<string>('');
  const [pinError, setPinError] = useState<boolean>(false);
  const [cashDropModalOpen, setCashDropModalOpen] = useState<boolean>(false);
  const [xReportModalOpen, setXReportModalOpen] = useState<boolean>(false);
  const [zReportModalOpen, setZReportModalOpen] = useState<boolean>(false);

  // Cash Drop Form State
  const [dropAmount, setDropAmount] = useState<string>('500.00');
  const [dropBagNumber, setDropBagNumber] = useState<string>('SAFE-ENV-842');
  const [dropWitness, setDropWitness] = useState<string>('Shift Supervisor');

  // Toast System State
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((title: string, description: string, type: ToastMessage['type'] = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, title, description, type }]);
    if (soundEnabled) {
      if (type === 'success') playTone(880, 'triangle', 0.15, 0.1);
      else if (type === 'warning') playTone(440, 'sawtooth', 0.2, 0.08);
      else if (type === 'error') playTone(220, 'square', 0.25, 0.1);
    }
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, [soundEnabled]);

  // Digital Live Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-US', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      );
      setCurrentDate(
        now.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric'
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Keyboard navigation for PIN Pad
  useEffect(() => {
    if (!pinModalState?.isOpen && !isPinLocked) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        if (pinInput.length < 4) {
          if (soundEnabled) playTone(520, 'sine', 0.05, 0.05);
          setPinInput((prev) => prev + e.key);
        }
      } else if (e.key === 'Backspace') {
        if (soundEnabled) playTone(300, 'sine', 0.06, 0.05);
        setPinInput((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        if (!isPinLocked) {
          setPinModalState(null);
          setPinInput('');
          setPinError(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [pinModalState, isPinLocked, pinInput, soundEnabled]);

  // Quick Derived Calculations
  const activeTablesCount = useMemo(() => tables.filter((t) => t.status === 'occupied').length, [tables]);
  const totalTablesCount = tables.length;
  const openTicketsCount = useMemo(() => tables.filter((t) => t.ticketId).length, [tables]);
  const kitchenDelayAlerts = useMemo(() => tables.filter((t) => t.hasKitchenAlert).length, [tables]);
  const pendingOverridesCount = useMemo(() => overrides.filter((o) => o.status === 'pending').length, [overrides]);

  // Filtered Tables
  const filteredTables = useMemo(() => {
    return tables.filter((table) => {
      const matchesZone = selectedZone === 'All' || table.zone === selectedZone;
      const matchesStatus = statusFilter === 'all' || table.status === statusFilter;
      const matchesSearch =
        table.number.toLowerCase().includes(tableSearch.toLowerCase()) ||
        table.name.toLowerCase().includes(tableSearch.toLowerCase()) ||
        table.server.toLowerCase().includes(tableSearch.toLowerCase());
      return matchesZone && matchesStatus && matchesSearch;
    });
  }, [tables, selectedZone, statusFilter, tableSearch]);

  // Filtered Inventory
  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      const matchesCat = inventoryCategory === 'All' || item.category === inventoryCategory;
      const matchesSearch = item.name.toLowerCase().includes(inventorySearch.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [inventory, inventoryCategory, inventorySearch]);

  /* ==========================================================================
     5. ACTIONS & HANDLERS
     ========================================================================== */

  // 86'd Toggle Switch
  const toggle86Item = (id: string) => {
    setInventory((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newStatus = !item.inStock;
          if (newStatus) {
            addToast('Inventory Restocked', `${item.name} is now IN STOCK across all POS & KDS stations.`, 'success');
          } else {
            addToast('Item 86\'d (Sold Out)', `${item.name} is now marked 86\'D across all POS terminals.`, 'warning');
          }
          return {
            ...item,
            inStock: newStatus,
            remainingCount: newStatus ? 15 : 0
          };
        }
        return item;
      })
    );
  };

  // Staff Break Toggle
  const toggleStaffStatus = (id: string) => {
    setStaff((prev) =>
      prev.map((member) => {
        if (member.id === id) {
          const isAct = member.status === 'active';
          const newStatus = isAct ? 'on_break' : 'active';
          addToast(
            'Roster Status Updated',
            `${member.name} (${member.station}) is now ${newStatus === 'active' ? 'Active on floor' : 'On Break (30m)'}.`,
            'info'
          );
          return {
            ...member,
            status: newStatus,
            breakMinutesRemaining: isAct ? 30 : undefined
          };
        }
        return member;
      })
    );
  };

  // Mark Table Clean / Bussed
  const handleMarkClean = (tableId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, status: 'available', guests: 0, ticketTotal: 0, elapsedMinutes: 0 } : t))
    );
    addToast('Table Ready', 'Table marked clean, sanitized, and ready for walk-ins.', 'success');
  };

  // Fast Table Comp (10%)
  const handleApplyDiscount = (tableId: string) => {
    setTables((prev) =>
      prev.map((t) => {
        if (t.id === tableId && t.ticketTotal > 0) {
          const discounted = Number((t.ticketTotal * 0.9).toFixed(2));
          return { ...t, ticketTotal: discounted };
        }
        return t;
      })
    );
    if (inspectTable && inspectTable.id === tableId) {
      setInspectTable((prev) => (prev ? { ...prev, ticketTotal: Number((prev.ticketTotal * 0.9).toFixed(2)) } : null));
    }
    addToast('10% Comp Applied', 'Shift supervisor 10% floor courtesy discount applied.', 'success');
  };

  // Void / Override Approvals via PIN
  const handleTriggerOverridePIN = (request: OverrideRequest) => {
    setPinModalState({
      isOpen: true,
      title: 'Manager PIN Authorization',
      description: `Authorizing: ${request.details} (${request.cashierName})`,
      onAuthorize: () => {
        setOverrides((prev) =>
          prev.map((o) => (o.id === request.id ? { ...o, status: 'approved' } : o))
        );
        addToast(
          'Authorization Approved',
          `POS override authorized for ${request.cashierName} on ${request.tableNumber}.`,
          'success'
        );
      }
    });
  };

  const handleRejectOverride = (requestId: string) => {
    setOverrides((prev) =>
      prev.map((o) => (o.id === requestId ? { ...o, status: 'rejected' } : o))
    );
    addToast('Override Rejected', 'Authorization request rejected by shift supervisor.', 'error');
  };

  // PIN Pad Keypad Inputs
  const handlePinDigit = (digit: string) => {
    if (pinInput.length < 4) {
      if (soundEnabled) playTone(540, 'sine', 0.05, 0.05);
      const nextPin = pinInput + digit;
      setPinInput(nextPin);

      // Auto-validate at 4 digits
      if (nextPin.length === 4) {
        verifyPinCode(nextPin);
      }
    }
  };

  const handlePinBackspace = () => {
    if (soundEnabled) playTone(300, 'sine', 0.06, 0.05);
    setPinInput((prev) => prev.slice(0, -1));
    setPinError(false);
  };

  const handlePinClear = () => {
    if (soundEnabled) playTone(240, 'sine', 0.08, 0.05);
    setPinInput('');
    setPinError(false);
  };

  const verifyPinCode = (pinToTest: string) => {
    // Default Supervisor PIN is '1234'
    if (pinToTest === '1234') {
      if (soundEnabled) playTone(980, 'triangle', 0.2, 0.12);

      if (isPinLocked) {
        setIsPinLocked(false);
        setPinInput('');
        setPinError(false);
        addToast('Terminal Unlocked', 'Supervisor console unlocked. Session active.', 'success');
        return;
      }

      if (pinModalState) {
        pinModalState.onAuthorize();
        setPinModalState(null);
        setPinInput('');
        setPinError(false);
      }
    } else {
      if (soundEnabled) playTone(180, 'sawtooth', 0.3, 0.15);
      setPinError(true);
      setTimeout(() => {
        setPinInput('');
        setPinError(false);
      }, 700);
    }
  };

  // Submit Cash Drop
  const handleConfirmCashDrop = () => {
    const amt = parseFloat(dropAmount) || 0;
    if (amt <= 0) {
      addToast('Invalid Amount', 'Please enter a valid cash transfer amount.', 'error');
      return;
    }

    setReconciliation((prev) => ({
      ...prev,
      expectedCash: Number((prev.expectedCash - amt).toFixed(2)),
      cashDropsTotal: Number((prev.cashDropsTotal + amt).toFixed(2))
    }));

    setCashDropModalOpen(false);
    addToast(
      'Cash Drop Logged to Drop Safe',
      `$${amt.toFixed(2)} transferred to Safe. Envelope: ${dropBagNumber}. Witness: ${dropWitness}.`,
      'success'
    );
  };

  // Print Receipt Simulator
  const handlePrintReceipt = (title: string) => {
    if (soundEnabled) playTone(720, 'square', 0.18, 0.08);
    addToast('Printer Dispatched', `Command sent to Thermal Receipt Station 1 (${title}).`, 'info');
  };

  return (
    <div className={styles.terminalRoot}>
      {/* ====================================================================
          HEADER BAR
          ==================================================================== */}
      <header className={styles.headerBar}>
        {/* Left: Brand, Station & Live Clock */}
        <div className={styles.headerLeft}>
          <Link href="/" className={styles.brandLink} title="Return to Main Dashboard">
            <div className={styles.brandIcon}>
              <ShieldAlert style={{ width: 18, height: 18 }} />
            </div>
            <div className={styles.brandText}>
              <div className={styles.brandTitleRow}>
                <span className={styles.brandTitle}>MANAGER COMMAND CONSOLE</span>
                <span className={styles.liveBadge}>LIVE POS</span>
              </div>
              <div className={styles.brandStationRow}>
                <span className={styles.pulseDotGreen} />
                <span>Station:</span>
                <strong style={{ color: '#ffffff' }}>Main Dining Floor</strong>
              </div>
            </div>
          </Link>

          {/* Live Digital Clock */}
          <div className={styles.clockWrapper}>
            <Clock style={{ width: 16, height: 16, color: '#94a3b8' }} />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span className={styles.clockTime}>{currentTime || '14:31:00'}</span>
              <span className={styles.clockDate}>{currentDate || 'Today'}</span>
            </div>
          </div>
        </div>

        {/* Center: Quick Stats Pills */}
        <div className={styles.quickStatsCenter}>
          <div className={styles.statPill}>
            <span className={styles.pulseDotGreen} />
            <span>Active Tables:</span>
            <span className={styles.statValBlue}>
              {activeTablesCount}/{totalTablesCount}
            </span>
          </div>

          <div className={styles.statPill}>
            <Utensils style={{ width: 14, height: 14, color: '#fbbf24' }} />
            <span>Open Tickets:</span>
            <span className={styles.statValAmber}>{openTicketsCount}</span>
          </div>

          <div className={`${styles.statPill} ${kitchenDelayAlerts > 0 ? styles.statPillActive : ''}`}>
            <AlertTriangle style={{ width: 14, height: 14, color: kitchenDelayAlerts > 0 ? '#fb7185' : '#64748b' }} />
            <span>Kitchen Delays:</span>
            <span className={styles.statValRose}>{kitchenDelayAlerts}</span>
          </div>

          {pendingOverridesCount > 0 && (
            <div className={`${styles.statPill} ${styles.statPillPending}`}>
              <KeyRound style={{ width: 14, height: 14, color: '#fbbf24' }} />
              <strong style={{ color: '#fbbf24' }}>{pendingOverridesCount} Void Pending</strong>
            </div>
          )}

      
        </div>

        {/* Right: Sound, Profile, Quick PIN Lock & Exit */}
        <div className={styles.headerRight}>
          <button
            onClick={() => {
              setSoundEnabled(!soundEnabled);
              playTone(soundEnabled ? 300 : 700, 'sine', 0.1, 0.08);
            }}
            className={styles.iconButton}
            title={soundEnabled ? 'Terminal Audio: ON' : 'Terminal Audio: MUTED'}
          >
            {soundEnabled ? <Volume2 style={{ width: 16, height: 16, color: '#34d399' }} /> : <VolumeX style={{ width: 16, height: 16 }} />}
          </button>

          <div className={styles.profilePill}>
            <div className={styles.avatarMini}>M</div>
            <span>manager@restaurant.com</span>
          </div>

          <button
            onClick={() => {
              if (soundEnabled) playTone(440, 'triangle', 0.15, 0.1);
              setIsPinLocked(true);
            }}
            className={styles.pinLockButton}
            title="Lock manager console when stepping away"
          >
            <Lock style={{ width: 14, height: 14 }} />
            <span>PIN Lock</span>
          </button>

          <Link href="/" className={styles.exitButton} title="Exit to Overview Dashboard">
            <LogOut style={{ width: 14, height: 14 }} />
            <span>Exit</span>
          </Link>
        </div>
      </header>

      {/* ====================================================================
          MAIN 2-COLUMN OPERATIONAL GRID (65% / 35%)
          ==================================================================== */}
      <main className={styles.mainGrid}>
        {/* ==================================================================
            LEFT COLUMN (65% width): LIVE FLOOR & TABLE OVERSIGHT
            ================================================================== */}
        <section className={styles.leftColumn}>
          {/* Floor Panel */}
          <div className={styles.panelCard}>
            <div className={styles.floorToolbar}>
              {/* Zone Filter Tabs */}
              <div className={styles.zoneTabs}>
                {['All', 'Main Dining', 'Patio & Terrace', 'Bar & High Tops', 'VIP Booths'].map((zone) => (
                  <button
                    key={zone}
                    onClick={() => {
                      setSelectedZone(zone);
                      if (soundEnabled) playTone(600, 'sine', 0.04, 0.04);
                    }}
                    className={`${styles.zoneTabBtn} ${selectedZone === zone ? styles.zoneTabBtnActive : ''}`}
                  >
                    {zone}
                  </button>
                ))}
              </div>

              {/* Search & Refresh */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className={styles.searchBox}>
                  <Search className={styles.searchIcon} />
                  <input
                    type="text"
                    value={tableSearch}
                    onChange={(e) => setTableSearch(e.target.value)}
                    placeholder="Search table or server..."
                    className={styles.searchInput}
                  />
                </div>

                <button
                  onClick={() => {
                    addToast('Floor Synced', 'Live POS and KDS ticket statuses refreshed.', 'info');
                    if (soundEnabled) playTone(780, 'sine', 0.1, 0.05);
                  }}
                  className={styles.iconButton}
                  title="Force Sync Floor State"
                >
                  <RefreshCw style={{ width: 15, height: 15 }} />
                </button>
              </div>
            </div>

            {/* Status Filter Badges */}
            <div className={styles.statusRow}>
              <span className={styles.statusLabel}>
                <Filter style={{ width: 14, height: 14 }} />
                Status:
              </span>

              <button
                onClick={() => setStatusFilter('all')}
                className={`${styles.statusFilterBtn} ${statusFilter === 'all' ? styles.statusFilterBtnActive : ''}`}
              >
                All ({tables.length})
              </button>

              <button
                onClick={() => setStatusFilter('occupied')}
                className={`${styles.statusFilterBtn} ${statusFilter === 'occupied' ? styles.statusFilterBtnOccupied : ''}`}
              >
                <span className={styles.pulseDotGreen} style={{ backgroundColor: '#60a5fa' }} />
                Occupied ({tables.filter((t) => t.status === 'occupied').length})
              </button>

              <button
                onClick={() => setStatusFilter('awaiting_payment')}
                className={`${styles.statusFilterBtn} ${statusFilter === 'awaiting_payment' ? styles.statusFilterBtnAwaiting : ''}`}
              >
                <span className={styles.pulseDotGreen} style={{ backgroundColor: '#fbbf24' }} />
                Awaiting Payment ({tables.filter((t) => t.status === 'awaiting_payment').length})
              </button>

              <button
                onClick={() => setStatusFilter('dirty_bussing')}
                className={`${styles.statusFilterBtn} ${statusFilter === 'dirty_bussing' ? styles.statusFilterBtnDirty : ''}`}
              >
                <span className={styles.pulseDotGreen} style={{ backgroundColor: '#fb7185' }} />
                Dirty / Bussing ({tables.filter((t) => t.status === 'dirty_bussing').length})
              </button>

              <button
                onClick={() => setStatusFilter('available')}
                className={`${styles.statusFilterBtn} ${statusFilter === 'available' ? styles.statusFilterBtnActive : ''}`}
              >
                Available ({tables.filter((t) => t.status === 'available').length})
              </button>
            </div>

            {/* Table Cards Grid */}
            <div className={styles.tableGrid}>
              {filteredTables.map((table) => {
                const isOccupied = table.status === 'occupied';
                const isAwaiting = table.status === 'awaiting_payment';
                const isDirty = table.status === 'dirty_bussing';
                const isAvailable = table.status === 'available';

                return (
                  <div
                    key={table.id}
                    onClick={() => {
                      if (table.items.length > 0 || isOccupied || isAwaiting) {
                        setInspectTable(table);
                        if (soundEnabled) playTone(650, 'sine', 0.05, 0.04);
                      }
                    }}
                    className={`${styles.tableCard} ${
                      isOccupied
                        ? styles.cardOccupied
                        : isAwaiting
                        ? styles.cardAwaiting
                        : isDirty
                        ? styles.cardDirty
                        : styles.cardAvailable
                    }`}
                  >
                    {/* Top Row: Table # and Zone */}
                    <div className={styles.cardTopRow}>
                      <span className={styles.tableNumber}>{table.number}</span>
                      <span className={styles.tableZonePill}>{table.zone.split(' ')[0]}</span>
                    </div>

                    {/* Middle Info */}
                    <div className={styles.cardMiddle}>
                      <div className={styles.tableName}>{table.name}</div>

                      <div className={styles.metaRow}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Users style={{ width: 14, height: 14 }} />
                          <span>{table.guests > 0 ? `${table.guests}/${table.capacity} Guests` : `${table.capacity} Seats`}</span>
                        </div>

                        {table.elapsedMinutes > 0 && (
                          <div className={`${styles.timer} ${table.elapsedMinutes > 45 ? styles.timerWarning : ''}`}>
                            <Clock style={{ width: 12, height: 12 }} />
                            <span>{table.elapsedMinutes}m</span>
                          </div>
                        )}

      

                            </div>

                      {table.server !== 'Unassigned' && (
                        <div className={styles.serverName}>
                          Server: <strong style={{ color: '#e2e8f0' }}>{table.server}</strong>
                        </div>
                      )}

      
      

                      {table.hasKitchenAlert && (
                        <div className={styles.kitchenAlertTag}>
                          <Flame style={{ width: 12, height: 12 }} />
                          <span style={{ textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {table.alertReason}
                          </span>
                        </div>
                      )}

      

                          </div>

                    {/* Bottom Row */}
                    <div className={styles.cardBottom}>
                      <div>
                        {table.ticketTotal > 0 ? (
                          <span className={styles.ticketTotal}>Rs. {table.ticketTotal.toFixed(2)}</span>
                        ) : (
                          <span style={{ fontSize: 11, color: '#64748b' }}>Empty Tab</span>
                        )}

      

                            </div>

                      {isDirty ? (
                        <button
                          onClick={(e) => handleMarkClean(table.id, e)}
                          className={styles.actionBtnClean}
                        >
                          <Check style={{ width: 12, height: 12 }} />
                          Mark Clean
                        </button>
                      ) : (isOccupied || isAwaiting) ? (
                        <span className={styles.inspectTrigger}>
                          Inspect <ChevronRight style={{ width: 12, height: 12 }} />
                        </span>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setTables((prev) =>
                              prev.map((t) =>
                                t.id === table.id
                                  ? {
                                      ...t,
                                      status: 'occupied',
                                      guests: 2,
                                      elapsedMinutes: 1,
                                      server: 'Floor Server',
                                      ticketId: `#${Math.floor(8000 + Math.random() * 900)}`
                                    }
                                  : t
                              )
                            );
                            addToast('Table Seated', `${table.number} seated with 2 walk-in guests.`, 'success');
                          }}
                          className={styles.iconButton}
                          style={{ padding: '3px 8px', fontSize: 11 }}
                        >
                          Seat Walk-in
                        </button>
                      )}

      

                          </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Automated Shift Attendance Roster Panel */}
          <LiveStaffRosterWidget />
        </section>

        {/* ==================================================================
            RIGHT COLUMN (35% width): SHIFT CONTROL, OVERRIDES & 86 SWITCHER
            ================================================================== */}
        <section className={styles.rightColumn}>
          {/* POS Override Authorization Stream */}
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <div className={styles.panelTitleBox}>
                <ShieldAlert style={{ width: 16, height: 16, color: '#fbbf24' }} />
                <h3 className={styles.panelTitle}>POS Override Stream</h3>
              </div>
              <span className={`${styles.badgePill} ${styles.badgePillRose}`}>
                {pendingOverridesCount} Pending
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {overrides
                .filter((req) => req.status === 'pending')
                .map((req) => (
                  <div key={req.id} className={styles.overrideItem}>
                    <div className={styles.overrideTop}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className={styles.typeBadge}>{req.type.replace('_', ' ')}</span>
                          <strong style={{ fontSize: 12 }}>{req.tableNumber}</strong>
                        </div>
                        <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                          {req.cashierName} • {req.timestamp}
                        </div>
                      </div>
                      <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 800, color: '#fb7185' }}>
                        ${req.amount.toFixed(2)}
                      </span>
                    </div>

                    <div className={styles.overrideReasonBox}>
                      <div style={{ fontWeight: 600 }}>{req.details}</div>
                      <div style={{ fontSize: 11, color: '#94a3b8', fontStyle: 'italic', marginTop: 2 }}>
                        &quot;{req.reason}&quot;
                      </div>
                    </div>

                    <div className={styles.overrideActions}>
                      <button
                        onClick={() => handleTriggerOverridePIN(req)}
                        className={styles.btnApprove}
                      >
                        <KeyRound style={{ width: 14, height: 14 }} />
                        Approve via PIN
                      </button>

                      <button
                        onClick={() => handleRejectOverride(req.id)}
                        className={styles.btnReject}
                      >
                        <X style={{ width: 14, height: 14 }} />
                        Reject
                      </button>
                    </div>
                  </div>
                ))}

              {pendingOverridesCount === 0 && (
                <div style={{ padding: '24px 0', textAlign: 'center', color: '#64748b', fontSize: 12 }}>
                  <ShieldCheck style={{ width: 32, height: 32, margin: '0 auto 8px', color: '#059669', opacity: 0.6 }} />
                  <p style={{ margin: 0, fontWeight: 600, color: '#94a3b8' }}>All Cashier Queues Cleared</p>
                  <p style={{ margin: '4px 0 0', fontSize: 11 }}>No pending void authorizations.</p>
                </div>
              )}

      
            </div>
          </div>

          {/* Cash Drawer Shift Reconciliation */}
          <div className={styles.panelCard}>
            <div className={styles.panelHeader}>
              <div className={styles.panelTitleBox}>
                <DollarSign style={{ width: 16, height: 16, color: '#34d399' }} />
                <h3 className={styles.panelTitle}>Cash Drawer & Shift Metrics</h3>
              </div>
              <span className={`${styles.badgePill} ${styles.badgePillGreen}`}>
                Drawer: Balanced
              </span>
            </div>

            <div className={styles.metricsGrid}>
              <div className={styles.metricCard}>
                <span className={styles.metricLabel}>Opening Float</span>
                <span className={styles.metricVal}>Rs. {reconciliation.openingFloat.toLocaleString()}</span>
              </div>

              <div className={styles.metricCard} style={{ borderColor: 'rgba(16, 185, 129, 0.4)' }}>
                <span className={styles.metricLabel} style={{ color: '#34d399' }}>Expected Cash</span>
                <span className={styles.metricVal} style={{ color: '#34d399' }}>
                  Rs. {reconciliation.expectedCash.toLocaleString()}
                </span>
              </div>

              <div className={styles.metricCard}>
                <span className={styles.metricLabel} style={{ color: '#60a5fa' }}>Net Card Sales</span>
                <span className={styles.metricVal} style={{ color: '#60a5fa' }}>
                  Rs. {reconciliation.netCardPayments.toLocaleString()}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: '#020617', borderRadius: 8, fontSize: 12, border: '1px solid #1e293b' }}>
              <span style={{ color: '#94a3b8' }}>Gross Shift Sales:</span>
              <strong style={{ fontFamily: 'ui-monospace, monospace' }}>Rs. {reconciliation.totalSales.toLocaleString()}</strong>
            </div>

            <div className={styles.actionGrid}>
              <button onClick={() => setCashDropModalOpen(true)} className={styles.btnSecondary}>
                <ArrowDownToLine style={{ width: 14, height: 14, color: '#fbbf24' }} />
                Log Cash Drop
              </button>

              <button onClick={() => setXReportModalOpen(true)} className={styles.btnPrimaryRose}>
                <FileSpreadsheet style={{ width: 14, height: 14 }} />
                X-Report
              </button>

              <button
                onClick={() => setZReportModalOpen(true)}
                className={styles.btnSecondary}
                style={{ borderColor: 'rgba(52, 211, 153, 0.4)', color: '#34d399' }}
              >
                <Receipt style={{ width: 14, height: 14, color: '#34d399' }} />
                Z-Report (Close)
              </button>
            </div>
          </div>

          {/* Inventory 86'd Quick Switcher */}
          <div className={styles.panelCard} style={{ flex: 1 }}>
            <div className={styles.panelHeader}>
              <div className={styles.panelTitleBox}>
                <SlidersHorizontal style={{ width: 16, height: 16, color: '#fb7185' }} />
                <h3 className={styles.panelTitle}>Inventory &quot;86&quot; Quick Switcher</h3>
              </div>
              <span style={{ fontSize: 11, fontFamily: 'ui-monospace, monospace', color: '#94a3b8' }}>
                {inventory.filter((i) => !i.inStock).length} 86&apos;d
              </span>
            </div>

            {/* Search and Category pills */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className={styles.searchBox}>
                <Search className={styles.searchIcon} />
                <input
                  type="text"
                  value={inventorySearch}
                  onChange={(e) => setInventorySearch(e.target.value)}
                  placeholder="Filter 86 items..."
                  className={styles.searchInput}
                />
              </div>

              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
                {['All', 'Steaks', 'Mains', 'Bar & Cocktails', 'Appetizers'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setInventoryCategory(cat)}
                    className={`${styles.zoneTabBtn} ${inventoryCategory === cat ? styles.zoneTabBtnActive : ''}`}
                    style={{ padding: '3px 8px', fontSize: 11 }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* List with Instant Toggle Switches */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 320, overflowY: 'auto' }}>
              {filteredInventory.map((item) => (
                <div
                  key={item.id}
                  className={`${styles.inventoryItem} ${!item.inStock ? styles.inventoryItem86 : ''}`}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        textDecoration: item.inStock ? 'none' : 'line-through',
                        color: item.inStock ? '#f8fafc' : '#94a3b8'
                      }}
                    >
                      {item.name}
                    </span>
                    <div style={{ display: 'flex', gap: 6, fontSize: 10, color: '#64748b', marginTop: 2 }}>
                      <span>{item.station}</span>
                      <span>•</span>
                      <span style={{ fontFamily: 'ui-monospace, monospace' }}>Rs. {item.price.toFixed(2)}</span>
                      <span>•</span>
                      <span style={{ color: item.inStock ? '#34d399' : '#fb7185', fontWeight: 600 }}>
                        {item.inStock ? `${item.remainingCount} in stock` : 'SOLD OUT'}
                      </span>
                    </div>
                  </div>

                  {/* Large Tactile Switch */}
                  <button
                    onClick={() => toggle86Item(item.id)}
                    className={`${styles.toggleSwitch} ${item.inStock ? styles.toggleSwitchInStock : styles.toggleSwitch86}`}
                    title={item.inStock ? 'Click to 86 this item' : 'Click to Restock'}
                  >
                    <span
                      className={`${styles.toggleKnob} ${item.inStock ? styles.toggleKnobInStock : styles.toggleKnob86}`}
                    >
                      {item.inStock ? '✓' : '86'}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ====================================================================
          MODAL 1: INSPECT GUEST BILL
          ==================================================================== */}
      {inspectTable && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalBox}>
            <div className={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className={styles.brandIcon} style={{ background: '#3b82f6', width: 34, height: 34 }}>
                  <Receipt style={{ width: 16, height: 16 }} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#ffffff' }}>
                    {inspectTable.name} ({inspectTable.number})
                  </h3>
                  <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                    Server: <strong style={{ color: '#ffffff' }}>{inspectTable.server}</strong> • {inspectTable.guests} Guests
                  </div>
                </div>
              </div>

              <button onClick={() => setInspectTable(null)} className={styles.iconButton}>
                <X style={{ width: 16, height: 16 }} />
              </button>
            </div>

            <div className={styles.modalBody}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {inspectTable.items.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: 10,
                      background: '#020617',
                      borderRadius: 10,
                      border: '1px solid #1e293b'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff' }}>
                        {item.quantity}x {item.name}
                      </div>
                      {item.notes && (
                        <div style={{ fontSize: 10, color: '#fbbf24', fontStyle: 'italic', marginTop: 2 }}>
                          ↳ {item.notes}
                        </div>
                      )}

      

                            <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>
                        Station: {item.station} • Status: {item.status}
                      </div>
                    </div>

                    <span style={{ fontFamily: 'ui-monospace, monospace', fontWeight: 800, color: '#34d399' }}>
                      ${(item.quantity * item.price).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 16, padding: 12, background: '#020617', borderRadius: 10, border: '1px solid #1e293b', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                  <span>Subtotal:</span>
                  <span style={{ fontFamily: 'ui-monospace, monospace' }}>${(inspectTable.ticketTotal * 0.92).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                  <span>Tax & Gratuity (8.25%):</span>
                  <span style={{ fontFamily: 'ui-monospace, monospace' }}>${(inspectTable.ticketTotal * 0.08).toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid #1e293b', fontWeight: 800, fontSize: 14 }}>
                  <span>Ticket Total:</span>
                  <span style={{ fontFamily: 'ui-monospace, monospace', color: '#34d399' }}>${inspectTable.ticketTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button onClick={() => handlePrintReceipt(inspectTable.number)} className={styles.btnSecondary}>
                <Printer style={{ width: 14, height: 14 }} />
                Print Bill
              </button>

              <button onClick={() => handleApplyDiscount(inspectTable.id)} className={styles.btnSecondary}>
                <Sparkles style={{ width: 14, height: 14, color: '#fbbf24' }} />
                10% Comp
              </button>

              <button
                onClick={() => {
                  setTables((prev) =>
                    prev.map((t) =>
                      t.id === inspectTable.id
                        ? { ...t, status: 'dirty_bussing', guests: 0, ticketTotal: 0, items: [] }
                        : t
                    )
                  );
                  setInspectTable(null);
                  addToast('Table Cleared', `${inspectTable.number} marked paid and queued for bussing.`, 'success');
                }}
                className={styles.btnApprove}
              >
                <Check style={{ width: 14, height: 14 }} />
                Paid & Clear
              </button>
            </div>
          </div>
        </div>
      )}

      
      

      {/* ====================================================================
          MODAL 2: 4-DIGIT MANAGER PIN KEYPAD
          ==================================================================== */}
      {pinModalState && (
        <div className={styles.modalBackdrop}>
          <div className={`${styles.modalBox} ${pinError ? styles.shakeBox : ''}`} style={{ maxWidth: 360, padding: 24, textAlign: 'center' }}>
            <div className={styles.brandIcon} style={{ margin: '0 auto 8px', background: 'rgba(245,158,11,0.2)', color: '#fbbf24' }}>
              <Lock style={{ width: 20, height: 20 }} />
            </div>

            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#ffffff' }}>
              {pinModalState.title}
            </h3>
            <p style={{ fontSize: 11, color: '#94a3b8', margin: '4px 0 0' }}>
              {pinModalState.description}
            </p>

            {/* 4-Dot Indicator */}
            <div className={styles.pinDotsRow}>
              {[0, 1, 2, 3].map((idx) => {
                const filled = pinInput.length > idx;
                return (
                  <span
                    key={idx}
                    className={`${styles.pinDot} ${filled ? (pinError ? styles.pinDotError : styles.pinDotFilled) : ''}`}
                  />
                );
              })}
            </div>

            {pinError && (
              <div style={{ color: '#fb7185', fontSize: 11, fontWeight: 700, marginBottom: 8 }}>
                Incorrect PIN. Default is 1234.
              </div>
            )}

      
      

            {/* Numeric Keypad */}
            <div className={styles.pinKeypadGrid}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button key={digit} onClick={() => handlePinDigit(digit)} className={styles.pinKeyBtn}>
                  {digit}
                </button>
              ))}
              <button onClick={handlePinClear} className={styles.pinKeyBtn} style={{ fontSize: 11, color: '#94a3b8' }}>
                CLEAR
              </button>
              <button key="0" onClick={() => handlePinDigit('0')} className={styles.pinKeyBtn}>
                0
              </button>
              <button onClick={handlePinBackspace} className={styles.pinKeyBtn} style={{ color: '#94a3b8' }}>
                <Delete style={{ width: 20, height: 20 }} />
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid #1e293b' }}>
              <span style={{ fontSize: 10, color: '#64748b' }}>
                Default: <strong style={{ color: '#94a3b8' }}>1234</strong>
              </span>
              <button
                onClick={() => {
                  setPinModalState(null);
                  setPinInput('');
                  setPinError(false);
                }}
                className={styles.iconButton}
                style={{ padding: '4px 10px', fontSize: 11 }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      
      

      {/* ====================================================================
          MODAL 3: FULL SCREEN QUICK PIN LOCK OVERLAY
          ==================================================================== */}
      {isPinLocked && (
        <div className={styles.modalBackdrop} style={{ backgroundColor: 'rgba(2, 6, 23, 0.98)' }}>
          <div className={`${styles.modalBox} ${pinError ? styles.shakeBox : ''}`} style={{ maxWidth: 360, padding: 28, textAlign: 'center' }}>
            <div className={styles.brandIcon} style={{ margin: '0 auto 12px', background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', width: 48, height: 48 }}>
              <Lock style={{ width: 24, height: 24 }} />
            </div>

            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: '#ffffff', letterSpacing: '0.05em' }}>
              TERMINAL LOCKED
            </h2>
            <p style={{ fontSize: 11, color: '#94a3b8', margin: '4px 0 0' }}>
              Enter 4-digit Supervisor PIN to resume console session.
            </p>

            <div className={styles.pinDotsRow}>
              {[0, 1, 2, 3].map((idx) => {
                const filled = pinInput.length > idx;
                return (
                  <span
                    key={idx}
                    className={`${styles.pinDot} ${filled ? (pinError ? styles.pinDotError : styles.pinDotFilled) : ''}`}
                  />
                );
              })}
            </div>

            <div className={styles.pinKeypadGrid}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button key={digit} onClick={() => handlePinDigit(digit)} className={styles.pinKeyBtn}>
                  {digit}
                </button>
              ))}
              <button onClick={handlePinClear} className={styles.pinKeyBtn} style={{ fontSize: 11, color: '#94a3b8' }}>
                CLEAR
              </button>
              <button key="0" onClick={() => handlePinDigit('0')} className={styles.pinKeyBtn}>
                0
              </button>
              <button onClick={handlePinBackspace} className={styles.pinKeyBtn} style={{ color: '#94a3b8' }}>
                <Delete style={{ width: 20, height: 20 }} />
              </button>
            </div>

            <div style={{ fontSize: 11, color: '#64748b', paddingTop: 10, borderTop: '1px solid #1e293b' }}>
              Supervisor PIN: <strong style={{ color: '#94a3b8' }}>1234</strong>
            </div>
          </div>
        </div>
      )}

      
      

      {/* ====================================================================
          MODAL 4: CASH DROP
          ==================================================================== */}
      {cashDropModalOpen && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalBox}>
            <div className={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ArrowDownToLine style={{ width: 18, height: 18, color: '#fbbf24' }} />
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#ffffff' }}>Log Safe Cash Drop</h3>
              </div>
              <button onClick={() => setCashDropModalOpen(false)} className={styles.iconButton}>
                <X style={{ width: 16, height: 16 }} />
              </button>
            </div>

            <div className={styles.modalBody} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ padding: 10, background: '#020617', borderRadius: 8, display: 'flex', justifyContent: 'space-between', fontSize: 12, border: '1px solid #1e293b' }}>
                <span style={{ color: '#94a3b8' }}>Current Cash in Register:</span>
                <strong style={{ fontFamily: 'ui-monospace, monospace', color: '#34d399' }}>Rs. {reconciliation.expectedCash.toLocaleString()}</strong>
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                  Select Preset Transfer Amount
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                  {['200.00', '300.00', '500.00', '1000.00'].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => setDropAmount(amt)}
                      className={styles.zoneTabBtn}
                      style={{
                        backgroundColor: dropAmount === amt ? 'rgba(245, 158, 11, 0.25)' : '#020617',
                        borderColor: dropAmount === amt ? '#fbbf24' : '#1e293b',
                        color: dropAmount === amt ? '#fbbf24' : '#f1f5f9',
                        padding: '8px 0'
                      }}
                    >
                      ${amt.split('.')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                  Custom Amount ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={dropAmount}
                  onChange={(e) => setDropAmount(e.target.value)}
                  className={styles.searchInput}
                  style={{ paddingLeft: 12 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                  Tamper-Evident Safe Envelope ID
                </label>
                <input
                  type="text"
                  value={dropBagNumber}
                  onChange={(e) => setDropBagNumber(e.target.value)}
                  className={styles.searchInput}
                  style={{ paddingLeft: 12 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                  Witness Staff (Co-Sign)
                </label>
                <select
                  value={dropWitness}
                  onChange={(e) => setDropWitness(e.target.value)}
                  className={styles.searchInput}
                  style={{ paddingLeft: 12 }}
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} ({s.station})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button onClick={() => setCashDropModalOpen(false)} className={styles.btnSecondary}>
                Cancel
              </button>
              <button onClick={handleConfirmCashDrop} className={styles.btnApprove} style={{ background: '#f59e0b', color: '#000000' }}>
                Confirm Drop
              </button>
            </div>
          </div>
        </div>
      )}

      
      

      {/* ====================================================================
          MODAL 5: X-REPORT
          ==================================================================== */}
      {xReportModalOpen && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalBox}>
            <div className={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileSpreadsheet style={{ width: 18, height: 18, color: '#fb7185' }} />
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#ffffff' }}>X-Report Shift Snapshot</h3>
              </div>
              <button onClick={() => setXReportModalOpen(false)} className={styles.iconButton}>
                <X style={{ width: 16, height: 16 }} />
              </button>
            </div>

            <div className={styles.modalBody} style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                <span>Gross POS Sales:</span>
                <strong style={{ color: '#ffffff', fontFamily: 'ui-monospace, monospace' }}>Rs. {reconciliation.totalSales.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                <span>Net Card Batch:</span>
                <strong style={{ color: '#60a5fa', fontFamily: 'ui-monospace, monospace' }}>Rs. {reconciliation.netCardPayments.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                <span>Safe Drops Recorded:</span>
                <strong style={{ color: '#fbbf24', fontFamily: 'ui-monospace, monospace' }}>-Rs. {reconciliation.cashDropsTotal.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                <span>Discounts & Comps:</span>
                <strong style={{ color: '#fb7185', fontFamily: 'ui-monospace, monospace' }}>Rs. {(reconciliation.voidsTotal + reconciliation.discountsTotal).toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid #1e293b', fontWeight: 800, fontSize: 14 }}>
                <span>Drawer Balance:</span>
                <span style={{ color: '#34d399', fontFamily: 'ui-monospace, monospace' }}>Rs. {reconciliation.expectedCash.toLocaleString()}</span>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button onClick={() => handlePrintReceipt('X-REPORT AUDIT')} className={styles.btnSecondary}>
                <Printer style={{ width: 14, height: 14 }} />
                Print Slip
              </button>
              <button
                onClick={() => {
                  setXReportModalOpen(false);
                  addToast('Handover Complete', 'X-Report closed and archived.', 'success');
                }}
                className={styles.btnPrimaryRose}
              >
                Sign Off Shift
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          MODAL 6: Z-REPORT FINAL RECONCILIATION & REGISTER CLOSEOUT
          ==================================================================== */}
      {zReportModalOpen && (
        <div className={styles.modalBackdrop}>
          <div className={styles.modalCard} style={{ maxWidth: 440 }}>
            <div className={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Receipt style={{ width: 18, height: 18, color: '#34d399' }} />
                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#ffffff' }}>Z-Report Final Shift Closeout</h3>
              </div>
              <button onClick={() => setZReportModalOpen(false)} className={styles.iconButton}>
                <X style={{ width: 16, height: 16 }} />
              </button>
            </div>

            <div className={styles.modalBody} style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12 }}>
              <div style={{ padding: '8px 12px', background: 'rgba(52, 211, 153, 0.1)', border: '1px solid rgba(52, 211, 153, 0.25)', borderRadius: 6, color: '#34d399' }}>
                <strong>Permanent End-of-Day Closeout:</strong> Generates permanent register audit lock and zeroes active drawer float.
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                <span>Final Gross Sales:</span>
                <strong style={{ color: '#ffffff', fontFamily: 'ui-monospace, monospace' }}>Rs. {reconciliation.totalSales.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                <span>Net Credit/Debit Cards:</span>
                <strong style={{ color: '#60a5fa', fontFamily: 'ui-monospace, monospace' }}>Rs. {reconciliation.netCardPayments.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                <span>Safe Drops Total:</span>
                <strong style={{ color: '#fbbf24', fontFamily: 'ui-monospace, monospace' }}>-Rs. {reconciliation.cashDropsTotal.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8' }}>
                <span>Total Voids &amp; Comps:</span>
                <strong style={{ color: '#fb7185', fontFamily: 'ui-monospace, monospace' }}>Rs. {(reconciliation.voidsTotal + reconciliation.discountsTotal).toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid #1e293b', fontWeight: 800, fontSize: 14 }}>
                <span>Cash to Bank Deposit:</span>
                <span style={{ color: '#34d399', fontFamily: 'ui-monospace, monospace' }}>Rs. {reconciliation.expectedCash.toLocaleString()}</span>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <button onClick={() => handlePrintReceipt('FINAL Z-REPORT REGISTER CLOSEOUT')} className={styles.btnSecondary}>
                <Printer style={{ width: 14, height: 14 }} />
                Print Slip
              </button>
              <button
                onClick={() => {
                  setReconciliation({
                    openingFloat: 0.00,
                    expectedCash: 0.00,
                    netCardPayments: 0.00,
                    totalSales: 0.00,
                    cashDropsTotal: 0.00,
                    tipsRecorded: 0.00,
                    voidsTotal: 0.00,
                    discountsTotal: 0.00,
                  });
                  setZReportModalOpen(false);
                  addToast('Shift Finalized', 'Z-Report printed and drawer zeroed out successfully.', 'success');
                }}
                className={styles.btnPrimary}
                style={{ background: '#10b981', borderColor: '#059669', color: '#ffffff' }}
              >
                Close &amp; Zero Register
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          TOAST NOTIFICATION CONTAINER
          ==================================================================== */}
      <div
        style={{
          position: 'fixed',
          bottom: 20,
          right: 20,
          zIndex: 60,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          maxWidth: 360,
          pointerEvents: 'none'
        }}
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            style={{
              pointerEvents: 'auto',
              padding: '12px 16px',
              borderRadius: 12,
              background: '#0f172a',
              border: `1px solid ${
                toast.type === 'success'
                  ? 'rgba(16, 185, 129, 0.5)'
                  : toast.type === 'warning'
                  ? 'rgba(245, 158, 11, 0.5)'
                  : toast.type === 'error'
                  ? 'rgba(225, 29, 72, 0.5)'
                  : '#334155'
              }`,
              boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10
            }}
          >
            <div style={{ flexShrink: 0, marginTop: 2 }}>
              {toast.type === 'success' && <CheckCircle2 style={{ width: 16, height: 16, color: '#34d399' }} />}
              {toast.type === 'warning' && <AlertTriangle style={{ width: 16, height: 16, color: '#fbbf24' }} />}
              {toast.type === 'error' && <XCircle style={{ width: 16, height: 16, color: '#fb7185' }} />}
              {toast.type === 'info' && <Bell style={{ width: 16, height: 16, color: '#60a5fa' }} />}
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#ffffff' }}>{toast.title}</div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2, lineHeight: 1.4 }}>
                {toast.description}
              </div>
            </div>

            <button
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: 0 }}
            >
              <X style={{ width: 14, height: 14 }} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ManagerTerminalPage() {
  return (
    <React.Suspense fallback={<div style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>Loading Manager Console...</div>}>
      <ManagerTerminalContent />
    </React.Suspense>
  );
}
