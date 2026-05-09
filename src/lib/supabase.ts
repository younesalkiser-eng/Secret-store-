import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://xwusnfdtuttwnwatkilu.supabase.co';
const supabaseKey = 'sb_publishable_Ss4gMzKfpbIJ5alPjlVR6Q_dHprhZuV';

export const supabase = createClient(supabaseUrl, supabaseKey);
