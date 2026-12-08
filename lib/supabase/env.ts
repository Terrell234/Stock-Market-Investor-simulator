const defaultUrl = "https://fuhdamywywxhajdilzun.supabase.co";
const defaultPublishableKey = "sb_publishable_d8gcNWMlencYBy7zjN5sNg_aqXL0cpE";

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || defaultUrl;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    defaultPublishableKey;

  return { url, key };
}

export function isSupabaseConfigured() {
  const { url, key } = getSupabaseEnv();
  return Boolean(url && key);
}