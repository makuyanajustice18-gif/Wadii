
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://msoprnsaqacnpwrcenra.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_s4gwkW4FcbyXWrtPEBGpVw_k9GjPguf";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
