
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://msoprnsaqacnpwrcenra.supabase.co";
const SUPABASE_PUBLISHABLE_KEY =  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1zb3BybnNhcWFjbnB3cmNlbnJhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2NzY3MTUsImV4cCI6MjExMzI1MjcxNX0.MaMi8oYj6G_96BmKETOzHnC7iDKFNE78St2wbxUoDfk";

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
