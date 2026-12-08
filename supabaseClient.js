
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://bnlsjyxlrwvzesoujjej.supabase.co'
const supabasePublishableKey = 'sb_publishable__QAzwbpk6xpUOhf_NmNQTA_Bw-iRvat'

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey
)
