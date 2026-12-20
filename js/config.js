// Collegamento al database Supabase (Project Settings > API).
// La chiave "publishable" (o "anon public") può stare in una pagina pubblica:
// i permessi sono controllati dalle regole del database (supabase/schema.sql).
// NON inserire mai la chiave "secret" / "service_role".
window.CONFIG = {
  SUPABASE_URL: 'https://xonrqtyxjnlghjigcdud.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_VfcE5FcGft-xtFqaSMYM_g_jNa8Getc',
};
