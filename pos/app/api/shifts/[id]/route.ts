import { NextRequest, NextResponse } from 'next/server';
import { checkLaravelOnline, getLaravelApiBase, supabase, deleteInMemoryShift } from '@/lib/serverDb';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (await checkLaravelOnline() && id) {
    try {
      await fetch(`${getLaravelApiBase()}/shifts/${id}`, {
        method: 'DELETE',
        headers: { Accept: 'application/json' },
      });
    } catch {}
  }

  if (supabase && id) {
    try {
      await supabase.from('shifts').delete().eq('id', id);
    } catch (e) {
      console.warn('Supabase shift delete notice:', e);
    }
  }

  if (id) {
    deleteInMemoryShift(id);
  }

  return NextResponse.json({ success: true, message: `Shift ${id} deleted` });
}
