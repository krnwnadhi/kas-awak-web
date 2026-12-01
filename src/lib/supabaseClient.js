import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('PROJECT_ID_ANDA')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * 1-Klik Keep-Alive untuk mencegah Supabase Free Tier Auto-Pause
 */
export async function pingSupabaseKeepAlive() {
  // Coba lewat Vercel API route dulu jika sudah di-deploy
  try {
    const res = await fetch('/api/keep-alive');
    if (res.ok) {
      const json = await res.json();
      if (json.ok) return json;
    }
  } catch {
    // Abaikan saat dev lokal tanpa vercel dev
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: true,
      mode: 'local',
      message: 'Mode Lokal aktif (belum terhubung Supabase).',
      timestamp: new Date().toISOString(),
    };
  }

  const { error } = await supabase
    .from('keep_alive_logs')
    .insert([{ source: 'dashboard-1click' }]);

  if (error) {
    const { error: fallbackErr } = await supabase.from('wallets').select('id').limit(1);
    if (fallbackErr) {
      throw new Error(fallbackErr.message);
    }
  }

  return {
    ok: true,
    mode: 'supabase',
    message: 'Database Supabase aktif! Timer auto-pause 7 hari telah di-reset.',
    timestamp: new Date().toISOString(),
  };
}
