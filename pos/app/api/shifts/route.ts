import { NextRequest, NextResponse } from 'next/server';
import {
  checkLaravelOnline,
  getLaravelApiBase,
  supabase,
  getInMemoryShifts,
  deleteInMemoryShift,
  deleteInMemoryShiftsByEmployee,
  clearInMemoryShifts,
} from '@/lib/serverDb';

export async function GET() {
  if (await checkLaravelOnline()) {
    try {
      const res = await fetch(`${getLaravelApiBase()}/shifts`, {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json(data);
      }
    } catch {
      // Fallback below
    }
  }

  if (supabase) {
    try {
      const { data, error } = await supabase.from('shifts').select('*, employee:employees(*)');
      if (!error && data) {
        return NextResponse.json(data);
      }
    } catch {
      // Fallback below
    }
  }

  return NextResponse.json(getInMemoryShifts());
}

export async function DELETE(req: NextRequest) {
  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  const employeeId = url.searchParams.get('employee_id');
  const clearAll = url.searchParams.get('clear_all') === 'true';

  if (await checkLaravelOnline() && id) {
    try {
      await fetch(`${getLaravelApiBase()}/shifts/${id}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json' },
      });
    } catch {}
  }

  if (supabase) {
    try {
      if (clearAll) {
        await supabase.from('shifts').delete().neq('id', -9999);
      } else if (id) {
        await supabase.from('shifts').delete().eq('id', id);
      } else if (employeeId) {
        await supabase.from('shifts').delete().eq('employee_id', employeeId);
      }
    } catch (e) {
      console.warn('Supabase shift delete notice:', e);
    }
  }

  if (clearAll) {
    clearInMemoryShifts();
  } else if (id) {
    deleteInMemoryShift(id);
  } else if (employeeId) {
    deleteInMemoryShiftsByEmployee(employeeId);
  }

  return NextResponse.json({ success: true, message: 'Shift(s) deleted successfully' });
}

