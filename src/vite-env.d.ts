/// <reference types="vite/client" />

// Solo variables públicas (VITE_*): nunca una llave. PLANIFY_API_KEY vive solo en el servidor (spec-pack/07 §3.0).
interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_MODO_DEMO?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
