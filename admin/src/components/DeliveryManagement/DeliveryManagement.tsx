
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  RiderProfile, 
  DeliveryTicket, 
  RiderSettlementLog, 
  FleetSettings, 
  SettlementType 
} from './types';
import { formatCurrency } from './currency';
import { LiveFleetMonitor } from './LiveFleetMonitor/LiveFleetMonitor';
import { DispatchOversight } from './DispatchOversight/DispatchOversight';
import { FinancialSettlement } from './FinancialSettlement/FinancialSettlement';
import { FleetConfiguration } from './FleetConfiguration/FleetConfiguration';
import { supabase } from '@/lib/supabase';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { 
  Bike, 
  Radio, 
  Package, 
  Wallet, 
  Sliders, 
  RotateCw, 
  Bell, 
  ShieldCheck, 
  Layers, 
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import './DeliveryManagement.css';

// Default initial fleet settings fallback
const INITIAL_SETTINGS: FleetSettings = {
  id: 1,
  default_payout_per_delivery: 150,
  commission_type: 'FIXED',
  commission_rate: 150,
  max_concurrent_deliveries: 3,
  auto_assign_enabled: false,
  currency_code: 'PKR',
  updated_at: new Date().toISOString(),
};

export const DeliveryManagement: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'fleet' | 'dispatch' | 'settlement' | 'config'>('fleet');
  const [riders, setRiders] = useState<RiderProfile[]>([]);
  const [tickets, setTickets] = useState<DeliveryTicket[]>([]);
  const [settlements, setSettlements] = useState<RiderSettlementLog[]>([]);
  const [settings, setSettings] = useState<FleetSettings>(INITIAL_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [filterRiderId, setFilterRiderId] = useState<string | null>(null);
  const [realtimeConnected, setRealtimeConnected] = useState<boolean>(true);

  // ---------------------------------------------------------------------------
  // Data Transformations
  // ---------------------------------------------------------------------------
  const transformOrderToTicket = useCallback((row: any): DeliveryTicket => {
    let parsedItems: any[] = [];
    if (Array.isArray(row.items)) {
      parsedItems = row.items.map((it: any, idx: number) => ({
        id: it.id || idx + 1,
        name: it.name || it.product_name || `Item #${idx + 1}`,
        quantity: Number(it.quantity || 1),
        unit_price: Number(it.unit_price || it.price || 0),
      }));
    } else if (typeof row.items === 'string') {
      try {
        const parsed = JSON.parse(row.items);
        if (Array.isArray(parsed)) {
          parsedItems = parsed.map((it: any, idx: number) => ({
            id: it.id || idx + 1,
            name: it.name || it.product_name || `Item #${idx + 1}`,
            quantity: Number(it.quantity || 1),
            unit_price: Number(it.unit_price || it.price || 0),
          }));
        }
      } catch {}
    }

    if (parsedItems.length === 0 && (row.grand_total || row.total_amount)) {
      parsedItems = [
        {
          id: 1,
          name: `Order #${row.order_number || row.id}`,
          quantity: 1,
          unit_price: Number(row.grand_total || row.total_amount || 0),
        },
      ];
    }

    // Determine normalized status
    let mappedStatus: DeliveryTicket['status'] = 'ASSIGNED';
    const statusField = (row.status || '').toUpperCase();
    const deliveryField = (row.delivery_status || '').toUpperCase();

    if (statusField === 'OPEN_FOR_CLAIM') {
      mappedStatus = 'OPEN_FOR_CLAIM';
    } else if (
      statusField === 'DELIVERED' ||
      statusField === 'COMPLETED' ||
      deliveryField === 'DELIVERED'
    ) {
      mappedStatus = 'DELIVERED';
    } else if (
      statusField === 'OUT_FOR_DELIVERY' ||
      statusField === 'EN_ROUTE' ||
      statusField === 'IN DELIVERY' ||
      statusField === 'IN_DELIVERY' ||
      deliveryField === 'OUT_FOR_DELIVERY'
    ) {
      mappedStatus = 'OUT_FOR_DELIVERY';
    } else if (statusField === 'PICKED_UP' || deliveryField === 'PICKED_UP') {
      mappedStatus = 'PICKED_UP';
    } else if (statusField === 'CANCELLED' || statusField === 'VOID') {
      mappedStatus = 'CANCELLED';
    } else {
      mappedStatus = 'ASSIGNED';
    }

    // Extract rider name from notes if formatted as [Rider: ...] or Assigned to Rider: ...
    let riderName = row.rider_name;
    const notesStr = String(row.notes || '');
    if (!riderName && notesStr.includes('Rider:')) {
      const match = notesStr.match(/Rider:\s*([^(\n\]]+)/i);
      if (match && match[1]) {
        riderName = match[1].trim();
      }
    }

    return {
      id: row.id,
      order_number: String(row.order_number || row.id),
      ticket_id: row.ticket_id || `#ORD-${row.order_number || row.id}`,
      customer_name: row.customer_name || 'Walk-in Customer',
      customer_phone: row.customer_phone || '',
      delivery_address: row.delivery_address || 'Delivery Address Provided',
      items: parsedItems,
      subtotal: Number(row.subtotal || row.grand_total || 0),
      delivery_fee: Number(row.delivery_fee || 0),
      grand_total: Number(row.grand_total || row.total_amount || 0),
      payment_method: (row.payment_method || 'COD').toUpperCase(),
      payment_status: (row.payment_status || 'PENDING').toUpperCase(),
      status: mappedStatus,
      rider_id: row.rider_id || (notesStr.match(/\((rider-[^)]+)\)/i)?.[1] ?? undefined),
      rider_name: riderName || (row.rider_id ? `Rider (${row.rider_id})` : undefined),
      notes: row.notes || undefined,
      created_at: row.created_at || new Date().toISOString(),
      delivered_at: row.delivered_at || (mappedStatus === 'DELIVERED' ? row.updated_at : undefined),
    };
  }, []);

  // ---------------------------------------------------------------------------
  // Fetch All Fleet & Delivery Telemetry from Supabase
  // ---------------------------------------------------------------------------
  const fetchAllTelemetry = useCallback(async () => {
    try {
      setIsLoading(true);

      // 1. Fetch Riders live telemetry from public.rider_profiles
      const { data: ridersData, error: ridersErr } = await supabase
        .from('rider_profiles')
        .select('*')
        .order('name', { ascending: true });

      const supabaseRiders = (ridersData || []) as RiderProfile[];

      // 2. Fetch registered employees from backend API (Employee Management)
      let registeredRiderEmployees: any[] = [];
      try {
        const empList = await api.getEmployees();
        if (Array.isArray(empList)) {
          registeredRiderEmployees = empList.filter((e) => {
            const role = (e.role || '').toLowerCase();
            const dept = (e.department || '').toLowerCase();
            return role.includes('rider') || role.includes('delivery') || dept.includes('delivery');
          });
        }
      } catch (err) {
        console.warn('Backend employees fetch notice:', err);
      }

      // 3. RIDERS COME STRICTLY FROM EMPLOYEE MANAGEMENT PAGE (ONLY RIDERS)
      // If rider employees exist, merge with live telemetry from Supabase
      if (registeredRiderEmployees.length > 0) {
        const combinedRiders: RiderProfile[] = registeredRiderEmployees.map((emp) => {
          const empRiderId = `rider-${emp.id}`;
          const telemetry = supabaseRiders.find(
            (sp) =>
              sp.rider_id === empRiderId ||
              String(sp.rider_id) === String(emp.id) ||
              sp.name?.toLowerCase().trim() === emp.name.toLowerCase().trim() ||
              (emp.phone && sp.phone && sp.phone.replace(/\D/g, '') === emp.phone.replace(/\D/g, ''))
          );

          const isOnline =
            telemetry?.is_online !== undefined
              ? telemetry.is_online
              : emp.status === 'Active' || emp.status === 'On Duty';

          const dutyStatus =
            telemetry?.duty_status || (isOnline ? 'IDLE_WAITING' : 'OFFLINE');

          return {
            id: telemetry?.id || String(emp.id),
            rider_id: telemetry?.rider_id || empRiderId,
            name: emp.name,
            phone: emp.phone || telemetry?.phone || '',
            is_online: isOnline,
            duty_status: dutyStatus,
            active_orders_count: telemetry?.active_orders_count || 0,
            vehicle_type: telemetry?.vehicle_type || 'Motorbike',
            vehicle_plate: telemetry?.vehicle_plate || '',
            station_name: telemetry?.station_name || 'Main Dispatch Hub',
            payout_rate: telemetry?.payout_rate || 150,
            is_approved: telemetry?.is_approved !== undefined ? telemetry.is_approved : true,
            total_cod_held: telemetry?.total_cod_held || 0,
            last_status_changed_at: telemetry?.last_status_changed_at || new Date().toISOString(),
            created_at: telemetry?.created_at || emp.created_at || new Date().toISOString(),
            updated_at: telemetry?.updated_at || new Date().toISOString(),
          };
        });

        setRiders(combinedRiders);

        // Clean up any stale/orphan records in Supabase rider_profiles that are not in employee management
        const activeNames = new Set(registeredRiderEmployees.map((e) => e.name.toLowerCase().trim()));
        const activeIds = new Set(registeredRiderEmployees.map((e) => `rider-${e.id}`));
        const orphanProfiles = supabaseRiders.filter(
          (sp) => !activeNames.has(sp.name.toLowerCase().trim()) && !activeIds.has(sp.rider_id)
        );

        if (orphanProfiles.length > 0) {
          const orphanIds = orphanProfiles.map((p) => p.rider_id);
          supabase
            .from('rider_profiles')
            .delete()
            .in('rider_id', orphanIds)
            .then(() => {});
        }
      } else {
        // If no employees have rider category in Employee Management, fleet has 0 riders
        setRiders([]);
      }

      // 4. Fetch Delivery Orders from public.orders
      const { data: ordersData, error: ordersErr } = await supabase
        .from('orders')
        .select('*')
        .order('id', { ascending: false })
        .limit(100);

      if (!ordersErr && ordersData) {
        const deliveryOrders = ordersData.filter((row: any) => {
          const isDeliveryType = (row.order_type || '').toUpperCase() === 'DELIVERY';
          const isDeliveryTbl = (row.table_number || '').toLowerCase().includes('delivery');
          const hasAddress = Boolean(row.delivery_address && String(row.delivery_address).trim().length > 0);
          const isStatusOpen = row.status === 'OPEN_FOR_CLAIM';
          return isDeliveryType || isDeliveryTbl || hasAddress || isStatusOpen;
        });
        setTickets(deliveryOrders.map(transformOrderToTicket));
      }

      // 5. Fetch Rider Settlement Logs from public.rider_settlements
      const { data: settlementsData, error: settErr } = await supabase
        .from('rider_settlements')
        .select('*')
        .order('settled_at', { ascending: false })
        .limit(100);

      if (!settErr && settlementsData) {
        setSettlements(settlementsData as RiderSettlementLog[]);
      }

      // 6. Fetch Fleet Settings from public.fleet_settings
      const { data: settingsData, error: settingsErr } = await supabase
        .from('fleet_settings')
        .select('*')
        .limit(1)
        .maybeSingle();

      if (!settingsErr && settingsData) {
        setSettings(settingsData as FleetSettings);
      }
    } catch (err) {
      console.error('Error fetching fleet telemetry:', err);
    } finally {
      setIsLoading(false);
    }
  }, [transformOrderToTicket]);

  useEffect(() => {
    fetchAllTelemetry();
  }, [fetchAllTelemetry]);

  // ---------------------------------------------------------------------------
  // Supabase Realtime Multi-Channel Synchronization
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const channel = supabase
      .channel('delivery-admin-unified-realtime')
      // A. Realtime Orders (Dispatch Oversight, Status changes, Claims)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          const { eventType, new: newRow, old: oldRow } = payload as any;

          if (eventType === 'INSERT') {
            const isDelivery =
              (newRow.order_type || '').toUpperCase() === 'DELIVERY' ||
              (newRow.table_number || '').toLowerCase().includes('delivery') ||
              (newRow.delivery_address && newRow.delivery_address.trim().length > 0) ||
              newRow.status === 'OPEN_FOR_CLAIM';

            if (!isDelivery) return;

            const newTicket = transformOrderToTicket(newRow);
            setTickets((prev) => [newTicket, ...prev.filter((t) => t.id !== newTicket.id)]);
            toast.info(`New Delivery Ticket: ${newTicket.ticket_id} for ${newTicket.customer_name}`);
          } else if (eventType === 'UPDATE') {
            const updatedTicket = transformOrderToTicket(newRow);
            setTickets((prev) => {
              const exists = prev.some((t) => t.id === updatedTicket.id);
              if (exists) {
                return prev.map((t) => (t.id === updatedTicket.id ? updatedTicket : t));
              }
              return [updatedTicket, ...prev];
            });

            if (updatedTicket.status === 'DELIVERED') {
              toast.success(`Delivery Completed: ${updatedTicket.ticket_id} (${formatCurrency(updatedTicket.grand_total)})`);
            }
          } else if (eventType === 'DELETE') {
            setTickets((prev) => prev.filter((t) => String(t.id) !== String(oldRow.id)));
          }
        }
      )
      // B. Realtime Rider Profiles (Live Fleet Monitor, Duty status, COD held)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rider_profiles' },
        (payload) => {
          const { eventType, new: newProfile, old: oldProfile } = payload as any;

          if (eventType === 'INSERT' || eventType === 'UPDATE') {
            setRiders((prev) => {
              const exists = prev.some((r) => r.rider_id === newProfile.rider_id);
              if (exists) {
                return prev.map((r) => (r.rider_id === newProfile.rider_id ? (newProfile as RiderProfile) : r));
              }
              return [...prev, newProfile as RiderProfile];
            });
          } else if (eventType === 'DELETE') {
            setRiders((prev) => prev.filter((r) => r.rider_id !== oldProfile.rider_id));
          }
        }
      )
      // C. Realtime Rider Settlements Audit Log
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'rider_settlements' },
        (payload) => {
          const newSettlement = payload.new as RiderSettlementLog;
          setSettlements((prev) => [newSettlement, ...prev]);
          toast.success(`Cash Settled: ${newSettlement.rider_name} handed over ${formatCurrency(newSettlement.net_amount_settled)}`);
        }
      )
      // D. Realtime Fleet Settings
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'fleet_settings' },
        (payload) => {
          const newSettings = payload.new as FleetSettings;
          setSettings(newSettings);
          toast.info('Fleet commission settings updated by administration.');
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [transformOrderToTicket]);

  // ---------------------------------------------------------------------------
  // Administrative Override Actions
  // ---------------------------------------------------------------------------

  // 1. Reassign Order to Another Rider
  const handleReassignTicket = async (ticket: DeliveryTicket, newRider: RiderProfile, reason: string) => {
    try {
      const timestamp = new Date().toISOString();
      const updatedNotes = `[Reassigned by Admin] Rider: ${newRider.name} (${newRider.rider_id}). Note: ${reason} • ${ticket.notes || ''}`.trim();

      // Optimistic update
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticket.id
            ? {
                ...t,
                rider_id: newRider.rider_id,
                rider_name: newRider.name,
                status: 'ASSIGNED',
                notes: updatedNotes,
              }
            : t
        )
      );

      // Persist to Supabase orders
      const { error } = await supabase
        .from('orders')
        .update({
          status: 'ASSIGNED',
          notes: updatedNotes,
          updated_at: timestamp,
        })
        .eq('id', ticket.id);

      if (error) throw error;

      // Update rider profiles active order counts
      await supabase
        .from('rider_profiles')
        .update({
          duty_status: 'BUSY_ON_TRIP',
          updated_at: timestamp,
        })
        .eq('rider_id', newRider.rider_id);

      toast.success(`Order ${ticket.ticket_id} reassigned to ${newRider.name}!`);
    } catch (err: any) {
      console.error('Error reassigning ticket:', err);
      toast.error(`Reassignment failed: ${err.message || 'Please retry'}`);
      fetchAllTelemetry();
    }
  };

  // 2. Recall Order to Open Claim Pool
  const handleRecallTicket = async (ticket: DeliveryTicket) => {
    try {
      const timestamp = new Date().toISOString();
      const updatedNotes = `[Recalled by Admin to Open Pool] Previous Rider: ${ticket.rider_name || ticket.rider_id || 'None'} • ${ticket.notes || ''}`.trim();

      // Optimistic update
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticket.id
            ? {
                ...t,
                status: 'OPEN_FOR_CLAIM',
                rider_id: undefined,
                rider_name: undefined,
                notes: updatedNotes,
              }
            : t
        )
      );

      // Persist to Supabase orders
      const { error } = await supabase
        .from('orders')
        .update({
          status: 'OPEN_FOR_CLAIM',
          notes: updatedNotes,
          updated_at: timestamp,
        })
        .eq('id', ticket.id);

      if (error) throw error;

      toast.info(`Ticket ${ticket.ticket_id} recalled to Open Pool for all riders.`);
    } catch (err: any) {
      console.error('Error recalling ticket:', err);
      toast.error(`Recall failed: ${err.message || 'Please retry'}`);
      fetchAllTelemetry();
    }
  };

  // 3. Settle Rider Cash & Audit Handover
  const handleRecordSettlement = async (data: {
    rider_id: string;
    rider_name: string;
    cod_cash_collected: number;
    payout_fees_paid: number;
    net_amount_settled: number;
    settlement_type: SettlementType;
    notes: string;
  }) => {
    try {
      const timestamp = new Date().toISOString();

      // Current admin auth user id or fallback admin
      const { data: authData } = await supabase.auth.getUser();
      const adminId = authData?.user?.id || 'admin-root';

      const payload = {
        rider_id: data.rider_id,
        rider_name: data.rider_name,
        admin_id: adminId,
        cod_cash_collected: data.cod_cash_collected,
        payout_fees_paid: data.payout_fees_paid,
        net_amount_settled: data.net_amount_settled,
        settlement_type: data.settlement_type,
        notes: data.notes,
        settled_at: timestamp,
      };

      // 1. Insert into public.rider_settlements
      const { data: inserted, error: insertErr } = await supabase
        .from('rider_settlements')
        .insert(payload)
        .select()
        .single();

      if (insertErr) throw insertErr;

      // 2. Automatically reset rider's total_cod_held to 0.00
      await supabase
        .from('rider_profiles')
        .update({
          total_cod_held: 0.00,
          updated_at: timestamp,
        })
        .eq('rider_id', data.rider_id);

      // 3. Mark orders delivered by this rider as PAID in Supabase orders
      try {
        await supabase
          .from('orders')
          .update({
            payment_status: 'PAID',
            status: 'Delivered',
            updated_at: timestamp,
          })
          .ilike('notes', `%${data.rider_name}%`);
      } catch (ordErr) {
        console.warn('Orders payment status update note:', ordErr);
      }

      // 4. Invalidate stale dashboard cache so Total Revenue, P&L, and Dashboard show fresh numbers
      try {
        sessionStorage.removeItem('multani_dashboard_metrics');
        sessionStorage.removeItem('multani_dashboard_chart');
        sessionStorage.removeItem('multani_dashboard_orders');
        window.dispatchEvent(new CustomEvent('multani_settlement_updated', { detail: payload }));
      } catch {}

      // 5. Optimistic local update
      if (inserted) {
        setSettlements((prev) => [inserted as RiderSettlementLog, ...prev]);
      }
      setRiders((prev) =>
        prev.map((r) => (r.rider_id === data.rider_id ? { ...r, total_cod_held: 0 } : r))
      );

      toast.success(
        `Settlement complete! ${data.rider_name} deposited ${formatCurrency(data.net_amount_settled)}. Revenue & P&L updated!`
      );
    } catch (err: any) {
      console.error('Error recording settlement:', err);
      toast.error(`Settlement recording failed: ${err.message || 'Please retry'}`);
      fetchAllTelemetry();
    }
  };

  // 4. Update Fleet Global Settings
  const handleUpdateSettings = async (newSettings: Partial<FleetSettings>) => {
    try {
      const { data, error } = await supabase
        .from('fleet_settings')
        .update({
          ...newSettings,
          updated_at: new Date().toISOString(),
        })
        .eq('id', settings.id || 1)
        .select()
        .single();

      if (error) throw error;
      if (data) setSettings(data as FleetSettings);
      toast.success('Fleet configuration updated successfully!');
    } catch (err: any) {
      console.error('Error saving fleet settings:', err);
      toast.error(`Failed to update settings: ${err.message}`);
    }
  };

  // 5. Add / Register / Edit Rider Profile
  const handleSaveRider = async (riderData: Partial<RiderProfile>) => {
    try {
      const timestamp = new Date().toISOString();
      const payload = {
        ...riderData,
        updated_at: timestamp,
      };

      const { data, error } = await supabase
        .from('rider_profiles')
        .upsert(payload, { onConflict: 'rider_id' })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setRiders((prev) => {
          const exists = prev.some((r) => r.rider_id === data.rider_id);
          if (exists) {
            return prev.map((r) => (r.rider_id === data.rider_id ? (data as RiderProfile) : r));
          }
          return [...prev, data as RiderProfile];
        });
      }
      toast.success(`Rider profile for ${riderData.name} saved!`);
    } catch (err: any) {
      console.error('Error saving rider:', err);
      toast.error(`Failed to save rider: ${err.message}`);
    }
  };

  // 6. Toggle Approval / Suspension
  const handleToggleApproval = async (riderId: string, currentStatus: boolean) => {
    try {
      const nextStatus = !currentStatus;
      await supabase
        .from('rider_profiles')
        .update({
          is_approved: nextStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('rider_id', riderId);

      setRiders((prev) =>
        prev.map((r) => (r.rider_id === riderId ? { ...r, is_approved: nextStatus } : r))
      );

      toast.info(`Rider ${riderId} ${nextStatus ? 'approved and activated' : 'suspended'}.`);
    } catch (err: any) {
      console.error('Error toggling approval:', err);
      toast.error('Failed to change approval state.');
    }
  };

  // 7. Delete Rider Profile & Sync with Employees API
  const handleDeleteRider = async (rider: RiderProfile) => {
    try {
      // 1. Delete from Supabase rider_profiles
      const { error } = await supabase
        .from('rider_profiles')
        .delete()
        .or(`rider_id.eq.${rider.rider_id},id.eq.${rider.id}`);

      if (error) throw error;

      // 2. Optimistic local update
      setRiders((prev) => prev.filter((r) => r.rider_id !== rider.rider_id && r.id !== rider.id));

      // 3. If there is a matching employee in backend API, remove from MySQL too
      try {
        const empList = await api.getEmployees();
        if (Array.isArray(empList)) {
          const matchingEmp = empList.find(
            (e) =>
              e.name.toLowerCase().trim() === rider.name.toLowerCase().trim() ||
              `rider-${e.id}` === rider.rider_id
          );
          if (matchingEmp) {
            await api.deleteEmployee(String(matchingEmp.id));
          }
        }
      } catch {}

      toast.success(`Rider "${rider.name}" deleted successfully.`);
    } catch (err: any) {
      console.error('Error deleting rider:', err);
      toast.error(`Failed to delete rider: ${err.message || 'Error occurred'}`);
    }
  };

  // Navigate to Dispatches with a specific rider filter
  const handleViewDispatchesForRider = (riderId: string) => {
    setFilterRiderId(riderId);
    setActiveTab('dispatch');
  };

  // Open settlement modal from fleet card
  const handleOpenSettlementForRider = (rider: RiderProfile) => {
    setActiveTab('settlement');
  };

  // ---------------------------------------------------------------------------
  // Dynamically Compute Live Telemetry, Duty Statuses, and COD Balances
  // ---------------------------------------------------------------------------
  const liveRiders = useMemo(() => {
    return riders.map((r) => {
      // Find active tickets assigned to this rider
      const riderActiveTickets = tickets.filter((t) => {
        const isNotFinal =
          t.status !== 'DELIVERED' &&
          t.status !== 'CANCELLED' &&
          t.status !== 'OPEN_FOR_CLAIM';
        if (!isNotFinal) return false;

        const matchesId = Boolean(
          t.rider_id && (t.rider_id === r.rider_id || String(t.rider_id) === String(r.id))
        );
        const matchesName = Boolean(
          t.rider_name && t.rider_name.toLowerCase().trim() === r.name.toLowerCase().trim()
        );
        const matchesNotes = Boolean(
          t.notes &&
            (t.notes.includes(r.rider_id) ||
              t.notes.toLowerCase().includes(r.name.toLowerCase().trim()))
        );
        return matchesId || matchesName || matchesNotes;
      });

      // Find delivered COD tickets for this rider
      const deliveredCodTickets = tickets.filter((t) => {
        if (t.status !== 'DELIVERED') return false;
        const isCod = (t.payment_method || 'COD').toUpperCase() === 'COD';
        if (!isCod) return false;

        const matchesId = Boolean(
          t.rider_id && (t.rider_id === r.rider_id || String(t.rider_id) === String(r.id))
        );
        const matchesName = Boolean(
          t.rider_name && t.rider_name.toLowerCase().trim() === r.name.toLowerCase().trim()
        );
        const matchesNotes = Boolean(
          t.notes &&
            (t.notes.includes(r.rider_id) ||
              t.notes.toLowerCase().includes(r.name.toLowerCase().trim()))
        );
        return matchesId || matchesName || matchesNotes;
      });

      const totalCodCollected = deliveredCodTickets.reduce(
        (sum, t) => sum + (Number(t.grand_total) || 0),
        0
      );

      // Total settled cash from rider_settlements table
      const totalCodSettled = settlements
        .filter((s) => s.rider_id === r.rider_id || s.rider_name?.toLowerCase().trim() === r.name.toLowerCase().trim())
        .reduce((sum, s) => sum + (Number(s.cod_cash_collected) || 0), 0);

      const computedCodHeld = Math.max(0, totalCodCollected - totalCodSettled);
      const finalCodHeld = computedCodHeld > 0 ? computedCodHeld : Number(r.total_cod_held || 0);

      const isOnline = r.is_online !== false;
      const dutyStatus: 'IDLE_WAITING' | 'BUSY_ON_TRIP' | 'OFFLINE' = !isOnline
        ? 'OFFLINE'
        : riderActiveTickets.length > 0
        ? 'BUSY_ON_TRIP'
        : 'IDLE_WAITING';

      return {
        ...r,
        is_online: isOnline,
        duty_status: dutyStatus,
        active_orders_count: riderActiveTickets.length,
        total_cod_held: finalCodHeld,
      };
    });
  }, [riders, tickets, settlements]);

  // High-level KPI aggregations derived from live fleet telemetry
  const availableRidersCount = liveRiders.filter((r) => r.duty_status === 'IDLE_WAITING').length;
  const activeRunsCount = tickets.filter(
    (t) => t.status !== 'DELIVERED' && t.status !== 'CANCELLED' && t.status !== 'OPEN_FOR_CLAIM'
  ).length;
  const totalFleetCod = liveRiders.reduce((acc, r) => acc + Number(r.total_cod_held || 0), 0);

  return (
    <div className="delivery-fleet-audit-container">
      {/* Top Header Row with Realtime Status Badge */}
      <div className="module-header-row">
        <div className="module-titles">
          <div className="title-with-icon">
            <div className="header-badge-icon">
              <Bike size={24} />
            </div>
            <div>
              <h1 className="main-title">Delivery Fleet & Driver Audit Control</h1>
              <p className="main-subtitle">
                Operational dispatch oversight, real-time fleet telemetry, and COD shift settlement audit
              </p>
            </div>
          </div>
        </div>

        <div className="header-right-badges">
          <div className={`realtime-pill ${realtimeConnected ? 'connected' : 'connecting'}`}>
            <Radio size={13} className="pulse-dot" />
            <span>{realtimeConnected ? 'Supabase Realtime Live' : 'Connecting Stream...'}</span>
          </div>

          <button 
            className="global-refresh-btn" 
            onClick={fetchAllTelemetry} 
            disabled={isLoading}
            title="Force refresh all delivery telemetry"
          >
            <RotateCw size={14} className={isLoading ? 'spinning' : ''} />
            <span>Sync Fleet</span>
          </button>
        </div>
      </div>

      {/* High-Level Fleet Summary Bar */}
      <div className="top-summary-strip">
        <div className="summary-strip-item">
          <span className="strip-label">Available Riders:</span>
          <strong className="strip-value idle-color">{availableRidersCount} / {liveRiders.length}</strong>
        </div>

        <div className="summary-strip-divider" />

        <div className="summary-strip-item">
          <span className="strip-label">Active Orders On-Street:</span>
          <strong className="strip-value busy-color">{activeRunsCount} active</strong>
        </div>

        <div className="summary-strip-divider" />

        <div className="summary-strip-item">
          <span className="strip-label">Total COD in Fleet:</span>
          <strong className="strip-value cod-color">{formatCurrency(totalFleetCod)}</strong>
        </div>

        <div className="summary-strip-divider" />

        <div className="summary-strip-item">
          <span className="strip-label">Default Driver Payout:</span>
          <strong className="strip-value">{formatCurrency(settings.default_payout_per_delivery)} / run</strong>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="navigation-tabs-bar">
        <button
          className={`nav-tab-item ${activeTab === 'fleet' ? 'active' : ''}`}
          onClick={() => setActiveTab('fleet')}
        >
          <Bike size={16} />
          <span>Live Fleet Monitor</span>
          <span className="tab-badge">{liveRiders.length}</span>
        </button>

        <button
          className={`nav-tab-item ${activeTab === 'dispatch' ? 'active' : ''}`}
          onClick={() => setActiveTab('dispatch')}
        >
          <Layers size={16} />
          <span>Driver Dispatch Oversight</span>
          {activeRunsCount > 0 && <span className="tab-badge run">{activeRunsCount}</span>}
        </button>

        <button
          className={`nav-tab-item ${activeTab === 'settlement' ? 'active' : ''}`}
          onClick={() => setActiveTab('settlement')}
        >
          <Wallet size={16} />
          <span>Rider Cash Settlement & COD Audit</span>
          {totalFleetCod > 0 && <span className="tab-badge cod">{formatCurrency(totalFleetCod)}</span>}
        </button>

        <button
          className={`nav-tab-item ${activeTab === 'config' ? 'active' : ''}`}
          onClick={() => setActiveTab('config')}
        >
          <Sliders size={16} />
          <span>Fleet Configuration & Rates</span>
        </button>
      </div>

      {/* Tab Panels */}
      <div className="tab-panel-content">
        {activeTab === 'fleet' && (
          <LiveFleetMonitor
            riders={liveRiders}
            tickets={tickets}
            isLoading={isLoading}
            onRefresh={fetchAllTelemetry}
            onSelectRider={(r) => handleViewDispatchesForRider(r.rider_id)}
            onOpenSettlement={handleOpenSettlementForRider}
            onViewDispatches={handleViewDispatchesForRider}
            onAddNewRider={() => setActiveTab('config')}
          />
        )}

        {activeTab === 'dispatch' && (
          <DispatchOversight
            tickets={tickets}
            riders={liveRiders}
            isLoading={isLoading}
            onRefresh={fetchAllTelemetry}
            onReassignTicket={handleReassignTicket}
            onRecallTicket={handleRecallTicket}
            selectedRiderFilter={filterRiderId}
            onClearRiderFilter={() => setFilterRiderId(null)}
          />
        )}

        {activeTab === 'settlement' && (
          <FinancialSettlement
            riders={liveRiders}
            tickets={tickets}
            settlements={settlements}
            isLoading={isLoading}
            onRefresh={fetchAllTelemetry}
            onRecordSettlement={handleRecordSettlement}
            defaultPayoutRate={settings.default_payout_per_delivery}
          />
        )}

        {activeTab === 'config' && (
          <FleetConfiguration
            settings={settings}
            riders={liveRiders}
            isLoading={isLoading}
            onRefresh={fetchAllTelemetry}
            onUpdateSettings={handleUpdateSettings}
            onSaveRider={handleSaveRider}
            onToggleApproval={handleToggleApproval}
            onDeleteRider={handleDeleteRider}
          />
        )}
      </div>
    </div>
  );
};
