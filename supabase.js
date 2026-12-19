
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://msoprnsaqacnpwrcenra.supabase.co
 ";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_SQt_f8I5N1kV1ouq05oK3g_Mhdifctd";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
