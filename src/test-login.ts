import { createClient, SupabaseClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as bcrypt from 'bcrypt';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function testLogin() {
    try {
        console.log('🔐 Testing login process...\n');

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

        // Get user with password_hash
        const { data: user, error } = await supabase
            .from('users')
            .select('id, username, password_hash, is_active, role')
            .eq('username', 'superadmin')
            .single();

        if (error || !user) {
            console.log(`❌ User not found: ${error?.message}`);
            process.exit(1);
        }

        console.log('📋 User found:');
        console.log(`   Username: ${user.username}`);
        console.log(`   Role: ${user.role}`);
        console.log(`   Active: ${user.is_active}`);
        console.log(`   Password Hash: ${user.password_hash?.substring(0, 20)}...`);
        console.log('');

        // Test password
        const testPassword = 'admin123';
        console.log(`🔑 Testing password: "${testPassword}"`);

        const isValid = await bcrypt.compare(testPassword, user.password_hash);
        console.log(`   Result: ${isValid ? '✅ VALID' : '❌ INVALID'}`);

        if (!isValid) {
            console.log('\n⚠️  Password does not match. Let me update it...');

            const newHash = await bcrypt.hash(testPassword, 10);
            console.log(`   New hash: ${newHash.substring(0, 20)}...`);

            const { error: updateError } = await supabase
                .from('users')
                .update({ password_hash: newHash })
                .eq('username', 'superadmin');

            if (updateError) {
                console.log(`   ❌ Update failed: ${updateError.message}`);
            } else {
                console.log('   ✅ Password updated!');

                // Verify the update
                const { data: updated } = await supabase
                    .from('users')
                    .select('password_hash')
                    .eq('username', 'superadmin')
                    .single();

                if (updated) {
                    const verifyValid = await bcrypt.compare(testPassword, updated.password_hash);
                    console.log(`   Verification: ${verifyValid ? '✅ VALID' : '❌ STILL INVALID'}`);
                }
            }
        }

        process.exit(0);
    } catch (error: any) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

testLogin();
