import { NextResponse, NextRequest } from 'next/server';
import { supabase } from '@/lib/serverDb';
import { RiderProfile, RiderDutyStatus } from '@/types/delivery';

// Live repository cache for personal delivery riders
let inMemoryRiders: RiderProfile[] = [];

function calculateIdleMinutes(idleSince?: string | null): number {
  if (!idleSince) return 0;
  const diffMs = Date.now() - new Date(idleSince).getTime();
  return Math.max(0, Math.floor(diffMs / (60 * 1000)));
}

function sortRiders(riders: RiderProfile[]): RiderProfile[] {
  // Ordered by availability status:
  // 1. 🟢 Available Free Riders (IDLE_WAITING), ordered by longest idle duration (descending idle minutes)
  // 2. 🟠 Busy Riders (BUSY_ON_TRIP), ordered by active drops ascending
  // 3. ⚫ Offline Riders (OFFLINE)
  const statusWeight: Record<RiderDutyStatus, number> = {
    IDLE_WAITING: 1,
    BUSY_ON_TRIP: 2,
    OFFLINE: 3,
  };

  return [...riders].sort((a, b) => {
    const weightDiff = (statusWeight[a.duty_status] || 99) - (statusWeight[b.duty_status] || 99);
    if (weightDiff !== 0) return weightDiff;

    if (a.duty_status === 'IDLE_WAITING' && b.duty_status === 'IDLE_WAITING') {
      const idleA = calculateIdleMinutes(a.idle_since);
      const idleB = calculateIdleMinutes(b.idle_since);
      return idleB - idleA; // Longest waiting first
    }

    if (a.duty_status === 'BUSY_ON_TRIP' && b.duty_status === 'BUSY_ON_TRIP') {
      return a.active_orders_count - b.active_orders_count;
    }

    return a.name.localeCompare(b.name);
  });
}

export async function GET(req: NextRequest) {
  try {
    if (supabase) {
      try {
        const { data, error } = await supabase
          .from('rider_profiles')
          .select('*');

        if (!error && data && data.length > 0) {
          const enriched: RiderProfile[] = data.map((r: any) => ({
            ...r,
            idle_duration_minutes: calculateIdleMinutes(r.idle_since),
          }));
          return NextResponse.json(sortRiders(enriched));
        }
      } catch (err) {
        console.warn('Supabase rider_profiles query fallback to memory:', err);
      }
    }

    // In-memory fallback
    const enriched = inMemoryRiders.map((r) => ({
      ...r,
      idle_duration_minutes: calculateIdleMinutes(r.idle_since),
    }));

    return NextResponse.json(sortRiders(enriched));
  } catch (error: any) {
    return NextResponse.json(
      { message: error?.message || 'Failed to fetch rider profiles' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, duty_status, active_orders_count } = body;

    if (!id) {
      return NextResponse.json({ message: 'Rider ID is required' }, { status: 400 });
    }

    // Attempt Supabase update
    if (supabase) {
      try {
        await supabase
          .from('rider_profiles')
          .update({
            ...(duty_status ? { duty_status } : {}),
            ...(typeof active_orders_count === 'number' ? { active_orders_count } : {}),
            ...(duty_status === 'IDLE_WAITING' ? { idle_since: new Date().toISOString() } : {}),
            updated_at: new Date().toISOString(),
          })
          .eq('id', id);
      } catch (err) {
        // Fallback in-memory
      }
    }

    // Update in-memory
    inMemoryRiders = inMemoryRiders.map((r) => {
      if (r.id === Number(id)) {
        return {
          ...r,
          ...(duty_status ? { duty_status } : {}),
          ...(typeof active_orders_count === 'number' ? { active_orders_count } : {}),
          ...(duty_status === 'IDLE_WAITING' ? { idle_since: new Date().toISOString() } : {}),
          idle_duration_minutes: calculateIdleMinutes(
            duty_status === 'IDLE_WAITING' ? new Date().toISOString() : r.idle_since
          ),
        };
      }
      return r;
    });

    const updated = inMemoryRiders.find((r) => r.id === Number(id));
    return NextResponse.json({ message: 'Rider status updated', rider: updated });
  } catch (error: any) {
    return NextResponse.json(
      { message: error?.message || 'Failed to update rider' },
      { status: 500 }
    );
  }
}

