import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as bcrypt from 'bcrypt';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function resetPassword() {
    try {
        console.log('🔐 Resetting superadmin password...\n');

        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!supabaseUrl || !supabaseServiceKey) {
            console.error('❌ Missing required environment variables!');
            process.exit(1);
        }

        const supabase: SupabaseClient = createClient(supabaseUrl, supabaseServiceKey, {
            auth: {
                autoRefreshToken: false,
                persistSession: false,
            },
        });

        const newPassword = 'admin123';
        const passwordHash = await bcrypt.hash(newPassword, 10);

        const { data, error } = await supabase
            .from('users')
            .update({ password_hash: passwordHash })
            .eq('username', 'superadmin')
            .select('username, email')
            .single();

        if (error) {
            console.log(`❌ Failed: ${error.message}`);
        } else {
            console.log('✅ Password reset successful!');
            console.log(`   Username: ${data.username}`);
            console.log(`   New Password: ${newPassword}`);
        }

        process.exit(0);
    } catch (error: any) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

resetPassword();
