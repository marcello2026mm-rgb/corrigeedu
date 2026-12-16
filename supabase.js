
/* CORRIGEEDU 2.0 */
/* Conexão com Supabase */

const SUPABASE_URL =
    "https://dmfpgnxorzpvwnmnmfyw.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_TG4TQhAlYILnO_GcMJRh3A_BoIrXRaD";

const bancoSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Cliente Supabase inicializado");
