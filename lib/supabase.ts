import { createClient } from "@supabase/supabase-js"

// Your actual Supabase credentials
const supabaseUrl = "https://tfrasbbpbdklwewhjqtr.supabase.co"
const supabaseAnonKey =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRmcmFzYmJwYmRrbHdld2hqcXRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTQwMDI0MjMsImV4cCI6MjA2OTU3ODQyM30.0G9Yur5e6QYLhH_WytuHiZr-5LJG2nZq1v9SvzmDZx8"

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: "pkce",
  },
})

// Server-side client
export const createServerClient = () => {
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: "pkce",
    },
  })
}
