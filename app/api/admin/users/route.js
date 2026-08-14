import { NextResponse } from 'next/server';
import { supabaseAdmin, requireAdmin } from '../../../../lib/supabaseAdmin';

export async function GET(request) {
  try {
    await requireAdmin(request);
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('id, email, approved, is_admin, created_at')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return NextResponse.json({ users: data });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: err.status || 500 });
  }
}
