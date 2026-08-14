import { NextResponse } from 'next/server';
import { supabaseAdmin } from '../../../lib/supabaseAdmin';
import { notifyAdminsOfSignup } from '../../../lib/notify';

export async function POST(request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 });
    }

    // Create the account fully confirmed — no confirmation email step at all,
    // since access is gated by admin approval instead.
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (error) {
      // Supabase returns a generic message for "already registered" in some versions.
      const msg = /already registered|already exists/i.test(error.message)
        ? 'An account with that email already exists. Try signing in instead.'
        : error.message;
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const appUrl = request.headers.get('origin');
    await notifyAdminsOfSignup(email, appUrl);

    return NextResponse.json({ ok: true, userId: data.user?.id });
  } catch (err) {
    console.error('[api/signup]', err);
    return NextResponse.json({ error: 'Something went wrong creating your account.' }, { status: 500 });
  }
}
