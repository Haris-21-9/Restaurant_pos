'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import ManagerLayoutShell from '@/components/ManagerLayoutShell';
import { useSettings } from '@/context/SettingsContext';
import { fetchInventoryItems, updateInventoryItemStock, ApiInventoryItem } from '@/lib/apiService';
import { subscribeToInventory } from '@/lib/supabaseClient';
import styles from './page.module.css';
import {
  Package,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  Search,
  Filter,
  PlusCircle,
  RefreshCw,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Boxes,
  Layers,
  History,
  DollarSign,
  ClipboardList,
} from 'lucide-react';

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unit: string;
  costPerUnit: number;
  lastUpdated: string;
  imageUrl?: string;
  productId?: number;
}

export interface InventoryLogEntry {
  id: string;
  timestamp: string;
  action: string;
  detail: string;
  quantityChange: string;
  type: 'addition' | 'deduction' | 'adjustment';
  performedBy: string;
}

const DEFAULT_INVENTORY: InventoryItem[] = [
  {
    id: 'inv-1',
    name: 'Fresh Angus Beef Patties (150g)',
    sku: 'ING-BEEF-01',
    category: 'Meats',
    currentStock: 42,
    minStock: 25,
    maxStock: 120,
    unit: 'patties',
    costPerUnit: 2.45,
    lastUpdated: '10 mins ago',
  },
  {
    id: 'inv-2',
    name: 'Brioche Gourmet Burger Buns',
    sku: 'BAK-BUN-04',
    category: 'Dry Goods',
    currentStock: 34,
    minStock: 30,
    maxStock: 150,
    unit: 'buns',
    costPerUnit: 0.65,
    lastUpdated: '15 mins ago',
  },
  {
    id: 'inv-3',
    name: 'Aged Cheddar Cheese Slices',
    sku: 'DAI-CHD-09',
    category: 'Dairy',
    currentStock: 18,
    minStock: 25,
    maxStock: 100,
    unit: 'packs',
    costPerUnit: 3.2,
    lastUpdated: '22 mins ago',
  },
  {
    id: 'inv-4',
    name: 'Crispy French Fries (Frozen)',
    sku: 'FRZ-FRY-12',
    category: 'Dry Goods',
    currentStock: 58,
    minStock: 20,
    maxStock: 100,
    unit: 'kg',
    costPerUnit: 1.85,
    lastUpdated: '5 mins ago',
  },
  {
    id: 'inv-5',
    name: 'Signature Truffle Aioli Sauce',
    sku: 'SAU-TRF-02',
    category: 'Dry Goods',
    currentStock: 9,
    minStock: 15,
    maxStock: 40,
    unit: 'bottles',
    costPerUnit: 4.8,
    lastUpdated: '32 mins ago',
  },
  {
    id: 'inv-6',
    name: 'Coca-Cola Post-Mix Fountain Syrup',
    sku: 'BEV-COK-01',
    category: 'Beverages',
    currentStock: 6,
    minStock: 4,
    maxStock: 20,
    unit: 'bibs',
    costPerUnit: 38.0,
    lastUpdated: '1 hour ago',
  },
  {
    id: 'inv-7',
    name: 'Eco Kraft Takeaway Burger Boxes',
    sku: 'PKG-BOX-50',
    category: 'Packaging',
    currentStock: 220,
    minStock: 100,
    maxStock: 600,
    unit: 'boxes',
    costPerUnit: 0.22,
    lastUpdated: '40 mins ago',
  },
  {
    id: 'inv-8',
    name: 'Clear Cold Beverage Cups (16oz)',
    sku: 'PKG-CUP-16',
    category: 'Packaging',
    currentStock: 185,
    minStock: 120,
    maxStock: 500,
    unit: 'cups',
    costPerUnit: 0.15,
    lastUpdated: '40 mins ago',
  },
  {
    id: 'inv-9',
    name: 'Organic Hydroponic Romaine Lettuce',
    sku: 'PRD-LET-03',
    category: 'Produce',
    currentStock: 14,
    minStock: 12,
    maxStock: 40,
    unit: 'heads',
    costPerUnit: 1.35,
    lastUpdated: '18 mins ago',
  },
  {
    id: 'inv-10',
    name: 'Fresh Vine Roma Tomatoes',
    sku: 'PRD-TOM-05',
    category: 'Produce',
    currentStock: 22,
    minStock: 15,
    maxStock: 50,
    unit: 'kg',
    costPerUnit: 2.1,
    lastUpdated: '1 hour ago',
  },
];

const DEFAULT_LOGS: InventoryLogEntry[] = [
  {
    id: 'log-1',
    timestamp: 'Just now',
    action: 'Live POS Order Deduction',
    detail: 'Ticket #ORD-1082 consumed 2 patties, 2 buns, 1 portion fries',
    quantityChange: '-2 patties',
    type: 'deduction',
    performedBy: 'POS Terminal 1',
  },
  {
    id: 'log-2',
    timestamp: '8 mins ago',
    action: 'Kitchen KDS Consumption',
    detail: 'Order #ORD-1080: Double Cheeseburger meal prepared',
    quantityChange: '-2 slices cheese',
    type: 'deduction',
    performedBy: 'Kitchen KDS',
  },
  {
    id: 'log-3',
    timestamp: '35 mins ago',
    action: 'Supplier Inward Delivery',
    detail: 'Received shipment PO-7749 from Fresh Farms Direct',
    quantityChange: '+20 kg fries',
    type: 'addition',
    performedBy: 'Manager Asad',
  },
  {
    id: 'log-4',
    timestamp: '1 hour ago',
    action: 'Daily Inventory Recount',
    detail: 'Stock verified against physical chill room count',
    quantityChange: '+5 buns (corrected)',
    type: 'adjustment',
    performedBy: 'Floor Supervisor',
  },
  {
    id: 'log-5',
    timestamp: '2 hours ago',
    action: 'Live POS Order Deduction',
    detail: 'Ticket #ORD-1074: 3x Soft drinks dispensed',
    quantityChange: '-0.3 gal syrup',
    type: 'deduction',
    performedBy: 'POS Terminal 2',
  },
];

const LOCAL_STORAGE_ITEMS_KEY = 'manager_inventory_items_v2';
const LOCAL_STORAGE_LOGS_KEY = 'manager_inventory_logs_v2';

export default function InventoryLogsPage() {
  const { settings } = useSettings();
  const currency = settings.currency_symbol || settings.currency || 'Rs.';

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [logs, setLogs] = useState<InventoryLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Adjustment Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItemForAdjust, setSelectedItemForAdjust] = useState<InventoryItem | null>(null);
  const [adjustType, setAdjustType] = useState<'inward' | 'deduction' | 'correction'>('inward');
  const [adjustQuantity, setAdjustQuantity] = useState<number>(10);
  const [adjustReason, setAdjustReason] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Load live inventory matching Admin Dashboard Inventory API (/api/inventory & Supabase)
  const loadLiveInventory = useCallback(async () => {
    try {
      const liveData = await fetchInventoryItems();
      if (liveData && liveData.length > 0) {
        setItems(liveData);
        localStorage.setItem(LOCAL_STORAGE_ITEMS_KEY, JSON.stringify(liveData));
        setIsLoading(false);
        return;
      }
    } catch (err) {
      console.warn('Failed to fetch live admin inventory:', err);
    }

    // Fallback if backend API offline
    try {
      const savedItems = localStorage.getItem(LOCAL_STORAGE_ITEMS_KEY);
      if (savedItems) {
        setItems(JSON.parse(savedItems));
      } else {
        setItems(DEFAULT_INVENTORY);
      }
    } catch {
      setItems(DEFAULT_INVENTORY);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initialize live inventory and subscribe to Supabase Realtime changes
  useEffect(() => {
    loadLiveInventory();

    // Load initial logs and deduplicate to guarantee unique keys
    try {
      const savedLogs = localStorage.getItem(LOCAL_STORAGE_LOGS_KEY);
      if (savedLogs) {
        const parsed: InventoryLogEntry[] = JSON.parse(savedLogs);
        const seen = new Set<string>();
        const deduped = (Array.isArray(parsed) ? parsed : []).filter((l) => {
          if (!l.id || seen.has(l.id)) return false;
          seen.add(l.id);
          return true;
        });
        setLogs(deduped);
        localStorage.setItem(LOCAL_STORAGE_LOGS_KEY, JSON.stringify(deduped));
      } else {
        setLogs(DEFAULT_LOGS);
        localStorage.setItem(LOCAL_STORAGE_LOGS_KEY, JSON.stringify(DEFAULT_LOGS));
      }
    } catch {
      setLogs(DEFAULT_LOGS);
    }

    // Continuous polling synchronization (every 6 seconds)
    const interval = setInterval(loadLiveInventory, 6000);

    // Supabase Realtime subscription for instantaneous stock synchronization
    const sub = subscribeToInventory(() => {
      loadLiveInventory();
    });

    return () => {
      clearInterval(interval);
      sub?.unsubscribe();
    };
  }, [loadLiveInventory]);

  // Save changes to localStorage cache
  const persistItems = (newItems: InventoryItem[]) => {
    setItems(newItems);
    try {
      localStorage.setItem(LOCAL_STORAGE_ITEMS_KEY, JSON.stringify(newItems));
    } catch (e) {
      console.warn('Could not save inventory to localStorage', e);
    }
  };

  const persistLogs = (newLogs: InventoryLogEntry[]) => {
    // Ensure strict uniqueness on IDs
    const seen = new Set<string>();
    const deduped = newLogs.filter((l) => {
      if (!l.id || seen.has(l.id)) return false;
      seen.add(l.id);
      return true;
    });
    setLogs(deduped);
    try {
      localStorage.setItem(LOCAL_STORAGE_LOGS_KEY, JSON.stringify(deduped));
    } catch (e) {
      console.warn('Could not save logs to localStorage', e);
    }
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Computed metrics
  const totalSkus = items.length;
  const lowStockCount = items.filter(
    (item) => item.currentStock <= item.minStock && item.currentStock > 0
  ).length;
  const criticalStockCount = items.filter((item) => item.currentStock === 0).length;
  const healthyStockCount = items.filter((item) => item.currentStock > item.minStock).length;
  const totalValuation = items.reduce(
    (sum, item) => sum + item.currentStock * item.costPerUnit,
    0
  );

  // Filtered Items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }

      if (statusFilter === 'low') {
        if (item.currentStock > item.minStock || item.currentStock === 0) return false;
      } else if (statusFilter === 'critical') {
        if (item.currentStock > 0) return false;
      } else if (statusFilter === 'healthy') {
        if (item.currentStock <= item.minStock) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.sku.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }

      return true;
    });
  }, [items, categoryFilter, statusFilter, searchQuery]);

  // Derived unique categories from live inventory (matching Admin categories)
  const uniqueCategories = useMemo(() => {
    const cats = new Set<string>();
    items.forEach((item) => {
      if (item.category) cats.add(item.category);
    });
    return Array.from(cats);
  }, [items]);

  // Open adjustment modal for a specific item
  const handleOpenAdjustModal = (item?: InventoryItem) => {
    if (item) {
      setSelectedItemForAdjust(item);
    } else if (items.length > 0) {
      setSelectedItemForAdjust(items[0]);
    }
    setAdjustType('inward');
    setAdjustQuantity(10);
    setAdjustReason('Regular stock inward replenishment');
    setIsModalOpen(true);
  };

  // Submit adjustment
  const handleSaveAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemForAdjust || adjustQuantity <= 0) return;

    let delta = adjustQuantity;
    let actionName = 'Inward Stock Shipment';
    let logType: 'addition' | 'deduction' | 'adjustment' = 'addition';

    if (adjustType === 'deduction') {
      delta = -adjustQuantity;
      actionName = 'Wastage / Stock Deduction';
      logType = 'deduction';
    } else if (adjustType === 'correction') {
      actionName = 'Manager Physical Audit Correction';
      logType = 'adjustment';
    }

    const updatedStock = Math.max(0, selectedItemForAdjust.currentStock + delta);

    const updatedItems = items.map((i) =>
      i.id === selectedItemForAdjust.id
        ? {
            ...i,
            currentStock: updatedStock,
            lastUpdated: 'Just now',
          }
        : i
    );

    const newLog: InventoryLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: 'Just now',
      action: actionName,
      detail: `${selectedItemForAdjust.name}: ${adjustReason || 'Manual manager adjustment'}`,
      quantityChange: `${delta > 0 ? '+' : ''}${delta} ${selectedItemForAdjust.unit}`,
      type: logType,
      performedBy: 'Store Manager',
    };

    persistItems(updatedItems);
    persistLogs([newLog, ...logs.slice(0, 30)]);
    setIsModalOpen(false);
    showToast(
      `Updated ${selectedItemForAdjust.name}: New stock is ${updatedStock} ${selectedItemForAdjust.unit}`
    );

    // Synchronize to Admin Dashboard Inventory API and Supabase database
    updateInventoryItemStock(selectedItemForAdjust.id, updatedStock).then((success) => {
      if (success) {
        showToast(`Stock change synced with Admin Dashboard & Database (${updatedStock})`);
      }
    });
  };

  const getStockHealth = (item: InventoryItem) => {
    if (item.currentStock === 0) {
      return {
        label: 'Out of Stock',
        badgeClass: styles.statusCritical,
        barColor: '#ef4444',
      };
    }
    if (item.currentStock <= item.minStock) {
      return {
        label: 'Low Stock',
        badgeClass: styles.statusLow,
        barColor: '#f59e0b',
      };
    }
    return {
      label: 'Optimal',
      badgeClass: styles.statusGood,
      barColor: '#10b981',
    };
  };

  return (
    <ManagerLayoutShell
      activeNavTab="inventory-logs"
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      <div className={styles.container}>
        {/* Floating Toast Notice */}
        {toastMsg && (
          <div
            style={{
              position: 'fixed',
              top: '24px',
              right: '24px',
              zIndex: 999999,
              background: '#0284c7',
              color: '#ffffff',
              padding: '12px 20px',
              borderRadius: '10px',
              boxShadow: '0 8px 24px rgba(2, 132, 199, 0.4)',
              fontWeight: 650,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '0.88rem',
            }}
          >
            <CheckCircle2 className="w-4 h-4 text-white" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Page Header */}
        <section className={styles.pageHeader}>
          <div className={styles.headerLeft}>
            <div className={styles.headerIconBox}>
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h1 className={styles.title}>Live Inventory Logs & Stock Control</h1>
              <p className={styles.subtitle}>
                Real-time ingredient tracking, POS auto-deduction stream, and warehouse inward audits
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px', fontSize: '0.75rem', color: '#10b981', fontWeight: 600 }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block' }} />
                <span>Connected to Admin Inventory API & Supabase Realtime</span>
              </div>
            </div>
          </div>

          <div className={styles.headerRight}>
            <button
              type="button"
              onClick={loadLiveInventory}
              title="Pull latest live inventory from Admin Dashboard"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: '8px',
                background: 'var(--bg-badge, rgba(0, 0, 0, 0.05))',
                border: '1px solid var(--border-color, rgba(0, 0, 0, 0.12))',
                color: 'var(--text-primary)',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Syncing...' : 'Sync Admin Inventory'}</span>
            </button>

            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => handleOpenAdjustModal()}
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Record Stock Inward / Adjustment</span>
            </button>
          </div>
        </section>

        {/* Metric Overview Cards */}
        <section className={styles.metricsGrid}>
          {/* Card 1: Total SKUs */}
          <div className={styles.metricCard}>
            <div
              className={styles.metricIcon}
              style={{ background: 'rgba(2, 132, 199, 0.12)', color: '#0284c7' }}
            >
              <Boxes className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>Total Tracked Items</span>
              <span className={styles.metricVal}>{totalSkus} SKUs</span>
            </div>
          </div>

          {/* Card 2: Healthy Stock */}
          <div className={styles.metricCard}>
            <div
              className={styles.metricIcon}
              style={{ background: 'rgba(16, 185, 129, 0.12)', color: '#10b981' }}
            >
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>Optimal Health</span>
              <span className={styles.metricVal}>{healthyStockCount} Items</span>
            </div>
          </div>

          {/* Card 3: Low Stock Alerts */}
          <div className={styles.metricCard}>
            <div
              className={styles.metricIcon}
              style={{ background: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b' }}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>Low Stock Alerts</span>
              <span className={styles.metricVal}>{lowStockCount} Items</span>
            </div>
          </div>

          {/* Card 4: Valuation */}
          <div className={styles.metricCard}>
            <div
              className={styles.metricIcon}
              style={{ background: 'rgba(99, 102, 241, 0.12)', color: '#6366f1' }}
            >
              <DollarSign className="w-5 h-5" />
            </div>
            <div className={styles.metricMeta}>
              <span className={styles.metricLabel}>Inventory Valuation</span>
              <span className={styles.metricVal}>
                {currency} {totalValuation.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </section>

        {/* Toolbar & Filter Bar */}
        <section className={styles.toolbarCard}>
          <div className={styles.searchBox}>
            <Search className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search ingredient, SKU (e.g. ING-BEEF-01), or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={styles.searchInput}
            />
            {searchQuery && (
              <button
                type="button"
                className={styles.clearBtn}
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className={styles.filterControls}>
            {/* Category Filter */}
            <div className={styles.selectWrapper}>
              <Filter className={styles.selectIcon} />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="all">All Categories ({items.length})</option>
                {uniqueCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className={styles.selectWrapper}>
              <Layers className={styles.selectIcon} />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={styles.filterSelect}
              >
                <option value="all">All Stock Levels</option>
                <option value="healthy">Optimal Only</option>
                <option value="low">Low Stock Alerts</option>
                <option value="critical">Depleted (0)</option>
              </select>
            </div>
          </div>
        </section>

        {/* Two-Column Grid: Stock Matrix Table + Live Audit Stream */}
        <div className={styles.mainGrid}>
          {/* Left: Inventory Stock Matrix */}
          <div className={styles.tableCard}>
            <div className={styles.tableHeaderBar}>
              <h2 className={styles.tableTitle}>Current Warehouse & Kitchen Stock</h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Showing {filteredItems.length} of {totalSkus} items
              </span>
            </div>

            <div className={styles.tableResponsive}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.th}>Item & SKU</th>
                    <th className={styles.th}>Category</th>
                    <th className={styles.th}>Stock Level</th>
                    <th className={styles.th}>Status</th>
                    <th className={styles.thRight}>Unit Cost</th>
                    <th className={styles.thRight}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className={styles.emptyState}>
                        No inventory items match the current search or filters.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const health = getStockHealth(item);
                      const percent = Math.min(
                        100,
                        Math.round((item.currentStock / item.maxStock) * 100)
                      );

                      return (
                        <tr key={item.id} className={styles.tr}>
                          {/* Item & SKU */}
                          <td className={styles.td}>
                            <span className={styles.itemName}>{item.name}</span>
                            <span className={styles.itemSku}>{item.sku}</span>
                          </td>

                          {/* Category */}
                          <td className={styles.td}>
                            <span className={styles.categoryTag}>{item.category}</span>
                          </td>

                          {/* Stock Health Bar */}
                          <td className={styles.td}>
                            <div className={styles.stockLevelGroup}>
                              <div className={styles.stockNumbers}>
                                <span>
                                  <strong>{item.currentStock}</strong> {item.unit}
                                </span>
                                <span style={{ color: 'var(--text-secondary)' }}>
                                  min {item.minStock}
                                </span>
                              </div>
                              <div className={styles.barTrack}>
                                <div
                                  className={styles.barFill}
                                  style={{
                                    width: `${percent}%`,
                                    background: health.barColor,
                                  }}
                                />
                              </div>
                            </div>
                          </td>

                          {/* Status Badge */}
                          <td className={styles.td}>
                            <span className={`${styles.statusBadge} ${health.badgeClass}`}>
                              {health.label}
                            </span>
                          </td>

                          {/* Unit Cost */}
                          <td className={styles.tdRight}>
                            <span style={{ fontWeight: 600 }}>{currency} {item.costPerUnit.toFixed(2)}</span>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                              val {currency} {(item.currentStock * item.costPerUnit).toFixed(2)}
                            </div>
                          </td>

                          {/* Action Button */}
                          <td className={styles.tdRight}>
                            <button
                              type="button"
                              className={styles.adjustBtn}
                              onClick={() => handleOpenAdjustModal(item)}
                            >
                              Adjust
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right: Live Audit & Deduction Activity Log */}
          <div className={styles.logsCard}>
            <div className={styles.logsHeader}>
              <h2 className={styles.logsTitle}>
                <History className="w-4 h-4 text-sky-400" />
                <span>Live Inventory Audit Stream</span>
              </h2>
              <span
                style={{
                  fontSize: '0.75rem',
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  background: 'rgba(16, 185, 129, 0.1)',
                  color: '#10b981',
                  fontWeight: 650,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: '#10b981',
                  }}
                />
                Live Sync
              </span>
            </div>

            <div className={styles.logsList}>
              {logs.map((log, idx) => {
                const isAddition = log.type === 'addition';
                const isDeduction = log.type === 'deduction';
                const uniqueKey = log.id ? `${log.id}-${idx}` : `log-${idx}`;

                return (
                  <div key={uniqueKey} className={styles.logItem}>
                    <div
                      className={styles.logIcon}
                      style={{
                        background: isAddition
                          ? 'rgba(16, 185, 129, 0.12)'
                          : isDeduction
                          ? 'rgba(239, 68, 68, 0.12)'
                          : 'rgba(2, 132, 199, 0.12)',
                        color: isAddition ? '#10b981' : isDeduction ? '#ef4444' : '#0284c7',
                      }}
                    >
                      {isAddition ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : isDeduction ? (
                        <TrendingDown className="w-4 h-4" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                    </div>

                    <div className={styles.logContent}>
                      <div className={styles.logAction}>{log.action}</div>
                      <div className={styles.logDetail}>{log.detail}</div>
                      <div className={styles.logTime}>
                        {log.timestamp} • By {log.performedBy}
                      </div>
                    </div>

                    <div
                      className={`${styles.logQuantityChange} ${
                        isAddition ? styles.qtyAddition : styles.qtyDeduction
                      }`}
                    >
                      {log.quantityChange}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive Inward / Adjustment Modal */}
        {isModalOpen && selectedItemForAdjust && (
          <div
            className={styles.modalBackdrop}
            onClick={() => setIsModalOpen(false)}
            role="dialog"
            aria-modal="true"
          >
            <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
              <div className={styles.modalHeader}>
                <h3 className={styles.modalTitle}>Record Stock Movement</h3>
                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={() => setIsModalOpen(false)}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveAdjustment} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Target Ingredient / SKU</label>
                  <select
                    className={styles.formInput}
                    value={selectedItemForAdjust.id}
                    onChange={(e) => {
                      const found = items.find((i) => i.id === e.target.value);
                      if (found) setSelectedItemForAdjust(found);
                    }}
                  >
                    {items.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.currentStock} {i.unit} currently)
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Movement Type</label>
                  <select
                    className={styles.formInput}
                    value={adjustType}
                    onChange={(e) => setAdjustType(e.target.value as any)}
                  >
                    <option value="inward">Inward Supplier Shipment (+ Add Stock)</option>
                    <option value="deduction">Wastage / Spoilage / Write-off (- Deduct Stock)</option>
                    <option value="correction">Audit Stock Recount / Reconciliation</option>
                  </select>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    Quantity ({selectedItemForAdjust.unit})
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={adjustQuantity}
                    onChange={(e) => setAdjustQuantity(Number(e.target.value))}
                    className={styles.formInput}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Reason / Reference Note</label>
                  <input
                    type="text"
                    placeholder="e.g., Sysco PO-9921, Spoilage, Physical recount..."
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    className={styles.formInput}
                  />
                </div>

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.cancelBtn}
                    onClick={() => setIsModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className={styles.saveBtn}>
                    Save Stock Entry
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </ManagerLayoutShell>
  );
}
