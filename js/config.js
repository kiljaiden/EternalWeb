/*
  Configuración de la web.
  Para conectar tu base de datos en línea (Supabase), pega aquí los dos datos
  que encontrarás en Supabase > Project Settings > API:
    - Project URL      -> SUPABASE_URL
    - anon public key  -> SUPABASE_ANON_KEY
  La clave "anon" es pública por diseño: la seguridad la ponen las reglas (RLS)
  del archivo supabase/schema.sql (ejecútalo una vez en tu proyecto). NUNCA pegues aquí la clave "service_role".
  Si los dejas vacíos, la web funciona en "modo demo" y guarda todo solo en tu navegador.
*/
window.WG_CONFIG = {
  /* Tu proyecto de Supabase actual (el mismo del launcher de Vercel). Solo la clave pública anon. */
  SUPABASE_URL: "https://tbzqmxvfdgwgjlglkifk.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRienFteHZmZGd3Z2psZ2xraWZrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ5MjgwNDYsImV4cCI6MjExMDUwNDA0Nn0.VrA2tpvd2hf86qFnPWHjEW9_-JFYz6xVG7puyVyrMxo",
  /* Qué web es esta dentro de la base compartida: "wg" Comunidad Wargames, "er" Eternal Reapers. */
  SITE: "er"
};
