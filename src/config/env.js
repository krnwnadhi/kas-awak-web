/**
 * Pengaturan pemisah environment: Production vs Development/Preview
 *
 * - Di Vercel Production: set Environment Variable VITE_APP_ENV=production
 * - Di Vercel Preview / Lokal (npm run dev): VITE_APP_ENV=development (atau kosong saat dev)
 */
const explicitEnv = (import.meta.env.VITE_APP_ENV || '').toLowerCase();

export const APP_ENV =
  explicitEnv || (import.meta.env.PROD ? 'production' : 'development');

export const IS_PRODUCTION = APP_ENV === 'production';
export const IS_DEVELOPMENT = !IS_PRODUCTION;

// Fitur Akses Cepat HANYA aktif di Development/Preview, DIHILANGKAN total di Production
export const ALLOW_QUICK_LOGIN = IS_DEVELOPMENT;

export const APP_VERSION = '2.0.0';
