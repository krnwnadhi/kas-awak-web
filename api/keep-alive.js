import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(200).json({
      ok: true,
      mode: 'local',
      message: 'Supabase belum dikonfigurasi (Mode Lokal).',
      timestamp: new Date().toISOString(),
    });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const { data, error } = await supabase
      .from('keep_alive_logs')
      .insert([{ source: req.headers['user-agent']?.includes('vercel-cron') ? 'vercel-cron' : 'manual-dashboard' }])
      .select()
      .single();

    if (error) {
      // Fallback: lakukan SELECT ringan jika insert terkena RLS
      const { error: selectError } = await supabase.from('wallets').select('id').limit(1);
      if (selectError) throw selectError;
      return res.status(200).json({
        ok: true,
        mode: 'supabase',
        message: 'Supabase aktif (ping SELECT berhasil).',
        timestamp: new Date().toISOString(),
      });
    }

    return res.status(200).json({
      ok: true,
      mode: 'supabase',
      message: 'Supabase aktif & log keep-alive tercatat.',
      data,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: err.message,
      timestamp: new Date().toISOString(),
    });
  }
}
