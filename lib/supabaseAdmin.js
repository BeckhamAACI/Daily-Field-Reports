import { createClient } from '@supabase/supabase-js';

// SERVER-ONLY. This uses the service role key, which can bypass Row Level
// Security entirely. It must never be imported into a 'use client' file or
// exposed to the browser — only used inside app/api/**/route.js files.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'placeholder-service-key';

export const supabaseAdmin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Verifies a bearer access token belongs to a signed-in, approved admin.
// Returns { user, profile } on success, or throws an Error with a .status.
export async function requireAdmin(request) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.replace(/^Bearer\s+/i, '');
  if (!token) {
    const err = new Error('Not signed in.');
    err.status = 401;
    throw err;
  }

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userData?.user) {
    const err = new Error('Your session is invalid or expired. Please sign in again.');
    err.status = 401;
    throw err;
  }

  const { data: profile, error: profileErr } = await supabaseAdmin
    .from('profiles')
    .select('id, email, approved, is_admin')
    .eq('id', userData.user.id)
    .single();

  if (profileErr || !profile?.is_admin) {
    const err = new Error('You do not have admin access.');
    err.status = 403;
    throw err;
  }

  return { user: userData.user, profile };
}
