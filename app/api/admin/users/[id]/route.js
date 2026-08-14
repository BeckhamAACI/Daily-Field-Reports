import { NextResponse } from 'next/server';
import { supabaseAdmin, requireAdmin } from '../../../../../lib/supabaseAdmin';

export async function PATCH(request, { params }) {
  try {
    const { user: caller } = await requireAdmin(request);
    const { id } = params;
    const { approved, is_admin } = await request.json();

    if (id === caller.id && approved === false) {
      return NextResponse.json({ error: "You can't revoke your own access." }, { status: 400 });
    }

    const update = {};
    if (typeof approved === 'boolean') update.approved = approved;
    if (typeof is_admin === 'boolean') update.is_admin = is_admin;

    const { error } = await supabaseAdmin.from('profiles').update(update).eq('id', id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: err.status || 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { user: caller } = await requireAdmin(request);
    const { id } = params;

    if (id === caller.id) {
      return NextResponse.json({ error: "You can't delete your own account." }, { status: 400 });
    }

    // Deleting the auth user cascades to the profiles row (see migration-002).
    const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: err.status || 500 });
  }
}
